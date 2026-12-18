import type { Env } from "../types";
export async function tcpConnect(env: Env, host: string, timeout: number) {
  const port = 443;
  return {
    host,
    port,
    ...(await env
      .tcpConnect(host, port, timeout)
      .catch(() => ({ ok: false, ms: undefined, errorCode: "OTHER" }))),
  };
}
