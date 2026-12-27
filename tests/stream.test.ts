import { test, vi, expect } from "vitest";
import { env } from "../src/env";
import { execFile } from "node:child_process";
vi.mock("node:child_process", () => ({
  execFile: vi.fn((_cmd, _args, options, done) => ({
    stdout: {
      on: (_event: string, read: (chunk: string) => void) => {
        read("1 2");
        read("ms\r\n2 *");
        done({ killed: true }, "1 2ms\r\n2 *");
        expect(options.timeout).toBe(12000);
      },
    },
  })),
}));
test("execFile receives cap and partial lines survive timeout", async () => {
  const lines: string[] = [];
  const r = await env.execStream("tracert", ["1.1.1.1"], {
    timeoutMs: 12000,
    onLine: (l) => lines.push(l),
  });
  expect(execFile).toHaveBeenCalledOnce();
  expect(lines).toEqual(["1 2ms", "2 *"]);
  expect(r.error).toBe("TIMEOUT");
});
