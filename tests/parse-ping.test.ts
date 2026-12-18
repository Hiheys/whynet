import { readFile } from "node:fs/promises";
import { test, expect } from "vitest";
import { parsePing } from "../src/checks/parse-ping";
test.each([
  ["windows-en", 3, 1, 2, 3, 1],
  ["windows-pl", 2, 0.5, 1, 1.5, 1],
  ["linux", 1, 0.532, 0.532, 0.532, 0],
  ["macos", 1, 2.5, 2.5, 2.5, 0],
  ["windows-timeout-pl", 0, undefined, undefined, undefined, 0],
  ["linux-all-lost", 0, undefined, undefined, undefined, 0],
] as const)("%s", async (name, received, minMs, avgMs, maxMs, jitterMs) =>
  expect(
    parsePing(await readFile("tests/fixtures/ping/" + name + ".txt", "utf8")),
  ).toEqual({
    sent: 3,
    received,
    minMs,
    avgMs,
    maxMs,
    jitterMs,
    method: "icmp",
    lossPct: ((3 - received) / 3) * 100,
  }),
);
