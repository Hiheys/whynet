import { isIPv4 } from "node:net";
export interface Hop {
  hop: number;
  ip?: string;
  rttMs?: number[];
  sent: number;
  lost: number;
}
export function parseTraceroute(stdout: string, target: string) {
  const hops: Hop[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const number = /^\s*(\d{1,2})(?:\??:)?\s/.exec(line);
    if (!number || !Number(number[1])) continue;
    const ip = line
      .match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g)
      ?.filter(isIPv4)
      .at(-1);
    const times = [...line.matchAll(/(?:<\s*)?(\d+(?:[.,]\d+)?)\s*ms/gi)].map(
      (m) => (m[0].startsWith("<") ? 0.5 : Number(m[1]!.replace(",", "."))),
    );
    const lost = line.match(/\*/g)?.length ?? 0;
    // tracepath uses numbered lines without stars for missing replies.
    if (!times.length && !lost && !number[0].includes(":")) continue;
    if (ip && !times.length) continue;
    const hop = Number(number[1]);
    const row = {
      hop,
      ip,
      rttMs: times.length ? times : undefined,
      lost: lost || Number(!times.length),
      sent: times.length + lost || 1,
    };
    if (hops.at(-1)?.hop === hop) {
      if (ip) hops[hops.length - 1] = row;
    } else hops.push(row);
  }
  return { target, hops, reachedDestination: hops.at(-1)?.ip === target };
}
