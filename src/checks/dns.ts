import type { Context, CheckResult, DnsProbe } from "../types";
import { isIPv4 } from "node:net";
import { PUBLIC, DEFAULT_HOST } from "../meta";
export async function dns({
  env,
  target,
  timeoutMs,
}: Context): Promise<CheckResult<{ domain: string; probes: DnsProbe[] }>> {
  const domain = isIPv4(target) ? DEFAULT_HOST : target;
  const probes = await Promise.all(
    ["system", "system-os", ...PUBLIC].map(
      async (resolver): Promise<DnsProbe> => {
        try {
          const result = await env.resolve4(domain, resolver, timeoutMs);
          return { resolver, ok: result.addresses.length > 0, ...result };
        } catch (error) {
          return {
            resolver,
            ok: false,
            errorCode: (error as NodeJS.ErrnoException)?.code ?? "OTHER",
          };
        }
      },
    ),
  );
  const system = probes[0]!;
  const reason = system.ok
    ? system.ms! >= 300
      ? "slow"
      : undefined
    : probes[1]!.ok
      ? "os-only"
      : "dns-failed";
  return {
    id: "dns",
    status: reason === "dns-failed" ? "fail" : reason ? "warn" : "ok",
    durationMs: 0,
    data: { domain, probes },
    reason,
  };
}
