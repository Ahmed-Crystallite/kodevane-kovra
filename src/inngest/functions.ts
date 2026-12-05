import { NonRetriableError } from "inngest";
import { getExecutor } from "@/features/executions/lib/executor-registry";
import { resolveSchedule } from "@/features/nodes/definitions";
import { cronMatches } from "@/features/nodes/lib/cron";
import {
  fetchNewGmail,
  parseGmailCredential,
} from "@/features/nodes/lib/gmail";
import { BRANCH_KEY, LOOP_ITEMS_KEY } from "@/features/nodes/lib/runtime";
import { ExecutionStatus, NodeType, type Prisma } from "@/generated/prisma";
import prisma from "@/lib/db";
import { decrypt } from "@/lib/encryption";
import { anthropicChannel } from "./channels/anthropic";
import { discordChannel } from "./channels/discord";
import { geminiChannel } from "./channels/gemini";
import { googleFormTriggerChannel } from "./channels/google-form-trigger";
import { httpRequestChannel } from "./channels/http-request";
import { manualTriggerChannel } from "./channels/manual-trigger";
import { nodeStatusChannel } from "./channels/node-status";
import { openAiChannel } from "./channels/openai";
import { slackChannel } from "./channels/slack";
import { stripeTriggerChannel } from "./channels/stripe-trigger";
import { inngest } from "./client";
import { sendWorkflowExecution, topologicalSort } from "./utils";

export const TRIGGER_NODE_TYPES = new Set<string>([
  NodeType.INITIAL,
  NodeType.MANUAL_TRIGGER,
  NodeType.GOOGLE_FORM_TRIGGER,
  NodeType.STRIPE_TRIGGER,
  NodeType.SCHEDULE_TRIGGER,
  NodeType.WEBHOOK_TRIGGER,
  NodeType.GMAIL_TRIGGER,
]);

export type ExecutionStepLog = {
  nodeId: string;
  type: string;
  status: "success" | "error" | "skipped";
  branch?: string | null;
  /** Set for steps that ran inside a Loop */
  iteration?: number;
  output?: Record<string, unknown>;
  error?: string;
};

/** Keys the node added or changed in the context: what this node produced. */
const diffContext = (
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) => {
  const changed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(after)) {
    if (key === BRANCH_KEY || key === LOOP_ITEMS_KEY) continue;
    if (JSON.stringify(before[key]) !== JSON.stringify(value)) {
      changed[key] = value;
    }
  }
  return changed;
};

/**
 * Inside a loop the same node runs many times; give every step a unique,
 * deterministic id per iteration so Inngest memoises each one separately.
 */
const scopeStep = <T extends object>(step: T, suffix: string): T => {
  if (!suffix) return step;
  const withId =
    (fn: (...args: unknown[]) => unknown) =>
    (id: unknown, ...rest: unknown[]) => {
      const scoped =
        typeof id === "string"
          ? `${id}${suffix}`
          : {
              ...(id as Record<string, unknown>),
              id: `${(id as { id: string }).id}${suffix}`,
            };
      return fn(scoped, ...rest);
    };
  const STEP_METHODS = new Set([
    "run",
    "sleep",
    "sleepUntil",
    "waitForEvent",
    "sendEvent",
    "invoke",
  ]);

  return new Proxy(step, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (prop === "ai" && value && typeof value === "object") {
        return new Proxy(value as object, {
          get(t, p) {
            const v = Reflect.get(t, p);
            return typeof v === "function" ? withId(v.bind(t)) : v;
          },
        });
      }
      if (typeof value === "function" && STEP_METHODS.has(String(prop))) {
        return withId(value.bind(target));
      }
      return value;
    },
  });
};

type GraphNode = { id: string; type: string; data: unknown };
type GraphEdge = { from: string; to: string; fromOutput: string };

