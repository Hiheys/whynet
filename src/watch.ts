import type { Report } from "./types";

export async function watch(
  measure: () => Promise<Report>,
  print: (report: Report) => Promise<void>,
  signal: AbortSignal,
) {
  let code: number = 130;
  while (!signal.aborted) {
    const report = await measure();
    if (signal.aborted) break;
    await print(report);
    code = report.exitCode;
    if (signal.aborted) break;
    await new Promise<void>((resolve) => {
      function finish() {
        clearTimeout(timer);
        signal.removeEventListener("abort", finish);
        resolve();
      }
      const timer = setTimeout(finish, 5000);
      signal.addEventListener("abort", finish, { once: true });
    });
  }
  return code;
}
