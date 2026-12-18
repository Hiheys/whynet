import type { Context, CheckResult } from "../types";
export async function local({
  detected: { interface: name, localIp: ip },
}: Context): Promise<CheckResult> {
  const reason = !ip
    ? "no-ipv4"
    : ip.startsWith("169.254.")
      ? "apipa"
      : undefined;
  return {
    id: "local",
    durationMs: 0,
    status: !ip ? "fail" : reason ? "warn" : "ok",
    reason,
    data: { interface: name, ip },
  };
}
