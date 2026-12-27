import { interpret } from "../src/checks/traceroute";
import { test, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { parseTraceroute } from "../src/checks/parse-traceroute";
const fixture = async (name: string) =>
  parseTraceroute(
    await readFile("tests/fixtures/traceroute/" + name + ".txt", "utf8"),
    "1.1.1.1",
  );
test.each(["windows-en", "windows-pl", "linux", "macos", "jump", "tracepath"])(
  "%s reaches destination",
  async (name) => {
    const r = await fixture(name);
    expect(r.reachedDestination).toBe(true);
    expect(r.hops[0]?.ip).toBe("192.168.1.1");
  },
);
test("Windows times and silent hops", async () => {
  expect((await fixture("windows-en")).hops[0]).toMatchObject({
    sent: 3,
    lost: 1,
    rttMs: [0.5, 2],
  });
  const { hops } = await fixture("windows-pl");
  expect(hops[0]?.rttMs).toEqual([0.5, 1.5, 2]);
  expect(hops[1]).toMatchObject({ hop: 2, lost: 3, sent: 3 });
});
test("partial final line", async () => {
  expect((await fixture("partial")).hops).toHaveLength(2);
  expect((await fixture("dead")).reachedDestination).toBe(false);
});
test("path interpretation", async () => {
  expect(interpret(await fixture("windows-pl")).firstBadHop).toBeUndefined();
  expect(interpret(await fixture("dead")).firstBadHop).toBe(3);
  expect(interpret(await fixture("partial")).firstBadHop).toBeUndefined();
  const p = await fixture("jump");
  expect(interpret(p).latencyJumpHop).toBe(2);
  p.hops[3]!.rttMs = [4];
  expect(interpret(p).latencyJumpHop).toBeUndefined();
});
