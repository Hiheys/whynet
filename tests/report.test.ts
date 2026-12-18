import { test, expect } from "vitest";
import { fake } from "./fake";
import { run } from "../src/run";
import { terminal } from "../src/report/terminal";
import { json } from "../src/report/json";
test.each([200, 503, 302])("report %i", async (statusCode) => {
  const r = await run(
    fake({
      httpsProbe: async () => ({
        statusCode,
        certDaysLeft: statusCode === 302 ? 5 : 90,
      }),
    }),
  );
  expect(terminal(r, "en")).toMatchSnapshot();
  expect(JSON.parse(json(r))).toMatchObject({
    schemaVersion: 1,
    tool: expect.any(Object),
    startedAt: expect.any(String),
    platform: "win32",
    target: "example.com",
    detected: expect.any(Object),
    checks: expect.any(Array),
    verdict: expect.any(Object),
    exitCode: statusCode === 200 ? 0 : statusCode === 302 ? 1 : 2,
  });
});
