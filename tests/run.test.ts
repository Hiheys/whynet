import { test, expect, vi } from "vitest";
import { run } from "../src/run";
import { fake } from "./fake";
import type { Env } from "../src/types";
const scenarios: Record<string, Partial<Env>> = {
  "dns-system-only-broken": {
    resolve4: async (_, resolver) => {
      if (resolver.startsWith("system")) throw { code: "ETIMEOUT" };
      return { addresses: ["192.0.2.1"], ms: 20 };
    },
  },
  "https-server-error": { httpsProbe: async () => ({ statusCode: 503 }) },
  "https-tls-error": {
    httpsProbe: async () => ({ errorCode: "CERT_HAS_EXPIRED" }),
  },
  "all-ok": {},
  "dns-failing": {
    resolve4: async () => {
      throw { code: "ETIMEOUT" };
    },
  },
  "gateway-unreachable": {
    exec: async (cmd, args, t) =>
      cmd === "ping" && args.at(-1) === "192.168.1.1"
        ? { stdout: "", code: 1 }
        : fake().env.exec(cmd, args, t),
    tcpConnect: async (h) => ({ ok: h !== "192.168.1.1" }),
  },
  "no-network": { networkInterfaces: () => ({}) },
};
test("the global deadline bounds a stalled check even with a 30 second timeout", async () => {
  const signal = new AbortController();
  const timeout = vi
    .spyOn(AbortSignal, "timeout")
    .mockReturnValue(signal.signal);
  try {
    const r = await run({
      ...fake({
        httpsProbe: () => {
          signal.abort();
          return new Promise(() => {});
        },
      }),
      timeoutMs: 30000,
    });
    expect(timeout).toHaveBeenCalledWith(15000);
    expect(r.checks[4]?.reason).toBe("timeout");
    expect(r.exitCode).toBe(2);
  } finally {
    timeout.mockRestore();
  }
});
test("filtered ICMP still reports a working TCP connection", async () => {
  const r = await run(
    fake({
      exec: async (cmd, args, t) =>
        cmd === "ping"
          ? { code: 1, stdout: "" }
          : fake().env.exec(cmd, args, t),
    }),
  );
  expect(r.verdict.primary.ruleId).toBe("icmp-blocked");
  expect(r.exitCode).toBe(1);
});
for (const [id, env] of Object.entries(scenarios))
  test(id, async () => {
    const r = await run(fake(env));
    expect(r.verdict.primary.ruleId).toBe(id);
    expect(r.verdict.others).toEqual([]);
    expect(r.exitCode).toBe(id === "all-ok" ? 0 : 2);
  });
test("exceptions and stalled probes", async () => {
  const r = await run({
    ...fake({
      httpsProbe: async () => {
        throw Error();
      },
      resolve4: () => new Promise(() => {}),
    }),
    timeoutMs: 10,
  });
  expect(r.checks[4]?.reason).toBe("exception");
  expect(r.checks[2]?.reason).toBe("timeout");
});
