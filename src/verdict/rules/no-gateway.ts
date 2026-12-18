import type { Rule } from "../engine";
const id = "no-gateway";
const rule: Rule = {
  id,
  priority: 20,
  evaluate(c) {
    return !c.detected.gateway && c.local.status === "ok"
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
