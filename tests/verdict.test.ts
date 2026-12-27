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
  expect(verdict(c).others[0]?.ruleId).toBe("apipa");
});
