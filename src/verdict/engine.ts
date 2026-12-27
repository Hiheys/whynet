import rule10 from "./rules/no-network";
import rule15 from "./rules/apipa";
import rule20 from "./rules/no-gateway";
import rule30 from "./rules/gateway-unreachable";
import rule40 from "./rules/internet-down-gateway-ok";
import rule50 from "./rules/dns-failing";
import rule55 from "./rules/dns-system-only-broken";
import rule60 from "./rules/dns-slow";
import rule70 from "./rules/https-tls-error";
import rule71 from "./rules/https-server-error";
import rule72 from "./rules/cert-expiring";
import rule75 from "./rules/https-unreachable";
import rule80 from "./rules/gateway-lossy";
import rule85 from "./rules/latency-high";
import rule90 from "./rules/icmp-blocked";
import rule95 from "./rules/check-failed";
import rule96 from "./rules/check-warning";
import rule100 from "./rules/all-ok";
import type {
  CheckResult,
  Report,
  Finding,
  HttpsProbeResult,
  DnsProbe,
} from "../types";
import type { Ping } from "../checks/ping";
import type { Internet } from "../checks/internet";
export interface RuleContext extends Pick<
  Report,
  "checks" | "target" | "detected"
> {
  local: CheckResult;
  gateway: CheckResult<Ping>;
  internet: CheckResult<Internet>;
  dns: CheckResult<{ probes: DnsProbe[] }>;
  https: CheckResult<HttpsProbeResult>;
}
export interface Rule {
  id: string;
  priority: number;
  evaluate(ctx: RuleContext): Finding | null;
}
export const rules = [
  rule10,
  rule15,
  rule20,
  rule30,
  rule40,
  rule50,
  rule55,
  rule60,
  rule70,
  rule71,
  rule72,
  rule75,
  rule80,
  rule85,
  rule90,
  rule95,
  rule96,
  rule100,
].sort((a, b) => a.priority - b.priority);
export function verdict(c: RuleContext): Report["verdict"] {
  const hits: Finding[] = [];
  for (const rule of rules) {
    const hit = rule.evaluate(c);
    if (!hit) continue;
    if (rule === rule95 && hits.some((f) => f.severity === "fail")) continue;
    if ((rule === rule96 || rule === rule100) && hits.length) continue;
    hits.push(hit);
  }
  const primary = hits.find((f) => f.severity === "fail") ?? hits[0]!;
  return { primary, others: hits.filter((f) => f !== primary).slice(0, 3) };
}