/** Nodes reachable from `startId` through the given output handle. */
const descendantsVia = (
  startId: string,
  handle: string,
  edges: GraphEdge[],
) => {
  const result = new Set<string>();
  const queue = edges
    .filter((e) => e.from === startId && e.fromOutput === handle)
    .map((e) => e.to);
  while (queue.length) {
    const id = queue.shift() as string;
    if (result.has(id) || id === startId) continue;
    result.add(id);
    for (const e of edges) if (e.from === id) queue.push(e.to);
  }
  return result;
};

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-workflow",
    retries: process.env.NODE_ENV === "production" ? 3 : 0,
    onFailure: async ({ event }) => {
      return prisma.execution.update({
        where: { inngestEventId: event.data.event.id },
        data: {
          status: ExecutionStatus.FAILED,
          error: event.data.error.message,
          errorStack: event.data.error.stack,
          completedAt: new Date(),
        },
      });
    },
  },
  {
    event: "workflows/execute.workflow",
    channels: [
      httpRequestChannel(),
      manualTriggerChannel(),
      googleFormTriggerChannel(),
      stripeTriggerChannel(),
      geminiChannel(),
      openAiChannel(),
      anthropicChannel(),
      discordChannel(),
      slackChannel(),
      nodeStatusChannel(),
    ],
  },
  async ({ event, step, publish }) => {
    const inngestEventId = event.id;
    const workflowId = event.data.workflowId as string | undefined;
    const triggerType = event.data.triggerType as string | undefined;
    const triggerNodeId = event.data.triggerNodeId as string | undefined;
    const initialData = (event.data.initialData ?? {}) as Record<
      string,
      unknown
    >;

    if (!inngestEventId || !workflowId) {
      throw new NonRetriableError("Event ID or workflow ID is missing");
    }

    await step.run("create-execution", async () => {
      return prisma.execution.create({
        data: {
          workflowId,
          inngestEventId,
          triggerType: triggerType ?? null,
          input: {
            initialData,
            triggerNodeId: triggerNodeId ?? null,
          } as Prisma.InputJsonValue,
        },
      });
    });

    const { nodes, connections, userId } = await step.run(
      "prepare-workflow",
      async () => {
        const workflow = await prisma.workflow.findUniqueOrThrow({
          where: { id: workflowId },
          include: { nodes: true, connections: true },
        });

        return {
          userId: workflow.userId,
          nodes: topologicalSort(workflow.nodes, workflow.connections),
          connections: workflow.connections.map((c) => ({
            from: c.fromNodeId,
            to: c.toNodeId,
            fromOutput: c.fromOutput,
          })),
        };
      },
    );

    const steps: ExecutionStepLog[] = [];

    const recordFailure = async () => {
      await step.run("record-failed-steps", async () => {
        return prisma.execution.update({
          where: { inngestEventId },
          data: { steps: steps as unknown as Prisma.InputJsonValue },
        });
      });
    };

    /**
     * Run `graphNodes` (already in topological order). `seeded` marks nodes
     * treated as already run (the Loop feeding a loop body).
     */
    const runGraph = async (
      graphNodes: GraphNode[],
      startContext: Record<string, unknown>,
      opts: {
        seeded?: Map<string, string | null>;
        isRoot?: boolean;
        suffix?: string;
        iteration?: number;
      },
    ): Promise<Record<string, unknown>> => {
      const ran = new Map<string, string | null>(opts.seeded ?? []);
      const inGraph = new Set(graphNodes.map((n) => n.id));
      const consumed = new Set<string>();
      const scopedStep = scopeStep(step, opts.suffix ?? "");
      let context = startContext;

      const shouldRun = (node: GraphNode) => {
        const incoming = connections.filter(
          (c) => c.to === node.id && (inGraph.has(c.from) || ran.has(c.from)),
        );

        if (incoming.length === 0) {
          if (!opts.isRoot) return false;
          // Roots: only the trigger that started this run (orphan actions are skipped)
          if (!TRIGGER_NODE_TYPES.has(node.type)) return false;
          if (triggerNodeId) return node.id === triggerNodeId;
          if (triggerType) {
            return (
              node.type === triggerType ||
              (triggerType === NodeType.MANUAL_TRIGGER &&
                node.type === NodeType.INITIAL)
            );
          }
          return true;
        }

        return incoming.some((c) => {
          if (!ran.has(c.from)) return false;
          const branch = ran.get(c.from);
          return branch === null || c.fromOutput === branch;
        });
      };

      for (const node of graphNodes) {
        if (consumed.has(node.id)) continue;

        if (!shouldRun(node)) {
          steps.push({
            nodeId: node.id,
            type: node.type,
            status: "skipped",
            iteration: opts.iteration,
          });
          continue;
        }

        const executor = getExecutor(node.type as NodeType);
        const before = context;

        let result: Record<string, unknown>;
        try {
          result = await executor({
            data: node.data as Record<string, unknown>,
            nodeId: node.id,
            userId,
            workflowId,
            runId: inngestEventId,
            context,
            step: scopedStep,
            publish,
          });
        } catch (error) {
          steps.push({
            nodeId: node.id,
            type: node.type,
            status: "error",
            iteration: opts.iteration,
            error: error instanceof Error ? error.message : String(error),
          });
          await recordFailure();
          throw error;
        }

        // Loop: run the "each" body once per item, then continue on "done"
        if (
          node.type === NodeType.LOOP &&
          Array.isArray(result[LOOP_ITEMS_KEY])
        ) {
          const items = result[LOOP_ITEMS_KEY] as unknown[];
          const variableName = String(
            (node.data as Record<string, unknown>)?.variableName || "loop",
          );
          const bodyIds = descendantsVia(node.id, "each", connections);
          const body = graphNodes.filter((n) => bodyIds.has(n.id));
          for (const id of bodyIds) consumed.add(id);

          const { [LOOP_ITEMS_KEY]: _items, ...base } = result;
          const results: Record<string, unknown>[] = [];

          steps.push({
            nodeId: node.id,
            type: node.type,
            status: "success",
            iteration: opts.iteration,
            output: { [variableName]: { count: items.length } },
          });

          for (let i = 0; i < items.length; i++) {
            const iterationContext = {
              ...base,
              [variableName]: { item: items[i], index: i, count: items.length },
            };
            const after = await runGraph(body, iterationContext, {
              seeded: new Map([[node.id, "each"]]),
              suffix: `${opts.suffix ?? ""}:${node.id}#${i}`,
              iteration: i,
            });
            results.push(diffContext(iterationContext, after));
          }

          context = {
            ...base,
            [variableName]: { count: items.length, results },
          };
          ran.set(node.id, "done");
          continue;
        }

        const branch =
          typeof result[BRANCH_KEY] === "string"
            ? (result[BRANCH_KEY] as string)
            : null;
        const { [BRANCH_KEY]: _branch, ...rest } = result;
        context = rest;
        ran.set(node.id, branch);
        steps.push({
          nodeId: node.id,
          type: node.type,
          status: "success",
          branch,
          iteration: opts.iteration,
          output: diffContext(before, context),
        });
      }

      return context;
    };

    const context = await runGraph(nodes, initialData, { isRoot: true });

    await step.run("update-execution", async () => {
      return prisma.execution.update({
        where: { inngestEventId, workflowId },
        data: {
          status: ExecutionStatus.SUCCESS,
          completedAt: new Date(),
          output: context as Prisma.InputJsonValue,
          steps: steps as unknown as Prisma.InputJsonValue,
        },
      });
    });

    return {
      workflowId,
      result: context,
    };
  },
);

