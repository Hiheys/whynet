import type { Rule } from "../engine";
import tlsError from "./https-tls-error";
const id = "https-unreachable";
const rule: Rule = {
  id,
  priority: 75,
  evaluate(c) {
    return c.https.status === "fail" &&
      !c.https.data?.statusCode &&
      !tlsError.evaluate(c) &&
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
