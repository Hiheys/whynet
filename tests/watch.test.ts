import { test, expect, vi } from "vitest";
import { parse } from "../src/args";
import { run } from "../src/run";
import { watch } from "../src/watch";
import { fake } from "./fake";

test("watch is opt-in and accepts JSON output", () => {
  expect(parse([]).watch).toBe(false);
  expect(parse(["--watch", "--json"])).toMatchObject({
    watch: true,
    json: true,
  });
});

test("watch waits five seconds after output, then stops during the next pause", async () => {
  const report = await run(fake());
  const stop = new AbortController();
  const measure = vi.fn(async () => report);
  const print = vi.fn(async () => {});
  vi.useFakeTimers();
  try {
    const result = watch(measure, print, stop.signal);
    await vi.advanceTimersByTimeAsync(4999);
    expect(measure).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(print).toHaveBeenCalledTimes(2);
    stop.abort();
    expect(await result).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

test("interrupting the first check suppresses incomplete output", async () => {
  const stop = new AbortController();
  const print = vi.fn();
  const result = watch(() => run(fake()), print, stop.signal);
  stop.abort();
  expect(await result).toBe(130);
  expect(print).not.toHaveBeenCalled();
});
