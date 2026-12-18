import type { Rule } from "../engine";
const id = "cert-expiring";
const rule: Rule = {
  id,
  priority: 72,
  evaluate(c) {
    return (c.https.data?.certDaysLeft ?? Infinity) < 14
      ? {
          ruleId: id,
          messageKey: id,
          severity: "warn",
          actionKey: id + ".action",
          params: { host: c.target },
        }
      : null;
  },
};
export default rule;
