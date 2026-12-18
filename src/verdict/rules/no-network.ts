import type { Rule } from "../engine";
const id = "no-network";
const rule: Rule = {
  id,
  priority: 10,
  evaluate(c) {
    return c.local.status === "fail"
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
