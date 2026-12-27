import type { Rule } from "../engine";

const id = "captive-portal";
const rule: Rule = {
  id,
  priority: 52,
  evaluate(c) {
    if (c.internet.status !== "ok" || c.captive?.reason !== "portal")
      return null;
    return {
      ruleId: id,
      severity: "warn",
      messageKey: id,
      actionKey: id + ".action",
    };
  },
};
export default rule;
