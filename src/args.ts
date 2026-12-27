import { parseArgs } from "node:util";
import { valid } from "./host";
import { NAME, VERSION, DEFAULT_HOST } from "./meta";
import { detectLang, translate } from "./i18n";
export function parse(args: string[]) {
  let lang = detectLang();
  try {
    args = args.flatMap((arg, i) =>
      args[i - 1] === "--watch" && /^\d+$/.test(arg)
        ? ["--interval", arg]
        : [arg],
    );
    const { values: v, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        share: { type: "boolean" },
        redact: { type: "boolean" },
        json: { type: "boolean" },
        trace: { type: "boolean" },
        "no-trace": { type: "boolean" },
        interval: { type: "string" },
        log: { type: "string" },
        watch: { type: "boolean" },
        lang: { type: "string" },
        "no-color": { type: "boolean" },
        timeout: { type: "string", default: "4" },
        version: { type: "boolean", short: "v" },
        help: { type: "boolean", short: "h" },
      },
    });
    if (v.lang !== undefined && v.lang !== "pl" && v.lang !== "en")
      throw Error();
    lang = detectLang(v.lang);
    if (
      (!v.watch && (v.interval !== undefined || v.log !== undefined)) ||
      (v.share && v.json) ||
      (v.redact && !v.share) ||
      (v.trace && v["no-trace"]) ||
      (v.watch && (v.share || v.trace || v.json))
    )
      return { code: 64, text: translate(lang)("incompatible") } as const;
    const interval = Number(v.interval ?? 10);
    if (
      v.interval !== undefined &&
      (!/^\d+$/.test(v.interval) || interval < 2 || interval > 3600)
    )
      return { code: 64, text: translate(lang)("interval-error") } as const;
    if (v.log === "")
      return { code: 64, text: translate(lang)("log-error") } as const;
    const target = positionals[0] ?? DEFAULT_HOST;
    if (
      positionals.length > 1 ||
      !valid(target) ||
      !/^([1-9]|[12]\d|30)$/.test(v.timeout)
    )
      throw Error();
    if (v.version || v.help)
      return {
        code: 0,
        text: v.version
          ? VERSION
          : NAME + " " + translate(lang)("help", { host: DEFAULT_HOST }),
      } as const;
    return {
      target,
      explicitTarget: !!positionals.length,
      trace: v.trace ? "always" : v["no-trace"] ? "never" : "auto",
      timeoutMs: Number(v.timeout) * 1000,
      lang: v.share && !v.lang ? "en" : lang,
      share: !!v.share,
      redact: !!v.redact,
      json: !!v.json,
      watch: !!v.watch,
      interval: interval * 1000,
      log: v.log,
      noColor: !!v["no-color"],
    } as const;
  } catch {
    return { code: 64, text: translate(lang)("usage") } as const;
  }
}
