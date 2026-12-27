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
test("DNS labels and unique server", async () => {
  const r = await run(
    fake({ dnsServers: () => ["8.8.8.8", "1.1.1.1", "8.8.8.8"] }),
  );
  const row = terminal(r, "en")
    .split("\n")
    .find((x) => x.includes("System ("))!;
  expect(row.split("8.8.8.8")).toHaveLength(2);
  expect(row).toMatch(/System .*\+1 more.*OS resolver.*Cloudflare.*Google/);
  expect(r.detected.dnsServers).toHaveLength(3);
});
