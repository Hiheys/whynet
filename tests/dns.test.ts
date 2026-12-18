import { test, expect } from "vitest";
import { fake } from "./fake";
import { dns } from "../src/checks/dns";
test.each([
  ["system", 2, "ok"],
  ["system", 300, "warn"],
  ["system-os", 10, "warn"],
  ["1.1.1.1", 2, "fail"],
] as const)("resolver %s %i", async (server, ms, status) => {
  const ctx = fake({
    resolve4: async (_, s) => {
      if (server !== s) throw { code: "ETIMEOUT" };
      return { addresses: ["1.2.3.4"], ms };
    },
  });
  ctx.target = "1.1.1.1";
  const result = await dns(ctx);
  expect(result.status).toBe(status);
  expect(result.data?.domain).toBe("example.com");
  expect(result.data?.probes).toHaveLength(4);
});
