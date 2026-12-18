import type { Rule } from "../engine";
const id = "icmp-blocked";
const rule: Rule = {
  id,
  priority: 90,
  evaluate(c) {
    return [c.gateway.data?.icmpBlocked, c.internet.data?.icmpBlocked].some(
      Boolean,
    )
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
