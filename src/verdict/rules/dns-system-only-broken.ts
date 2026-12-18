import type { Rule } from "../engine";
const id = "dns-system-only-broken";
const rule: Rule = {
  id,
  priority: 55,
  evaluate(c) {
    return c.dns.data?.probes[0]?.ok === false &&
      c.dns.data.probes.slice(2).some((p) => p.ok)
      ? {
          ruleId: id,
          messageKey: id,
          severity: c.dns.status === "fail" ? "fail" : "warn",
          actionKey: id + ".action",
          params: { ip: c.detected.dnsServers.join(", ") ?? "?" },
        }
      : null;
  },
};
export default rule;
