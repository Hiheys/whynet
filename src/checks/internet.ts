import type { Context, CheckResult } from "../types";
import { PUBLIC } from "../meta";
import { pingHost, type Ping } from "./ping";
import { tcpConnect } from "./tcp";
export interface Internet {
  tcp: Awaited<ReturnType<typeof tcpConnect>>[];
  ping?: Ping;
  icmpBlocked?: boolean;
}
export async function internet({
  env,
  timeoutMs,
}: Context): Promise<CheckResult<Internet>> {
  const [tcp, ping] = await Promise.all([
    Promise.all(PUBLIC.map((host) => tcpConnect(env, host, timeoutMs))),
    pingHost(env, PUBLIC[0]!, 3, timeoutMs),
  ]);
  const ok = tcp.some((r) => r.ok);
  const icmpBlocked =
    ok && !!(ping?.icmpBlocked || (ping?.method === "icmp" && !ping.received));
  const warn =
    icmpBlocked ||
    (ping?.method === "icmp" && ping.lossPct >= 20) ||
    (ping?.avgMs ?? 0) >= 150;
  return {
    id: "internet",
    durationMs: 0,
    data: { tcp, ping, icmpBlocked },
    status: !ok ? "fail" : warn ? "warn" : "ok",
    reason: !ok ? "tcp-failed" : warn ? "slow-or-lossy" : undefined,
  };
}
