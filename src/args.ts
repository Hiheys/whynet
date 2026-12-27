import { parseArgs } from "node:util";
import { valid } from "./host";
import { NAME, VERSION, DEFAULT_HOST } from "./meta";
import { detectLang, translate } from "./i18n";
export function parse(args: string[]) {
  let lang = detectLang();
  try {
    const { values: v, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        json: { type: "boolean" },
        trace: { type: "boolean" },
        "no-trace": { type: "boolean" },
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
      lang,
      json: !!v.json,
      watch: !!v.watch,
      noColor: !!v["no-color"],
    } as const;
  } catch {
    return { code: 64, text: translate(lang)("usage") } as const;
  }
}
