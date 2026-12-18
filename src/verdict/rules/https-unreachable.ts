import type { Rule } from "../engine";
const id = "https-unreachable";
const rule: Rule = {
  id,
  priority: 75,
  evaluate(c) {
    return c.https.status === "fail" &&
      c.internet.status === "ok" &&
      c.dns.status === "ok"
      ? {
          ruleId: id,
          messageKey: id,
          severity: "fail",
          actionKey: id + ".action",
          params: { host: c.target },
        }
      : null;
  },
};
export default rule;
