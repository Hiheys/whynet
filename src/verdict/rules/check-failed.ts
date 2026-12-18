import type { Rule } from "../engine";
const id = "check-failed";
const rule: Rule = {
  id,
  priority: 95,
  evaluate(c) {
    return c.checks.some((r) => r.status === "fail")
      ? {
          ruleId: id,
          messageKey: id,
          severity: "fail",
          actionKey: id + ".action",
        }
      : null;
  },
};
export default rule;