/** Every minute: start runs for schedule triggers in active workflows whose cron matches. */
export const scheduleTick = inngest.createFunction(
  { id: "schedule-tick", retries: 0 },
  { cron: "* * * * *" },
  async ({ step }) => {
    const due = await step.run("find-due-schedules", async () => {
      const now = new Date();
      now.setSeconds(0, 0);

      const nodes = await prisma.node.findMany({
        where: {
          type: NodeType.SCHEDULE_TRIGGER,
          workflow: { active: true },
        },
        select: { id: true, workflowId: true, data: true },
      });

      return nodes
        .filter((node) => {
          const data = (node.data ?? {}) as Record<string, string>;
          const cron = resolveSchedule(data);
          if (!cron) return false;
          try {
            return cronMatches(cron, now, data.timezone || "UTC");
          } catch {
            return false;
          }
        })
        .map((node) => ({
          nodeId: node.id,
          workflowId: node.workflowId,
          minute: now.toISOString(),
        }));
    });

    for (const item of due) {
      await step.run(`fire-${item.nodeId}`, async () => {
        await sendWorkflowExecution(
          {
            workflowId: item.workflowId,
            triggerType: NodeType.SCHEDULE_TRIGGER,
            triggerNodeId: item.nodeId,
            initialData: { schedule: { firedAt: item.minute } },
          },
          // Same id within a minute → Inngest drops duplicates
          `schedule-${item.nodeId}-${item.minute}`,
        );
      });
    }

    return { fired: due.length };
  },
);

