import { isIPv4 } from "node:net";
export interface Route {
  gateway: string;
  localIp?: string;
  iface?: string;
}
export function windows(s: string): Route | undefined {
  const rows = [
    ...s.matchAll(
      /^\s*0\.0\.0\.0\s+0\.0\.0\.0\s+(\d{1,3}(?:\.\d{1,3}){3})\s+(\d{1,3}(?:\.\d{1,3}){3})\s+(\d+)\s*$/gm,
    ),
  ].filter((m) => isIPv4(m[1]!) && isIPv4(m[2]!));
  const row = rows.sort((a, b) => Number(a[3]) - Number(b[3]))[0];
  if (row) return { gateway: row[1]!, localIp: row[2] };
}
export function linux(s: string): Route | undefined {
  const row = s
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.trim().split(/\s+/))
    .filter(
      ([, dest, g, flags]) =>
        dest === "00000000" &&
        /^[a-f\d]{8}$/i.test(g ?? "") &&
        parseInt(flags!, 16) & 2,
    )
    .sort((a, b) => Number(a[6]) - Number(b[6]))[0];
  if (row)
    return {
      iface: row[0],
      gateway: row[2]!
        .match(/../g)!
        .reverse()
        .map((n) => parseInt(n, 16))
        .join("."),
    };
}
export function unix(s: string): Route | undefined {
  const gateway = /(?:^\s*gateway:|^default via)\s+([\d.]+)/m.exec(s)?.[1];
  if (gateway && isIPv4(gateway))
    return { gateway, iface: /(?:^\s*interface:| dev)\s+(\S+)/m.exec(s)?.[1] };
}
