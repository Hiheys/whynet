import type { Rule } from "../engine";
const id = "internet-down-gateway-ok";
const rule: Rule = {
  id,
  priority: 40,
  evaluate(c) {
    return ["ok", "warn"].includes(c.gateway.status) &&
      c.internet.status === "fail"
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