/** Every 2 minutes: start a run for each new email matching a Gmail trigger. */
export const gmailPoll = inngest.createFunction(
  { id: "gmail-poll", retries: 0, concurrency: { limit: 1 } },
  { cron: "*/2 * * * *" },
  async ({ step }) => {
    const triggers = await step.run("find-gmail-triggers", async () => {
      const nodes = await prisma.node.findMany({
        where: { type: NodeType.GMAIL_TRIGGER, workflow: { active: true } },
        select: {
          id: true,
          workflowId: true,
          data: true,
          workflow: { select: { userId: true } },
        },
      });
      return nodes.map((n) => ({
        nodeId: n.id,
        workflowId: n.workflowId,
        userId: n.workflow.userId,
        data: (n.data ?? {}) as Record<string, string>,
      }));
    });

    let fired = 0;
    for (const trigger of triggers) {
      fired += await step.run(`poll-${trigger.nodeId}`, async () => {
        if (!trigger.data.credentialId) return 0;
        const credential = await prisma.credential.findUnique({
          where: { id: trigger.data.credentialId, userId: trigger.userId },
        });
        if (!credential || credential.type !== "GMAIL") return 0;

        const state = await prisma.nodeState.findUnique({
          where: { nodeId_key: { nodeId: trigger.nodeId, key: "lastUid" } },
        });
        const account = parseGmailCredential(decrypt(credential.value));
        const { messages, lastUid } = await fetchNewGmail(
          account,
          Number(state?.value ?? 0),
        );

        await prisma.nodeState.upsert({
          where: { nodeId_key: { nodeId: trigger.nodeId, key: "lastUid" } },
          create: {
            nodeId: trigger.nodeId,
            key: "lastUid",
            value: String(lastUid),
          },
          update: { value: String(lastUid) },
        });

        const fromFilter = (trigger.data.fromContains ?? "")
          .toLowerCase()
          .trim();
        const subjectFilter = (trigger.data.subjectContains ?? "")
          .toLowerCase()
          .trim();
        const matching = messages.filter(
          (m) =>
            // Skip mail we sent ourselves, from the login or the send-as alias
            ![account.email, account.fromEmail ?? ""].some(
              (own) => own && m.from.toLowerCase() === own.toLowerCase(),
            ) &&
            (!fromFilter ||
              `${m.fromName} ${m.from}`.toLowerCase().includes(fromFilter)) &&
            (!subjectFilter ||
              m.subject.toLowerCase().includes(subjectFilter)) &&
            // The switch saves a boolean; older data may hold the string "true"
            (String(trigger.data.repliesOnly) !== "true" || !!m.inReplyTo),
        );

        for (const email of matching) {
          await sendWorkflowExecution(
            {
              workflowId: trigger.workflowId,
              triggerType: NodeType.GMAIL_TRIGGER,
              triggerNodeId: trigger.nodeId,
              initialData: { email },
            },
            `gmail-${trigger.nodeId}-${email.uid}`,
          );
        }
        return matching.length;
      });
    }
    return { fired };
  },
);
