import type { Rule } from "../engine";
const id = "dns-failing";
const rule: Rule = {
  id,
  priority: 50,
  evaluate(c) {
    return c.internet.status === "ok" && c.dns.status === "fail"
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
