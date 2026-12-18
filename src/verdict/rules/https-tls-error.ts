import type { Rule } from "../engine";
const id = "https-tls-error";
const rule: Rule = {
  id,
  priority: 70,
  evaluate(c) {
    return c.https.status === "fail" &&
      /CERT|TLS|SSL|SELF_SIGNED|VERIFY_LEAF|ISSUER/.test(
        c.https.data?.errorCode ?? "",
      )
      ? {
          ruleId: id,
          messageKey: id,
          severity: "fail",
          actionKey: id + ".action",
          params: { host: c.target, code: c.https.data?.errorCode ?? "?" },
        }
      : null;
  },
};
export default rule;
