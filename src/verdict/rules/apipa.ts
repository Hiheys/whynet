import type { Rule } from "../engine";
const id = "apipa";
const rule: Rule = {
  id,
  priority: 15,
  evaluate(c) {
    return c.local.reason === "apipa"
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
