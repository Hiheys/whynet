import en from "./en";
import pl from "./pl";
export type Lang = "en" | "pl";
export function detectLang(flag?: Lang, env = process.env) {
  return (
    flag ??
    (/^pl/i.test(
      env.LC_ALL ||
        env.LC_MESSAGES ||
        env.LANG ||
        Intl.DateTimeFormat().resolvedOptions().locale,
    )
      ? "pl"
      : "en")
  );
}
export function translate(lang: Lang) {
  const messages: Record<string, string> = lang === "pl" ? pl : en;
  return (key: string, params: Record<string, string | number> = {}) =>
    (messages[key] ?? key).replace(/\{(\w+)\}/g, (_, name) =>
      String(params[name] ?? "?"),
    );
}
