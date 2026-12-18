import type { Rule } from "../engine";
const id = "gateway-lossy";
const rule: Rule = {
  id,
  priority: 80,
  evaluate(c) {
    return c.gateway.status === "warn"
      ? {
          ruleId: id,
          messageKey: id,
          severity: "warn",
          actionKey: id + ".action",
          params: {
            loss: Math.round(c.gateway.data?.lossPct ?? 0),
            ms: Math.round(c.gateway.data?.avgMs ?? 0),
          },
        }
      : null;
  },
};
export default rule;
