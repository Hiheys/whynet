import type { Context, CheckResult } from "../types";
import { pingHost, type Ping } from "./ping";
export async function gateway({
  env,
  detected: { gateway },
  timeoutMs,
}: Context): Promise<CheckResult<Ping & { gateway: string }>> {
  const base = { id: "gateway" as const, durationMs: 0 };
  if (!gateway) return { ...base, status: "skipped", reason: "no-gateway" };
  const ping = await pingHost(env, gateway, 3, timeoutMs);
  if (!ping) return { ...base, status: "skipped", reason: "ping-unavailable" };
  const status = !ping.received
    ? "fail"
    : ping.lossPct || (ping.avgMs ?? 0) >= 30
      ? "warn"
      : "ok";
  return {
    ...base,
    data: { gateway, ...ping },
    status,
    reason:
      status === "fail"
        ? "unreachable"
        : status === "warn"
          ? "slow-or-lossy"
          : undefined,
  };
}
