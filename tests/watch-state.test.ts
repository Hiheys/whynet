import { test, expect, vi } from "vitest";
import { monitor } from "../src/watch/state";
const ok = { gateway: true, dns: true, internet: true };
test("debounce, overlapping outages and recovery", () => {
  let time = 0;
  const m = monitor(() => time);
  const bad = { ...ok, dns: false, internet: false };
  time = 1000;
  expect(m.record(bad)).toEqual([]);
  m.record(ok);
  time = 2000;
  expect(m.record(bad)).toEqual([]);
  time = 3000;
  expect(m.record(bad)).toHaveLength(2);
  time = 4000;
  expect(m.record({ ...ok, dns: false })[0]).toMatchObject({
    layer: "internet",
    outageMs: 1000,
  });
  time = 5000;
  expect(m.summary()).toMatchObject({ longestMs: 2000, availabilityPct: 60 });
  expect(m.record(ok)[0]).toMatchObject({
    layer: "dns",
    outageMs: 2000,
    to: "up",
  });
  expect(m.summary().outages).toBe(2);
});
test("skip concurrent ticks", async () => {
  const m = monitor(() => 0),
    probe = vi.fn(async () => ok),
    emit = async () => {};
  await Promise.all([m.tick(probe, emit), m.tick(probe, emit)]);
  expect(probe).toHaveBeenCalledOnce();
  expect(m.summary()).toMatchObject({ ticks: 1, skippedTicks: 1 });
});
