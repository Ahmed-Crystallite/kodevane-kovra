export type AiProvider = "anthropic" | "openai" | "gemini";

/** Suggestions only: the field accepts any model id the provider offers. */
export const AI_MODELS: Record<
  AiProvider,
  { default: string; options: { id: string; label: string }[] }
> = {
  anthropic: {
    default: "claude-opus-5-5",
    options: [
      { id: "claude-opus-5-5", label: "Claude Opus 5.5 (best default)" },
      { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (cheaper, fast)" },
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (cheapest)" },
      {
        id: "claude-fable-5-2",
        label: "Claude Fable 5.2 (most capable, priciest)",
      },
    ],
  },
  openai: {
    default: "gpt-4",
    options: [
      { id: "gpt-4", label: "GPT-4" },
      { id: "gpt-4o", label: "GPT-4o" },
      { id: "gpt-4o-mini", label: "GPT-4o mini" },
      { id: "gpt-4.1", label: "GPT-4.1" },
      { id: "gpt-4.1-mini", label: "GPT-4.1 mini" },
    ],
  },
  gemini: {
    default: "gemini-2.0-flash",
    options: [
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash" },
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro" },
    ],
  },
};

export const resolveModel = (provider: AiProvider, model?: string) =>
  model?.trim() || AI_MODELS[provider].default;

/** Text of the final step; skips reasoning blocks. */
export const extractText = (
  steps: { content: { type: string; text?: string }[] }[],
): string => {
  const last = steps.at(-1);
  if (!last) return "";
  return last.content
    .filter((part) => part.type === "text")
    .map((part) => part.text ?? "")
    .join("");
};
