import { share } from "./report/share";
import { release } from "node:os";
import { parse } from "./args";
import { env, debug, openLog } from "./env";
import { run } from "./run";
import { shouldPause } from "./pause";
import { translate, detectLang } from "./i18n";
import { terminal, spinner } from "./report/terminal";
import { unicode } from "./report/ansi";
import { json } from "./report/json";
import { watch } from "./watch";
import type { Report } from "./types";
async function main() {
  const opts = parse(process.argv.slice(2));
  if (opts.code !== undefined) {
    process.exitCode = opts.code;
    (opts.code ? console.error : console.log)(opts.text);
    return;
  }
  const tty = !!process.stdout.isTTY;
  const color = tty && !opts.noColor && process.env.NO_COLOR === undefined;
  const measure = async () => {
    const spin =
      tty && process.stderr.isTTY && !opts.json && !opts.share
        ? spinner(opts.lang, (s) => process.stderr.write(s))
        : undefined;
    return run({ ...opts, env }, spin?.progress).finally(() => spin?.stop());
  };
  const print = async (report: Report) => {
    const output = opts.share
      ? share(report, opts.lang, opts.redact, {
          node: process.versions.node,
          arch: process.arch,
          release: release(),
          zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        })
      : opts.json
        ? json(report)
        : terminal(
            report,
            opts.lang,
            color,
            tty,
            unicode(env.platform, process.env),
            opts.trace === "always",
          );
    await new Promise<void>((resolve) =>
      process.stdout.write(output + "\n", () => resolve()),
    );
  };
  if (opts.watch) {
    const controller = new AbortController();
    process.once("SIGINT", () => controller.abort());
    let log;
    try {
      if (opts.log) log = await openLog(opts.log);
    } catch {
      console.error(translate(opts.lang)("log-error"));
      process.exitCode = 64;
      return;
    }
    try {
      await watch(
        env,
        opts.interval,
        opts.lang,
        controller.signal,
        (s) => process.stdout.write(s),
        tty,
        log?.append,
      );
    } finally {
      await log?.close();
    }
    return;
  }
  const report = await measure();
  await print(report);
  if (
    tty &&
    process.stdin.isTTY &&
    shouldPause(opts.json || opts.share, env.platform, process.env)
  ) {
    console.log(translate(opts.lang)("pause"));
    await new Promise((resolve) => process.stdin.once("data", resolve));
  }
  // OS lookup can keep a worker alive past the diagnostic deadline.
  process.exit(report.exitCode);
}
main().catch((e) => {
  debug(e);
  console.error(translate(detectLang())("error"));
  process.exitCode = 2;
});
