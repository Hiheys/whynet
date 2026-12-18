import type { Rule } from "../engine";
const id = "latency-high";
const rule: Rule = {
  id,
  priority: 85,
  evaluate(c) {
    return c.internet.status === "warn" &&
      (c.internet.data?.ping?.avgMs ?? 0) >= 150
      ? {
          ruleId: id,
          messageKey: id,
          severity: "warn",
          actionKey: id + ".action",
          params: { ms: Math.round(c.internet.data?.ping?.avgMs ?? 0) },
        }
      : null;
  },
};
export default rule;
