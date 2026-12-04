import {
  getQuickJS,
  type QuickJSContext,
  type QuickJSHandle,
  shouldInterruptAfterDeadline,
} from "quickjs-emscripten";
import type { NodeExecutor } from "@/features/executions/types";
import { fail, requireVariableName, withNodeStatus } from "../lib/runtime";

type CodeData = {
  variableName?: string;
  code?: string;
};

const TIMEOUT_MS = 5_000;
const MEMORY_LIMIT = 64 * 1024 * 1024;
const MAX_LOGS = 200;

const stringify = (value: unknown) =>
  typeof value === "string" ? value : JSON.stringify(value);

const errorMessage = (vm: QuickJSContext, handle: QuickJSHandle) => {
  const err = vm.dump(handle) as { name?: string; message?: string } | string;
  if (typeof err === "string") return err;
  if (err?.message === "interrupted")
    return `Code took longer than ${TIMEOUT_MS / 1000}s`;
  return [err?.name, err?.message].filter(Boolean).join(": ") || stringify(err);
};

/**
 * Runs user JavaScript inside QuickJS compiled to WebAssembly. The code gets
 * `$input` (a copy of earlier step results) and `console.log`, nothing from
 * the server: no process, require, network or file system. Time, memory and
 * stack are capped. Whatever the code returns is stored under the variable.
 */
export const runUserCode = async (
  code: string,
  input: Record<string, unknown>,
) => {
  const QuickJS = await getQuickJS();
  const runtime = QuickJS.newRuntime();
  runtime.setMemoryLimit(MEMORY_LIMIT);
  runtime.setMaxStackSize(1024 * 1024);
  runtime.setInterruptHandler(
    shouldInterruptAfterDeadline(Date.now() + TIMEOUT_MS),
  );
  const vm = runtime.newContext();
  const logs: string[] = [];

  try {
    const log = vm.newFunction("log", (...args) => {
      if (logs.length < MAX_LOGS) {
        logs.push(args.map((a) => stringify(vm.dump(a))).join(" "));
      }
    });
    const consoleObj = vm.newObject();
    vm.setProp(consoleObj, "log", log);
    vm.setProp(vm.global, "console", consoleObj);
    log.dispose();
    consoleObj.dispose();

    // Data goes in as JSON text and is parsed inside the sandbox
    const setup = vm.evalCode(
      `globalThis.$input = JSON.parse(${JSON.stringify(JSON.stringify(input ?? {}))});`,
    );
    if (setup.error) {
      const message = errorMessage(vm, setup.error);
      setup.error.dispose();
      throw new Error(message);
    }
    setup.value.dispose();

    const evaluated = vm.evalCode(
      `(async () => {
${code}
})()`,
      "code-node.js",
    );
    if (evaluated.error) {
      const message = errorMessage(vm, evaluated.error);
      evaluated.error.dispose();
      throw new Error(message);
    }

    const settled = vm.resolvePromise(evaluated.value);
    evaluated.value.dispose();

    // Run queued promise jobs until there are none left
    for (;;) {
      const jobs = runtime.executePendingJobs();
      if (jobs.error) {
        const message = errorMessage(vm, jobs.error);
        jobs.error.dispose();
        throw new Error(message);
      }
      if (jobs.value === 0) break;
    }

    let timer: NodeJS.Timeout | undefined;
    const outcome = await Promise.race([
      settled,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 50);
      }),
    ]).finally(() => clearTimeout(timer));

    if (!outcome) {
      throw new Error(
        "Code is waiting on something that never finishes. Timers and network calls are not available here.",
      );
    }
    if (outcome.error) {
      const message = errorMessage(vm, outcome.error);
      outcome.error.dispose();
      throw new Error(message);
    }
    const raw = vm.dump(outcome.value);
    outcome.value.dispose();
    // Round-trip through JSON so the value is serialisable step output
    const value = raw === undefined ? null : JSON.parse(JSON.stringify(raw));
    return { value, logs };
  } finally {
    vm.dispose();
    runtime.dispose();
  }
};

export const codeExecutor: NodeExecutor<CodeData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    const variableName = requireVariableName("Code", data.variableName);
    if (!data.code?.trim()) {
      fail("Code", "No code to run");
    }

    return step.run(`code-${nodeId}`, async () => {
      try {
        const { value, logs } = await runUserCode(data.code as string, context);
        return {
          ...context,
          [variableName]: logs.length
            ? { result: value, logs }
            : { result: value },
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return fail("Code", message);
      }
    });
  });
};
