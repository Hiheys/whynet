import { expect, test, vi } from "vitest";
import { fake } from "./fake";
import { pingHost } from "../src/checks/ping";

test.each([
  ["win32", "-n", "-w", "1334"],
  ["linux", "-c", "-W", "2"],
  ["darwin", "-c", "-W", "1334"],
] as const)("ping flags for %s", async (platform, n, w, per) => {
  const exec = vi.fn(fake().env.exec);
  const { env } = fake({ platform, exec });
  await pingHost(env, "-n");
  expect(exec).not.toHaveBeenCalled();
  await pingHost(env, "example.com");
  expect(exec).toHaveBeenCalledWith(
    "ping",
    [n, "3", w, per, "example.com"],
    3400,
  );
});
test("short deadlines do not create artificial packet loss", async () => {
  const { env } = fake({ exec: async () => ({ stdout: "time=2ms", code: 0 }) });
  expect(await pingHost(env, "example.com", 3, 950)).toMatchObject({
    sent: 1,
    received: 1,
    lossPct: 0,
  });
});
