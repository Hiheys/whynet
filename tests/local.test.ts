import { test, expect } from "vitest";
import { fake } from "./fake";
import { local } from "../src/checks/local";
import { gateway } from "../src/checks/gateway";
test("APIPA and TCP fallback", async () => {
  const ctx = fake({
    exec: async () => ({ code: null, error: "ENOENT", stdout: "" }),
  });
  ctx.detected.localIp = "169.254.1.1";
  expect((await local(ctx)).reason).toBe("apipa");
  expect((await gateway(ctx)).data?.method).toBe("tcp");
  ctx.env.exec = async () => ({ code: 1, stdout: "" });
  expect((await gateway(ctx)).data?.icmpBlocked).toBe(true);
});
