import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

function invoke(...args) {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      ["dist/cli.js", ...args],
      { timeout: 28000 },
      (error, stdout, stderr) => {
        if (error && (error.killed || typeof error.code !== "number"))
          return reject(error);
        resolve({ code: error?.code ?? 0, stdout, stderr });
      },
    );
  });
}
const version = await invoke("--version");
assert.equal(version.code, 0);
assert.equal(
  version.stdout.trim(),
  JSON.parse(await readFile("package.json", "utf8")).version,
);
const help = await invoke("--lang", "pl", "--help");
assert.equal(help.code, 0);
assert.match(help.stdout, /Pomoc/);
for (const arg of ["-n", "a b", "; rm -rf /"]) {
  const usage = await invoke(arg);
  assert.equal(usage.code, 64);
  assert.ok(usage.stderr.trim());
}
const { code, stdout, stderr } = await invoke("--json");
assert.ok([0, 1, 2].includes(code));
assert.equal(stderr, "");
const report = JSON.parse(stdout);
assert.equal(report.schemaVersion, 1);
assert.equal(report.exitCode, code);
assert.deepEqual(
  report.checks.slice(0, 6).map((check) => check.id),
  ["local", "gateway", "dns", "internet", "https", "captive"],
);
