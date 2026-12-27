import { average, type Trace } from "../checks/traceroute";
import type {
  Report,
  CheckResult,
  DnsProbe,
  HttpsProbeResult,
  CheckId,
} from "../types";
import type { Internet } from "../checks/internet";
import type { Ping } from "../checks/ping";
import { translate, type Lang } from "../i18n";
import { paint } from "./ansi";
export function describe(r: Report, lang: Lang, sep: string) {
  const t = translate(lang);
  const ms = (n?: number) => (n === undefined ? "-" : Math.round(n) + " ms");
  const ping = (p: Ping) =>
    [
      p.method === "tcp" ? "TCP " + ms(p.avgMs) : ms(p.avgMs),
      Math.round(p.lossPct) + "% " + t("loss"),
    ].join(sep);
  function details(c: CheckResult) {
    if (!c.data) return t(c.reason ?? c.status);
    switch (c.id) {
      case "captive":
        return t(c.reason ?? c.status);
      case "traceroute": {
        const route = c.data as Trace;
        return (
          route.target +
          " " +
          t(route.reachedDestination ? "reached" : "unreached")
        );
      }
      case "local":
        return (
          [r.detected.interface, r.detected.localIp]
            .filter(Boolean)
            .join(sep) || t(c.status)
        );
      case "gateway":
        return r.detected.gateway + sep + ping(c.data as Ping);
      case "dns": {
        const [first, ...rest] = [...new Set(r.detected.dnsServers)];
        return (c.data as { probes: DnsProbe[] }).probes
          .map((p) => {
            const server =
              p.resolver === "system" && first
                ? " (" +
                  first +
                  (rest.length ? " " + t("dns.more", { n: rest.length }) : "") +
                  ")"
                : "";
            const value = p.ok
              ? ms(p.ms)
              : /TIME(?:D)?OUT/.test(p.errorCode ?? "")
                ? t("timeout")
                : (p.errorCode ?? t("fail"));
            return t(p.label) + server + " " + value;
          })
          .join(sep);
      }
      case "internet": {
        const { tcp, ping: p } = c.data as Internet;
        return [
          ...tcp.map(
            (x) =>
              x.host +
              ":" +
              x.port +
              " " +
              (x.ok ? ms(x.ms) : (x.errorCode ?? t("fail"))),
          ),
          p && "ping " + ping(p),
        ]
          .filter(Boolean)
          .join(sep);
      }
      case "https": {
        const h = c.data as HttpsProbeResult;
        return [
          r.target,
          h.statusCode,
          h.errorCode,
          h.tlsMs !== undefined && "TLS " + ms(h.tlsMs),
          h.ttfbMs !== undefined && "TTFB " + ms(h.ttfbMs),
          h.certDaysLeft !== undefined &&
            "cert " + h.certDaysLeft + " " + t("days"),
        ]
          .filter(Boolean)
          .join(sep);
      }
    }
  }

  return details;
}
export function terminal(
  r: Report,
  lang: Lang,
  color = false,
  tty = false,
  unicode = true,
  forced = false,
) {
  const t = translate(lang),
    sep = unicode ? " • " : " | ",
    symbol = unicode
      ? { ok: "✔", fail: "✖", warn: "⚠", skipped: "-" }
      : { ok: "[OK]", fail: "[XX]", warn: "[!!]", skipped: "[--]" };
  const details = describe(r, lang, sep);
  const lines = [
    [
      r.tool.name + " " + r.tool.version,
      r.startedAt.slice(0, 16).replace("T", " ") + " UTC",
      t("target") + ": " + r.target,
    ].join(sep),
    "",
  ];
  for (const [i, f] of [r.verdict.primary, ...r.verdict.others].entries()) {
    lines.push(
      paint(
        (i ? "  " : t("verdict") + "  ") + t(f.messageKey, f.params),
        f.severity,
        color,
      ),
    );
    if (f.actionKey)
      lines.push(
        "  " + (unicode ? "→" : "->") + " " + t(f.actionKey, f.params),
      );
  }
  lines.push("");
  for (const c of r.checks) {
    if (
      c.id === "traceroute" &&
      ["disabled", "not-needed"].includes(c.reason ?? "")
    )
      continue;
    lines.push(
      paint(symbol[c.status], c.status, color) +
        " " +
        t(c.id).padEnd(16) +
        details(c),
    );
    if (c.id === "traceroute" && c.data && (forced || c.status !== "ok")) {
      const { hops, firstBadHop } = c.data as Trace;
      for (let i = 0; i < hops.length; i++) {
        const h = hops[i]!;
        if (!h.ip) {
          while (i + 1 < hops.length && !hops[i + 1]?.ip) i++;
          lines.push(
            "    " +
              h.hop +
              (h.hop === hops[i]!.hop ? "" : "-" + hops[i]!.hop) +
              "  " +
              t("silent"),
          );
        } else
          lines.push(
            "    " +
              h.hop +
              "  " +
              h.ip +
              "  " +
              Math.round(average(h)) +
              " ms" +
              (h.hop + 1 === firstBadHop ? "  " + t("lastHop") : ""),
          );
      }
    }
  }
  if (tty) lines.push("", t("hint"));
  return lines.join("\n");
}
export function spinner(lang: Lang, write: (s: string) => void) {
  let labels = "",
    i = 0;
  const timer = setInterval(
    () => write("\r" + "|/-\\"[i++ % 4] + " " + labels.padEnd(75)),
    100,
  );
  return {
    progress: (ids: CheckId[]) => {
      labels = ids.map((id) => translate(lang)(id)).join(", ");
    },
    stop: () => {
      clearInterval(timer);
      write("\r" + " ".repeat(78) + "\r");
    },
  };
}
