import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

function invoke(...args) {
  return new Promise((resolve, reject) => {
    const watching = args.includes("--watch");
    // Windows child.kill("SIGINT") force-terminates Node. Exercise the same
    // process event from a test-only preload on that platform.
    const windowsWatch = watching && process.platform === "win32";
    const preload = windowsWatch
      ? [
          "--import",
          "data:text/javascript,setTimeout(()=>process.emit('SIGINT'),5000)",
        ]
      : [];
    const child = execFile(
      process.execPath,
      [...preload, "dist/cli.js", ...args],
      { timeout: 28000 },
      (error, stdout, stderr) => {
        if (error && (error.killed || typeof error.code !== "number"))
          return reject(error);
        resolve({ code: error?.code ?? 0, stdout, stderr });
      },
    );
    if (watching && !windowsWatch) {
      const timer = setTimeout(() => child.kill("SIGINT"), 5000);
      child.once("close", () => clearTimeout(timer));
    }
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
assert.equal(report.checks[6].id, "traceroute");
const shared = await invoke("--share");
assert.ok([0, 1, 2].includes(shared.code));
assert.ok(shared.stdout.startsWith("**whynet report**"));
assert.equal(shared.stderr, "");
const watch = await invoke("--watch", "--interval", "2", "--lang", "en");
assert.equal(watch.code, 0);
assert.match(watch.stdout, /Watched .*checks [1-9].*availability/);
console.log("Watch summary verified");
