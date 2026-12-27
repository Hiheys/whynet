import { test, expect, vi } from "vitest";
import { watch, sample } from "../src/watch";
import { parse } from "../src/args";
import { fake } from "./fake";
import { openLog } from "../src/env";
import { readFile, mkdtemp, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
test.each([
  "--watch --json",
  "--interval 2",
  "--log x",
  "--watch --interval 1",
  "--watch 3601",
  "--watch 2.5",
  "--watch --interval NaN",
])("invalid %s", (args) => expect(parse(args.split(" ")).code).toBe(64));
test("watch options", () => {
  expect(parse(["--watch", "2"]).interval).toBe(2000);
  expect(parse(["--watch"]).interval).toBe(10000);
  expect(parse(["--watch", "--interval", "3600"]).interval).toBe(3600000);
  for (const arg of [
    "--watch",
    "--interval",
    "--log",
    "--trace",
    "--no-trace",
    "--share",
    "--redact",
  ])
    expect(parse(["--help"]).text).toContain(arg);
});
test("light probes", async () => {
  const resolve4 = vi.fn(fake().env.resolve4);
  const httpsProbe = vi.fn();
  await sample(fake({ resolve4, httpsProbe }).env, 2000);
  expect(resolve4).toHaveBeenCalledWith("example.com", "1.1.1.1", 1000);
  expect(httpsProbe).not.toHaveBeenCalled();
});
test("transitions and summary on stop", async () => {
  vi.useFakeTimers();
  try {
    const controller = new AbortController(),
      write = vi.fn(),
      log = vi.fn();
    let now = 0;
    const { env } = fake({
      now: () => now,
      tcpConnect: async () => ({ ok: now >= 4000 }),
    });
    const result = watch(env, 2000, "en", controller.signal, write, false, log);
    await vi.advanceTimersByTimeAsync(0);
    expect(write).not.toHaveBeenCalled();
    now = 2000;
    await vi.advanceTimersByTimeAsync(2000);
    now = 4000;
    await vi.advanceTimersByTimeAsync(2000);
    controller.abort();
    await result;
    expect(log.mock.calls.map(([e]) => e.to ?? e.type)).toEqual([
      "down",
      "up",
      "summary",
    ]);
    expect(write).toHaveBeenCalledTimes(3);
  } finally {
    vi.useRealTimers();
  }
});
test("append-only JSONL and invalid paths", async () => {
  const dir = await mkdtemp(tmpdir() + "/whynet-"),
    path = dir + "/events";
  try {
    for (const n of [1, 2]) {
      const log = await openLog(path);
      await log.append({ n });
      await log.close();
    }
    expect(await readFile(path, "utf8")).toBe('{"n":1}\n{"n":2}\n');
    await expect(openLog(dir + "/missing/log")).rejects.toThrow();
  } finally {
    await unlink(path);
    await rmdir(dir);
  }
});
