import {
  GlobeIcon,
  type LucideIcon,
  MousePointerClickIcon,
  PlusIcon,
} from "lucide-react";
import { NodeType } from "@/generated/prisma";
import { NODE_DEFINITIONS } from "./definitions";

const BUILT_IN: Partial<
  Record<NodeType, { label: string; icon: LucideIcon | string }>
> = {
  [NodeType.INITIAL]: { label: "Start", icon: PlusIcon },
  [NodeType.MANUAL_TRIGGER]: {
    label: "Manual trigger",
    icon: MousePointerClickIcon,
  },
  [NodeType.GOOGLE_FORM_TRIGGER]: {
    label: "Google Form",
    icon: "/logos/googleform.svg",
  },
  [NodeType.STRIPE_TRIGGER]: { label: "Stripe", icon: "/logos/stripe.svg" },
  [NodeType.HTTP_REQUEST]: { label: "HTTP Request", icon: GlobeIcon },
  [NodeType.GEMINI]: { label: "Gemini", icon: "/logos/gemini.svg" },
  [NodeType.OPENAI]: { label: "OpenAI", icon: "/logos/openai.svg" },
  [NodeType.ANTHROPIC]: { label: "Anthropic", icon: "/logos/anthropic.svg" },
  [NodeType.DISCORD]: { label: "Discord", icon: "/logos/discord.svg" },
  [NodeType.SLACK]: { label: "Slack", icon: "/logos/slack.svg" },
};

/** Display name and icon for any node type. */
export const getNodeMeta = (
  type: string,
): { label: string; icon: LucideIcon | string } => {
  const def = NODE_DEFINITIONS[type as NodeType];
  if (def) return { label: def.label, icon: def.icon };
  return BUILT_IN[type as NodeType] ?? { label: type, icon: PlusIcon };
};
