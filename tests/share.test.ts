import { test, expect } from "vitest";
import { fake } from "./fake";
import { run } from "../src/run";
import { share } from "../src/report/share";
const runtime = {
  node: "22.1",
  release: "10.0.26100",
  arch: "x64",
  zone: "UTC",
};
test.each([200, 302, 503])("share %i", async (statusCode) => {
  const r = await run(
    fake({
      httpsProbe: async () => ({
        statusCode,
        certDaysLeft: statusCode === 302 ? 4 : 40,
      }),
    }),
  );
  expect(share(r, "en", false, runtime)).toMatchSnapshot();
});
test("redaction covers trace, target, DNS and verdict", async () => {
  const r = await run({
    ...fake({
      execStream: async () => ({ code: 0, stdout: "1 100.64.2.3 2 ms\n2 *" }),
    }),
    trace: "always",
    target: "172.16.0.3",
  });
  const text = share(r, "en", true, runtime);
  expect(text).not.toMatch(
    /Ethernet|192\.168\.1\.\d|100\.64\.2\.3|172\.16\.0\.3/,
  );
  expect(text).toContain("100.64.2.x");
  expect(text).toMatchSnapshot();
});
