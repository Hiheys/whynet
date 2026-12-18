import type { Rule } from "../engine";
const id = "check-warning";
const rule: Rule = {
  id,
  priority: 96,
  evaluate(c) {
    return c.checks.some((r) => r.status === "warn")
      ? {
          ruleId: id,
          messageKey: id,
          severity: "warn",
          actionKey: id + ".action",
        }
      : null;
  },
};
export default rule;
