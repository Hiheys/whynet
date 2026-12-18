import type { Context, CheckResult, HttpsProbeResult } from "../types";
export async function https({
  env,
  target,
  timeoutMs,
}: Context): Promise<CheckResult<HttpsProbeResult>> {
  const data = await env.httpsProbe(target, timeoutMs);
  const reason =
    data.errorCode ??
    (!data.statusCode || data.statusCode >= 500
      ? "http-error"
      : (data.certDaysLeft ?? Infinity) < 14
        ? "cert-expiring"
        : (data.ttfbMs ?? 0) > 2000
          ? "slow"
          : undefined);
  return {
    id: "https",
    durationMs: 0,
    data,
    reason,
    status: !reason
      ? "ok"
      : reason === "slow" || reason === "cert-expiring"
        ? "warn"
        : "fail",
  };
}
