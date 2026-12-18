import { parse } from "./args";
import { env, debug } from "./env";
import { run } from "./run";
import { shouldPause } from "./pause";
import { translate, detectLang } from "./i18n";
import { terminal, spinner } from "./report/terminal";
import { unicode } from "./report/ansi";
import { json } from "./report/json";
async function main() {
  const opts = parse(process.argv.slice(2));
  if (opts.code !== undefined) {
    process.exitCode = opts.code;
    (opts.code ? console.error : console.log)(opts.text);
    return;
  }
  const tty = !!process.stdout.isTTY;
  const spin =
    tty && process.stderr.isTTY && !opts.json
      ? spinner(opts.lang, (s) => process.stderr.write(s))
      : undefined;
  const report = await run({ ...opts, env }, spin?.progress).finally(() =>
    spin?.stop(),
  );
  const color = tty && !opts.noColor && process.env.NO_COLOR === undefined;
  const output = opts.json
    ? json(report)
    : terminal(
        report,
        opts.lang,
        color,
        tty,
        unicode(env.platform, process.env),
      );
  await new Promise<void>((resolve) =>
    process.stdout.write(output + "\n", () => resolve()),
  );
  if (
    tty &&
    process.stdin.isTTY &&
    shouldPause(opts.json, env.platform, process.env)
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
