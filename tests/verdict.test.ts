import { parseTraceroute } from "../src/checks/parse-traceroute";
import { interpret } from "../src/checks/traceroute";
import type { Status } from "../src/types";
function trace(status: Status, lines: string) {
  return (c: RuleContext) =>
    (c.traces = [
      {
        id: "traceroute",
        durationMs: 0,
        status,
        data: interpret(parseTraceroute(lines, "1.1.1.1")),
      },
    ]);
}
import { test, expect } from "vitest";
import { rules, verdict, type RuleContext } from "../src/verdict/engine";
import en from "../src/i18n/en";
import { fake } from "./fake";
const base = { status: "ok", durationMs: 0 } as const;
const clean = (): RuleContext => ({
  target: "example.com",
  detected: fake().detected,
  checks: [],
  local: { ...base, id: "local" },
  gateway: { ...base, id: "gateway" },
  dns: { ...base, id: "dns" },
  internet: { ...base, id: "internet" },
  https: { ...base, id: "https" },
});
const cases: Record<string, (c: RuleContext) => void> = {
  "route-breaks-at-hop": trace("fail", "1 192.168.1.1 2 ms\n2 *"),
  "route-breaks-at-gateway": trace("fail", "1 *\n2 *"),
  "double-nat": trace(
    "ok",
    "1 192.168.1.1 2 ms\n2 100.64.1.1 4 ms\n3 1.1.1.1 6 ms",
  ),
  "latency-jump-at-hop": trace(
    "warn",
    "1 192.168.1.1 2 ms\n2 192.0.2.1 85 ms\n3 1.1.1.1 90 ms",
  ),
  "captive-portal": (c) =>
    (c.captive = {
      id: "captive",
      durationMs: 0,
      status: "warn",
      reason: "portal",
    }),
  "no-network": (c) => (c.local.status = "fail"),
  apipa: (c) => Object.assign(c.local, { reason: "apipa", status: "warn" }),
  "no-gateway": (c) => delete c.detected.gateway,
  "gateway-unreachable": (c) => (c.gateway.status = "fail"),
  "internet-down-gateway-ok": (c) => (c.internet.status = "fail"),
  "dns-failing": (c) => (c.dns.status = "fail"),
  "dns-system-only-broken": (c) =>
    (c.dns.data = {
      probes: ["system", "system-os", "1.1.1.1"].map((resolver, i) => ({
        resolver,
        label: resolver,
        ok: i === 2,
      })),
    }),
  "dns-slow": (c) => Object.assign(c.dns, { reason: "slow", status: "warn" }),
  "https-tls-error": (c) => {
    c.https.status = "fail";
    c.https.data = { errorCode: "CERT_HAS_EXPIRED" };
  },
  "cert-expiring": (c) => (c.https.data = { certDaysLeft: 5 }),
  "https-unreachable": (c) => (c.https.status = "fail"),
  "https-server-error": (c) => {
    c.https.status = "fail";
    c.https.data = { statusCode: 503 };
  },
  "gateway-lossy": (c) => (c.gateway.status = "warn"),
  "latency-high": (c) => {
    c.internet.status = "warn";
    c.internet.data = {
      tcp: [],
      ping: { method: "icmp", sent: 3, received: 3, lossPct: 0, avgMs: 150 },
    };
  },
  "icmp-blocked": (c) => (c.internet.data = { tcp: [], icmpBlocked: true }),
  "check-failed": (c) => c.checks.push({ ...c.local, status: "fail" }),
  "check-warning": (c) => c.checks.push({ ...c.local, status: "warn" }),
};
for (const rule of rules)
  test(rule.id, () => {
    const c = clean();
    expect(verdict(c).primary.ruleId).toBe("all-ok");
    if (rule.id !== "all-ok") {
      expect(rule.evaluate(c)).toBeNull();
      cases[rule.id]!(c);
      expect(verdict(c).primary.ruleId).toBe(rule.id);
    }
    const hit = rule.evaluate(c)!;
    expect(en).toHaveProperty([hit.messageKey]);
    if (hit.actionKey) expect(en).toHaveProperty([hit.actionKey]);
  });
test("severity then priority", () => {
  const c = clean();
  c.local.reason = "apipa";
  c.gateway.status = "fail";
  c.https.status = "fail";
  expect(verdict(c).primary.ruleId).toBe("gateway-unreachable");
  expect(verdict(c).others[0]?.ruleId).toBe("https-unreachable");
});
test("internet failure precedes route evidence", () => {
  const c = clean();
  cases["route-breaks-at-hop"]!(c);
  c.internet.status = "fail";
  const r = verdict(c);
  expect(r.primary.ruleId).toBe("internet-down-gateway-ok");
  expect(r.others[0]?.ruleId).toBe("route-breaks-at-hop");
});
test("info follows warnings", () => {
  const c = clean();
  cases["double-nat"]!(c);
  c.gateway.status = "warn";
  expect(verdict(c).others[0]?.severity).toBe("info");
});
