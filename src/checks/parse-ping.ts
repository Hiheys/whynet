import type { PingStats } from "../types";
export function stats(
  times: number[],
  sent: number,
  method: PingStats["method"],
): PingStats {
  const received = times.length;
  return {
    method,
    sent,
    received,
    lossPct: ((sent - received) / sent) * 100,
    jitterMs:
      times.slice(1).reduce((s, t, i) => s + Math.abs(t - times[i]!), 0) /
      Math.max(1, received - 1),
    ...(received
      ? {
          minMs: Math.min(...times),
          maxMs: Math.max(...times),
          avgMs: times.reduce((a, b) => a + b) / received,
        }
      : {}),
  };
}
export function parsePing(stdout: string, count = 3) {
  const times = stdout.split(/\r?\n/).flatMap((line) => {
    const matches = [...line.matchAll(/[=<]\s*(\d+(?:[.,]\d+)?)\s*ms/gi)];
    const m = matches[0];
    return matches.length === 1 && m
      ? [m[0].startsWith("<") ? 0.5 : Number(m[1]!.replace(",", "."))]
      : [];
  });
  return stats(times.slice(0, count), count, "icmp");
}
