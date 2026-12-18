import { test, expect } from "vitest";
import { fake } from "./fake";
import { internet } from "../src/checks/internet";
import { https } from "../src/checks/https";
test("TCP and latency", async () => {
  expect(
    (await internet(fake({ tcpConnect: async () => ({ ok: false }) }))).status,
  ).toBe("fail");
  expect(
    (
      await internet(
        fake({
          exec: async () => ({ code: 0, stdout: "time=150ms\n".repeat(3) }),
        }),
      )
    ).status,
  ).toBe("warn");
});
test("HTTPS status and timing", async () => {
  const probe = (data: import("../src/types").HttpsProbeResult) =>
    https(fake({ httpsProbe: async () => ({ ...data }) }));
  expect((await probe({ statusCode: 302 })).status).toBe("ok");
  expect((await probe({ statusCode: 503 })).status).toBe("fail");
  expect((await probe({ statusCode: 200, ttfbMs: 2001 })).status).toBe("warn");
  expect((await probe({ errorCode: "CERT_HAS_EXPIRED" })).reason).toBe(
    "CERT_HAS_EXPIRED",
  );
});
