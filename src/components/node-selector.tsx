"use client";

import { createId } from "@paralleldrive/cuid2";
import { useReactFlow } from "@xyflow/react";
import { GlobeIcon, MousePointerClickIcon, SearchIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NODE_DEFINITIONS } from "@/features/nodes/definitions";
import { NodeType } from "@/generated/prisma";
import { Input } from "./ui/input";

export type NodeTypeOption = {
  type: NodeType;
  label: string;
  description: string;
  keywords?: string;
  icon: React.ComponentType<{ className?: string }> | string;
};

const triggerNodes: NodeTypeOption[] = [
  {
    type: NodeType.MANUAL_TRIGGER,
    keywords: "button test start",
    label: "Manual trigger",
    description: "Run the flow yourself with the Run button",
    icon: MousePointerClickIcon,
  },
  {
    type: NodeType.GOOGLE_FORM_TRIGGER,
    keywords: "webhook form survey",
    label: "Google Form",
    description: "Run when a Google Form gets a response",
    icon: "/logos/googleform.svg",
  },
  {
    type: NodeType.STRIPE_TRIGGER,
    keywords: "webhook payment",
    label: "Stripe Event",
    description: "Run when Stripe sends an event",
    icon: "/logos/stripe.svg",
  },
];

const fromDefinition = (type: NodeType): NodeTypeOption => {
  const def = NODE_DEFINITIONS[type];
  if (!def) throw new Error(`Missing node definition for ${type}`);
  return {
    type,
    label: def.label,
    description: def.description,
    keywords: def.keywords,
    icon: def.icon,
  };
};

triggerNodes.splice(
  1,
  0,
  fromDefinition(NodeType.SCHEDULE_TRIGGER),
  fromDefinition(NodeType.WEBHOOK_TRIGGER),
  fromDefinition(NodeType.GMAIL_TRIGGER),
);

const logicNodes: NodeTypeOption[] = [
  fromDefinition(NodeType.IF),
  fromDefinition(NodeType.CODE),
  fromDefinition(NodeType.LOOP),
  fromDefinition(NodeType.WAIT),
  fromDefinition(NodeType.APPROVAL),
];

const executionNodes: NodeTypeOption[] = [
  {
    type: NodeType.HTTP_REQUEST,
    keywords: "api fetch webhook rest",
    label: "HTTP Request",
    description: "Call any API or URL",
    icon: GlobeIcon,
  },
  {
    type: NodeType.GEMINI,
    keywords: "ai llm google",
    label: "Gemini",
    description: "Generate text with Google Gemini",
    icon: "/logos/gemini.svg",
  },
  {
    type: NodeType.OPENAI,
    keywords: "ai llm chatgpt gpt",
    label: "OpenAI",
    description: "Generate text with GPT models",
    icon: "/logos/openai.svg",
  },
  {
    type: NodeType.ANTHROPIC,
    keywords: "ai llm claude",
    label: "Anthropic",
    description: "Generate text with Claude",
    icon: "/logos/anthropic.svg",
  },
  {
    type: NodeType.DISCORD,
    keywords: "message chat notify",
    label: "Discord",
    description: "Post a message to a Discord channel",
    icon: "/logos/discord.svg",
  },
  {
    type: NodeType.SLACK,
    keywords: "message chat notify",
    label: "Slack",
    description: "Post a message to a Slack channel",
    icon: "/logos/slack.svg",
  },
  fromDefinition(NodeType.GMAIL),
  fromDefinition(NodeType.TELEGRAM),
  fromDefinition(NodeType.EMAIL),
  fromDefinition(NodeType.GOOGLE_SHEETS),
  fromDefinition(NodeType.GOOGLE_MAPS),
  fromDefinition(NodeType.WEBSITE_AUDIT),
  fromDefinition(NodeType.READ_FILE_AI),
  fromDefinition(NodeType.READ_FOLDER),
  fromDefinition(NodeType.NETLIFY_DEPLOY),
];

interface NodeSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function NodeSelector({
  open,
  onOpenChange,
  children,
}: NodeSelectorProps) {
  const { setNodes, getNodes, screenToFlowPosition } = useReactFlow();

  const handleNodeSelect = useCallback(
    (selection: NodeTypeOption) => {
      // Check if trying to add a manual trigger when one already exists
      if (selection.type === NodeType.MANUAL_TRIGGER) {
        const nodes = getNodes();
        const hasManualTrigger = nodes.some(
          (node) => node.type === NodeType.MANUAL_TRIGGER,
        );

        if (hasManualTrigger) {
          toast.error("Only one manual trigger is allowed per workflow");
          return;
        }
      }

      setNodes((nodes) => {
        const hasInitialTrigger = nodes.some(
          (node) => node.type === NodeType.INITIAL,
        );

        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const flowPosition = screenToFlowPosition({
          x: centerX + (Math.random() - 0.5) * 200,
          y: centerY + (Math.random() - 0.5) * 200,
        });

        const newNode = {
          id: createId(),
          data: {},
          position: flowPosition,
          type: selection.type,
        };

        if (hasInitialTrigger) {
          return [newNode];
        }

        return [...nodes, newNode];
      });

      onOpenChange(false);
    },
    [setNodes, getNodes, onOpenChange, screenToFlowPosition],
  );

  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) {
      setQuery("");
    }
  }, [open]);

  const filter = (list: NodeTypeOption[]) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return list;
    }
    return list.filter(
      (n) =>
        n.label.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        !!n.keywords?.toLowerCase().includes(q),
    );
  };

  const triggers = filter(triggerNodes);
  const actions = filter(executionNodes);
  const logic = filter(logicNodes);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <SheetHeader className="border-b p-5">
          <SheetTitle>Add a node</SheetTitle>
          <SheetDescription>
            Start with a trigger, then chain actions after it.
          </SheetDescription>
          <div className="relative mt-3">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search nodes"
              className="h-9 pl-9"
            />
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-3">
          <NodeSection
            title="Triggers"
            items={triggers}
            onSelect={handleNodeSelect}
          />
          <NodeSection
            title="Actions"
            items={actions}
            onSelect={handleNodeSelect}
          />
          <NodeSection
            title="Flow control"
            items={logic}
            onSelect={handleNodeSelect}
          />
          {triggers.length === 0 &&
            actions.length === 0 &&
            logic.length === 0 && (
              <p className="px-3 py-10 text-center text-sm text-muted-foreground">
                No nodes match &ldquo;{query}&rdquo;
              </p>
            )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

const NodeSection = ({
  title,
  items,
  onSelect,
}: {
  title: string;
  items: NodeTypeOption[];
  onSelect: (item: NodeTypeOption) => void;
}) => {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mb-4 last:mb-0">
      <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <div className="flex flex-col gap-0.5">
        {items.map((nodeType) => {
          const Icon = nodeType.icon;
          return (
            <button
              type="button"
              key={nodeType.type}
              onClick={() => onSelect(nodeType)}
              className="group flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card transition-colors group-hover:border-muted-foreground/40">
                {typeof Icon === "string" ? (
                  // biome-ignore lint/performance/noImgElement: small static brand svg
                  <img
                    src={Icon}
                    alt=""
                    className="size-[18px] object-contain"
                  />
                ) : (
                  <Icon className="size-[18px] text-foreground/80" />
                )}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-medium">{nodeType.label}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {nodeType.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
