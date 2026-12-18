import { test, expect } from "vitest";
import { run } from "../src/run";
import { fake } from "./fake";
import type { Env } from "../src/types";
const scenarios: Record<string, Partial<Env>> = {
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
for (const [id, env] of Object.entries(scenarios))
  test(id, async () => {
    const r = await run(fake(env));
    expect(r.verdict.primary.ruleId).toBe(id);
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
