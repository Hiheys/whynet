import { isIPv4 } from "node:net";
export function privateIp(ip: string) {
  if (!isIPv4(ip)) return false;
  const [a, b = 0] = ip.split(".").map(Number);
  return (
    a === 10 ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}
