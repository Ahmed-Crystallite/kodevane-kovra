import type { NodeExecutor } from "@/features/executions/types";
import { BRANCH_KEY, withNodeStatus } from "../lib/runtime";
import { renderTemplate } from "../lib/template";

export type IfOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "starts_with"
  | "greater_than"
  | "less_than"
  | "is_empty"
  | "is_not_empty"
  | "is_true";

type IfData = {
  left?: string;
  operator?: IfOperator;
  right?: string;
  caseSensitive?: boolean;
};

export const evaluateCondition = (
  data: IfData,
  context: Record<string, unknown>,
) => {
  const caseSensitive = data.caseSensitive ?? false;
  const norm = (v: string) =>
    caseSensitive ? v.trim() : v.trim().toLowerCase();
  const left = renderTemplate(data.left, context);
  const right = renderTemplate(data.right, context);
  const l = norm(left);
  const r = norm(right);

  switch (data.operator ?? "equals") {
    case "equals":
      return l === r;
    case "not_equals":
      return l !== r;
    case "contains":
      return l.includes(r);
    case "not_contains":
      return !l.includes(r);
    case "starts_with":
      return l.startsWith(r);
    case "greater_than":
      return Number(left) > Number(right);
    case "less_than":
      return Number(left) < Number(right);
    case "is_empty":
      return (
        l === "" ||
        l === "null" ||
        l === "undefined" ||
        l === "[]" ||
        l === "{}"
      );
    case "is_not_empty":
      return !(
        l === "" ||
        l === "null" ||
        l === "undefined" ||
        l === "[]" ||
        l === "{}"
      );
    case "is_true":
      return ["true", "1", "yes"].includes(l);
    default:
      return false;
  }
};

export const ifExecutor: NodeExecutor<IfData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  return withNodeStatus(publish, nodeId, () =>
    step.run(`if-${nodeId}`, async () => {
      const passed = evaluateCondition(data, context);
      return {
        ...context,
        [BRANCH_KEY]: passed ? "true" : "false",
      };
    }),
  );
};
