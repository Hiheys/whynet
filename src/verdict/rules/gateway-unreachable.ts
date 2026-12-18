import type { Rule } from "../engine";
const id = "gateway-unreachable";
const rule: Rule = {
  id,
  priority: 30,
  evaluate(c) {
    return c.gateway.status === "fail"
      ? {
          ruleId: id,
          messageKey: id,
          severity: "fail",
          actionKey: id + ".action",
          params: { ip: c.detected.gateway ?? "?" },
        }
      : null;
  },
};
export default rule;
