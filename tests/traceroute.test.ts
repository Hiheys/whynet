import { test, expect, vi } from "vitest";
import { fake } from "./fake";
import { traceroute, shouldTrace } from "../src/checks/traceroute";
test.each([
  ["win32", "tracert"],
  ["darwin", "traceroute"],
  ["linux", "traceroute"],
] as const)("command on %s", async (platform, cmd) => {
  const execStream = vi.fn(fake().env.execStream);
  const { env } = fake({ platform, execStream });
  await traceroute(env, "-h", 12000);
  expect(execStream).not.toHaveBeenCalled();
  expect((await traceroute(env, "1.1.1.1", 20000)).reason).toBe(
    "traceroute-unavailable",
  );
  expect(execStream.mock.calls[0]?.[0]).toBe(cmd);
  expect(execStream.mock.calls[0]?.[2].timeoutMs).toBe(12000);
  if (platform === "linux")
    expect(execStream.mock.calls[1]?.[0]).toBe("tracepath");
});
test("auto trigger", () => {
  const checks = [{ id: "dns", status: "warn", durationMs: 0 }] as const;
  expect(shouldTrace("auto", [...checks])).toBe(false);
  expect(shouldTrace("always", [])).toBe(true);
  expect(shouldTrace("never", [{ ...checks[0], status: "fail" }])).toBe(false);
  expect(shouldTrace("auto", [{ ...checks[0], status: "fail" }])).toBe(true);
});
