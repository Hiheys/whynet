import type { Rule } from "../engine";
const id = "https-server-error";
const rule: Rule = {
  id,
  priority: 71,
  evaluate(c) {
    const code = c.https.data?.statusCode;
    if (c.https.status !== "fail" || !code || code < 500) return null;
    return {
      ruleId: id,
      severity: "fail",
      messageKey: id,
      actionKey: id + ".action",
      params: { host: c.target, code },
    };
  },
};
export default rule;
