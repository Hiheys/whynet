import { isIPv4 } from "node:net";
import { PUBLIC } from "./meta";
import { captive } from "./checks/captive";
import { shouldTrace, traceroute, type Trace } from "./checks/traceroute";
import type { Context, Report, CheckId, CheckResult } from "./types";
import { NAME, VERSION } from "./meta";
import { debug } from "./env";
import { valid } from "./host";
import { active } from "./detect/interface";
import { detectGateway } from "./detect/gateway";
import { local } from "./checks/local";
import { gateway } from "./checks/gateway";
import { dns } from "./checks/dns";
import { internet } from "./checks/internet";
import { https } from "./checks/https";
import { verdict } from "./verdict/engine";
function bounded<T>(fn: () => Promise<T>, ms: number, signal: AbortSignal) {
  return new Promise<T>((resolve, reject) => {
    const expire = () => reject(new Error("timeout"));
    if (signal.aborted) return expire();
    const timer = setTimeout(expire, ms);
    signal.addEventListener("abort", expire, { once: true });
    Promise.resolve()
      .then(fn)
      .then(resolve, reject)
      .finally(() => {
        clearTimeout(timer);
        signal.removeEventListener("abort", expire);
      });
  });
}
export async function run(
  options: Omit<Context, "detected">,
  progress: (ids: CheckId[]) => void = () => {},
): Promise<Report> {
  const { env, target, timeoutMs } = options;
  if (!valid(target)) throw new Error("invalid-host");
  const began = env.now();
  const signal = AbortSignal.timeout(15000),
    startedAt = new Date(env.now()).toISOString();
  progress(["local"]);
  const [route, interfaces, dnsServers] = await Promise.all([
    bounded(() => detectGateway(env, timeoutMs), timeoutMs, signal).catch(
      () => undefined,
    ),
    Promise.resolve()
      .then(() => env.networkInterfaces())
      .catch(() => ({})),
    Promise.resolve()
      .then(() => env.dnsServers())
      .catch(() => []),
  ]);
  const nic = active(interfaces, route);
  const detected = {
    gateway: route?.gateway,
    interface: nic?.name,
    localIp: nic?.ipv4,
    dnsServers,
  };
  // Let adapter timeouts return partial results before the outer deadline.
  const ctx = { ...options, detected, timeoutMs: Math.max(1, timeoutMs - 50) };
  const pending = new Set<CheckId>();
  async function safeRun<T>(
    id: CheckId,
    fn: (ctx: Context) => Promise<CheckResult<T>>,
    limit = timeoutMs,
    deadline = signal,
  ): Promise<CheckResult<T>> {
    const start = env.now();
    pending.add(id);
    progress([...pending]);
    try {
      const result = await bounded(() => fn(ctx), limit, deadline);
      return { ...result, durationMs: env.now() - start };
    } catch (e) {
      debug(e);
      if (id === "captive")
        return {
          id,
          status: "skipped",
          reason: "unreachable",
          durationMs: env.now() - start,
        };
      return {
        id,
        status: "fail",
        reason:
          e instanceof Error && e.message === "timeout"
            ? "timeout"
            : "exception",
        durationMs: env.now() - start,
      };
    } finally {
      pending.delete(id);
      progress([...pending]);
      debug(id, env.now() - start);
    }
  }
  const l = await safeRun("local", local);
  const tasks = [
    safeRun("gateway", gateway),
    safeRun("dns", dns),
    safeRun("internet", internet),
    safeRun("https", https),
    safeRun("captive", captive),
  ] as const;
  const settled = await Promise.allSettled(tasks);
  function unwrap<T>(
    result: PromiseSettledResult<CheckResult<T>>,
    id: CheckId,
  ): CheckResult<T> {
    return result.status === "fulfilled"
      ? result.value
      : { id, status: "fail", reason: "exception", durationMs: 0 };
  }
  const g = unwrap(settled[0], "gateway"),
    d = unwrap(settled[1], "dns"),
    i = unwrap(settled[2], "internet"),
    h = unwrap(settled[3], "https");
  const portal = unwrap(settled[4], "captive");
  const checks: CheckResult[] = [l, g, d, i, h, portal];
  const traces: CheckResult<Trace>[] = [];
  if (shouldTrace(options.trace, checks)) {
    const end = Math.min(began + 25000, env.now() + 12000);
    const address = isIPv4(target)
      ? target
      : d.data?.probes.flatMap((p) => p.addresses ?? []).find(isIPv4);
    const targets = [PUBLIC[0]!];
    if (options.explicitTarget && address && !targets.includes(address))
      targets.push(address);
    for (const ip of targets) {
      const left = end - env.now();
      if (left <= 100) break;
      const result = await safeRun(
        "traceroute",
        () => traceroute(env, ip, left - 100),
        left,
        AbortSignal.timeout(left),
      );
      traces.push(result);
      if (result.reason === "traceroute-unavailable") break;
    }
  }
  if (!traces.length)
    traces.push({
      id: "traceroute",
      status: "skipped",
      durationMs: 0,
      reason: options.trace === "never" ? "disabled" : "not-needed",
    });
  checks.push(...traces);
  const result = verdict({
    target,
    detected,
    checks,
    local: l,
    captive: portal,
    traces,
    gateway: g,
    dns: d,
    internet: i,
    https: h,
  });
  const statuses = [result.primary.severity, ...checks.map((r) => r.status)];
  return {
    schemaVersion: 1,
    tool: { name: NAME, version: VERSION },
    startedAt,
    target,
    platform: env.platform,
    detected,
    checks,
    verdict: result,
    exitCode: statuses.includes("fail") ? 2 : statuses.includes("warn") ? 1 : 0,
  };
}
