import type { NodeExecutor } from "@/features/executions/types";
import {
  fail,
  LOOP_ITEMS_KEY,
  requireVariableName,
  withNodeStatus,
} from "../lib/runtime";
import { renderTemplate } from "../lib/template";

type LoopData = {
  variableName?: string;
  items?: string;
  limit?: number | string;
};

/** Resolves the list; the engine then runs the "each" branch once per item. */
export const loopExecutor: NodeExecutor<LoopData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, async () => {
    requireVariableName("Loop", data.variableName);
    if (!data.items?.trim()) fail("Loop", "Choose the list to loop over");

    return step.run(`loop-${nodeId}`, async () => {
      const raw = renderTemplate(data.items, context).trim();
      let items: unknown;
      try {
        items = JSON.parse(raw);
      } catch {
        // Plain text: one item per line
        items = raw
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
      }
      if (!Array.isArray(items)) {
        return fail(
          "Loop",
          "The list must be a JSON array, e.g. {{json mySearch.places}}",
        );
      }
      const limit = Number(data.limit) > 0 ? Number(data.limit) : 100;
      return { ...context, [LOOP_ITEMS_KEY]: items.slice(0, limit) };
    });
  });
};
