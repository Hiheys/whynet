import { isIPv4 } from "node:net";
import type { Env, CheckResult } from "../types";
import { parseTraceroute, type Hop } from "./parse-traceroute";
export type Trace = ReturnType<typeof interpret>;
export function average(h: Hop) {
  const values = h.rttMs ?? [];
  return values.reduce((a, b) => a + b, 0) / values.length;
}
export function interpret(parsed: ReturnType<typeof parseTraceroute>) {
  const { hops, reachedDestination } = parsed;
  const replies = hops.filter((h) => h.ip && h.rttMs?.length);
  const last = replies.at(-1)?.hop ?? 0;
  const firstBadHop = reachedDestination
    ? undefined
    : hops.find((h) => h.hop > last)?.hop;
  let latencyJumpHop: number | undefined;
  for (let i = 1; i < replies.length - 1; i++) {
    const threshold = average(replies[i - 1]!) + 80;
    if (replies.slice(i).every((h) => average(h) >= threshold)) {
      latencyJumpHop = replies[i]!.hop;
      break;
    }
  }
  return { ...parsed, firstBadHop, latencyJumpHop };
}
export function shouldTrace(
  mode: "auto" | "always" | "never" = "auto",
  checks: CheckResult[],
) {
  return (
    mode === "always" ||
    (mode === "auto" &&
      checks.some((c) =>
        c.id === "dns"
          ? c.status === "fail"
          : ["gateway", "internet", "https"].includes(c.id) &&
            ["fail", "warn"].includes(c.status),
      ))
  );
}
export async function traceroute(
  env: Env,
  target: string,
  budget: number,
): Promise<CheckResult<Trace>> {
  const start = env.now();
  const base = { id: "traceroute" as const, durationMs: 0 };
  const skip = (reason: string) => ({
    ...base,
    status: "skipped" as const,
    reason,
  });
  if (!isIPv4(target)) return skip("invalid-host");
  const lines: string[] = [];
  const execute = async (cmd: string, args: string[]) => {
    const timeoutMs = Math.min(12000, budget) - (env.now() - start);
    if (timeoutMs < 1) return;
    return env.execStream(cmd, [...args, target], {
      timeoutMs,
      onLine: (line) => lines.push(line),
    });
  };
  let res =
    env.platform === "win32"
      ? await execute("tracert", ["-d", "-h", "12", "-w", "1000"])
      : await execute("traceroute", ["-n", "-m", "12", "-w", "1", "-q", "1"]);
  if (res?.error === "ENOENT" && env.platform === "linux")
    res = await execute("tracepath", ["-n", "-m", "12"]);
  if (!res || res.error === "ENOENT" || res.error === "OTHER")
    return skip("traceroute-unavailable");
  const data = interpret(
    parseTraceroute(lines.length ? lines.join("\n") : res.stdout, target),
  );
  const status = data.firstBadHop
    ? "fail"
    : !data.reachedDestination
      ? "skipped"
      : data.latencyJumpHop
        ? "warn"
        : "ok";
  return {
    ...base,
    status,
    data,
    durationMs: env.now() - start,
    reason:
      status === "skipped"
        ? "trace-incomplete"
        : status === "fail"
          ? "destination-unreached"
          : undefined,
  };
}
