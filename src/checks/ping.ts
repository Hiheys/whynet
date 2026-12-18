import type { Env, PingStats } from "../types";
import { valid } from "../host";
import { stats, parsePing } from "./parse-ping";
import { tcpConnect } from "./tcp";
export type Ping = PingStats & { icmpBlocked?: boolean };
export async function pingHost(
  env: Env,
  host: string,
  count = 3,
  timeoutMs = 4000,
): Promise<Ping | undefined> {
  if (!valid(host)) return;
  // System ping spaces replies a second apart. Do not count unsent
  // requests as lost when a short deadline prevents sending all three.
  const budget = Math.floor(timeoutMs * 0.85);
  count = Math.min(count, Math.max(1, Math.ceil((budget - 100) / 1000)));
  const win = env.platform === "win32",
    per = Math.ceil(timeoutMs / count);
  // Linux -W uses seconds, macOS and Windows use milliseconds.
  const args = [
    win ? "-n" : "-c",
    String(count),
    win ? "-w" : "-W",
    String(env.platform === "linux" ? Math.ceil(per / 1000) : per),
    host,
  ];
  const start = env.now();
  const result = await env.exec("ping", args, budget).catch(() => undefined);
  const icmp =
    result &&
    (result.error === "TIMEOUT" || (!result.error && result.code !== null))
      ? parsePing(result.stdout, count)
      : undefined;
  if (icmp?.received) return icmp;
  const remaining = Math.max(1, timeoutMs - (env.now() - start));
  const replies = await Promise.all(
    Array.from({ length: count }, () => tcpConnect(env, host, remaining)),
  );
  const tcp = stats(
    replies.flatMap((r) => (r.ok ? [r.ms ?? 0] : [])),
    count,
    "tcp",
  );
  if (!icmp) return tcp;
  return tcp.received ? { ...tcp, icmpBlocked: true } : icmp;
}
