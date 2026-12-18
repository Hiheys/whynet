import type { Rule } from "../engine";
const id = "dns-slow";
const rule: Rule = {
  id,
  priority: 60,
  evaluate(c) {
    return c.dns.reason === "slow"
      ? {
          ruleId: id,
          messageKey: id,
          severity: "warn",
          actionKey: id + ".action",
          params: { ms: c.dns.data?.probes[0]?.ms ?? 0 },
        }
      : null;
  },
};
export default rule;
