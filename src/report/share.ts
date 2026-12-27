import type { Report } from "../types";
import type { Trace } from "../checks/traceroute";
import { translate, type Lang } from "../i18n";
import { privateIp } from "../private";
import { describe } from "./terminal";
export function share(
  r: Report,
  lang: Lang,
  redact: boolean,
  runtime: { node: string; release: string; arch: string; zone: string },
) {
  const t = translate(lang);
  const details = describe(r, lang, ", ");
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: runtime.zone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(r.startedAt));
  const os =
    (
      { win32: "Windows", linux: "Linux", darwin: "macOS" } as Record<
        string,
        string
      >
    )[r.platform] ?? r.platform;
  const out = [
    "**" + r.tool.name + " " + t("report") + "**",
    "- " + t("time") + ": " + date + " (" + runtime.zone + ")",
    "- " +
      r.tool.name +
      " " +
      r.tool.version +
      " · Node " +
      runtime.node +
      " · " +
      os +
      " (" +
      runtime.release +
      ") " +
      runtime.arch,
    "- " + t("target") + ": " + r.target,
    "",
  ];
  for (const f of [r.verdict.primary, ...r.verdict.others]) {
    out.push(
      "**" +
        t("verdict") +
        ":** " +
        f.severity.toUpperCase() +
        " " +
        t(f.messageKey, f.params),
      "",
    );
    if (f.actionKey)
      out.push("**" + t("suggest") + ":** " + t(f.actionKey, f.params), "");
  }
  function row(...cells: string[]) {
    out.push(
      "| " +
        cells
          .map((v) =>
            v
              .replace(/[\r\n\x1b]/g, " ")
              .replace(/\|/g, "\\|")
              .replace(/</g, "&lt;"),
          )
          .join(" | ") +
        " |",
    );
  }
  row(t("check"), t("status"), t("details"));
  out.push("|---|---|---|");
  for (const c of r.checks) {
    if (
      c.id === "traceroute" &&
      ["disabled", "not-needed"].includes(c.reason ?? "")
    )
      continue;
    row(
      t(c.id),
      c.status.toUpperCase(),
      redact && c.id === "local" ? (r.detected.localIp ?? "-") : details(c),
    );
  }
  for (const c of r.checks) {
    if (c.id !== "traceroute" || !c.data) continue;
    const trace = c.data as Trace;
    out.push("", "**" + t("traceroute") + " " + trace.target + "**", "");
    row(t("hop"), "IP", "RTT (ms)", t("loss"));
    out.push("|---|---|---|---|");
    for (const h of trace.hops)
      row(
        String(h.hop),
        h.ip ?? "-",
        h.rttMs?.join(", ") ?? "-",
        h.lost + "/" + h.sent,
      );
  }
  const text = out.join("\n");
  return redact
    ? text.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, (ip) =>
        privateIp(ip) ? ip.replace(/\d+$/, "x") : ip,
      )
    : text;
}
