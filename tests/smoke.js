import { execFile } from "node:child_process";
execFile(
  process.execPath,
  ["dist/cli.js", "--json"],
  { timeout: 17000 },
  (error, stdout) => {
    const code = error ? error.code : 0;
    if (![0, 1, 2].includes(code) || error?.killed) throw error;
    const report = JSON.parse(stdout);
    if (
      report.schemaVersion !== 1 ||
      report.exitCode !== code ||
      report.checks.length !== 5
    )
      throw Error("Invalid report");
  },
);
