import type { Context, CheckResult } from "../types";
export const PORTAL_URL = "http://detectportal.firefox.com/success.txt";
export interface Captive {
  status: number;
  redirectTo?: string;
  matched: boolean;
}
export async function captive({
  env,
  timeoutMs,
}: Context): Promise<CheckResult<Captive>> {
  const base = { id: "captive" as const, durationMs: 0 };
  try {
    const { status, body, contentType, redirectTo } = await env.httpProbe(
      PORTAL_URL,
      timeoutMs,
    );
    const html = /html/i.test(contentType ?? "");
    const matched = status === 200 && !html && body.trim() === "success";
    const portal =
      html || (status >= 300 && status < 400) || (status === 200 && !matched);
    return {
      ...base,
      status: matched ? "ok" : portal ? "warn" : "skipped",
      reason: matched ? undefined : portal ? "portal" : "unexpected-status",
      data: { status, matched, redirectTo },
    };
  } catch {
    return { ...base, status: "skipped", reason: "unreachable" };
  }
}
