import { get } from "node:http";
import { execFile } from "node:child_process";
import { open, readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";
import { getServers, Resolver, lookup } from "node:dns/promises";
import { connect, isIPv4 } from "node:net";
import { request } from "node:https";
import type { TLSSocket } from "node:tls";
import type { Env, HttpsProbeResult } from "./types";
import { NAME } from "./meta";
export function debug(...args: unknown[]) {
  if (process.env.DEBUG === NAME) console.error(...args);
}
export const env: Env = {
  platform: process.platform,
  now: Date.now,
  networkInterfaces,
  dnsServers: getServers,
  readFile: (path) => readFile(path, "utf8").catch(() => undefined),
  exec: (cmd, args, timeoutMs) =>
    env.execStream(cmd, args, { timeoutMs, onLine: () => {} }),
  execStream: (cmd, args, { timeoutMs: timeout, onLine }) =>
    new Promise((resolve) => {
      let pending = "";
      const child = execFile(
        cmd,
        args,
        {
          timeout,
          windowsHide: true,
          encoding: "latin1",
          env: { ...process.env, LC_ALL: "C" },
        },
        (err, stdout) => {
          if (pending) onLine(pending);
          debug(cmd, stdout);
          resolve({
            stdout,
            code: err ? (typeof err.code === "number" ? err.code : null) : 0,
            error: err?.killed
              ? "TIMEOUT"
              : err?.code === "ENOENT"
                ? "ENOENT"
                : err && typeof err.code !== "number"
                  ? "OTHER"
                  : undefined,
          });
        },
      );
      child.stdout?.on("data", (chunk: Buffer | string) => {
        const lines = (
          pending +
          (typeof chunk === "string" ? chunk : chunk.toString("latin1"))
        ).split(/\r?\n/);
        pending = lines.pop() ?? "";
        for (const line of lines) onLine(line);
      });
    }),
  async resolve4(host, server, timeout) {
    const start = Date.now();
    const resolver =
      server === "system-os" ? undefined : new Resolver({ timeout, tries: 1 });
    resolver?.setServers(server === "system" ? getServers() : [server]);
    let timer: NodeJS.Timeout | undefined;
    try {
      const addresses = await Promise.race([
        resolver
          ? resolver.resolve4(host)
          : lookup(host, { family: 4, all: true }).then((rows) =>
              rows.map((row) => row.address),
            ),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject({ code: "ETIMEOUT" });
            resolver?.cancel();
          }, timeout);
        }),
      ]);
      return { addresses, ms: Date.now() - start };
    } finally {
      clearTimeout(timer);
    }
  },
  tcpConnect: (host, port, timeout) =>
    new Promise((resolve) => {
      const start = Date.now(),
        socket = connect({ host, port, family: 4 });
      function done(errorCode?: string) {
        clearTimeout(timer);
        socket.destroy();
        resolve({ ok: !errorCode, errorCode, ms: Date.now() - start });
      }
      const timer = setTimeout(() => done("ETIMEDOUT"), timeout);
      socket
        .once("connect", () => done())
        .once("error", (e: NodeJS.ErrnoException) => done(e.code ?? "OTHER"));
    }),
  httpProbe: (url, timeout) =>
    new Promise((resolve, reject) => {
      const req = get(url, { family: 4, agent: false }, (res) => {
        const status = res.statusCode ?? 0,
          contentType = res.headers["content-type"],
          redirectTo = res.headers.location;
        let body = "";
        function finish() {
          clearTimeout(timer);
          resolve({ status, body, contentType, redirectTo });
          res.destroy();
        }
        res.once("error", reject);
        if (status !== 200 || contentType?.includes("html")) return finish();
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
          if (body.length > 4096) finish();
        });
        res.once("end", finish);
      });
      const timer = setTimeout(
        () => req.destroy(new Error("timeout")),
        timeout,
      );
      req.once("error", reject).once("close", () => clearTimeout(timer));
    }),
  httpsProbe: (host, timeout) =>
    new Promise((resolve) => {
      const start = Date.now(),
        data: HttpsProbeResult = { dnsMs: 0 };
      let last = start;
      const req = request(
        {
          hostname: host,
          method: "HEAD",
          agent: false,
          family: 4,
          rejectUnauthorized: true,
          ...(isIPv4(host) ? { servername: "" } : {}),
        },
        (res) => {
          data.statusCode = res.statusCode;
          data.ttfbMs = Date.now() - start;
          res.resume();
          finish();
        },
      );
      function finish(errorCode?: string) {
        clearTimeout(timer);
        req.destroy();
        resolve({ ...data, errorCode });
      }
      const timer = setTimeout(() => finish("ETIMEDOUT"), timeout);
      req.once("socket", (socket) => {
        socket.once("lookup", () => {
          last = Date.now();
          data.dnsMs = last - start;
        });
        socket.once("connect", () => {
          data.tcpMs = Date.now() - last;
          last = Date.now();
        });
        socket.once("secureConnect", () => {
          data.tlsMs = Date.now() - last;
          const date = (socket as TLSSocket).getPeerCertificate()?.valid_to;
          if (date)
            data.certDaysLeft = Math.floor(
              (Date.parse(date) - Date.now()) / 86400000,
            );
        });
      });
      req.once("error", (e: NodeJS.ErrnoException) =>
        finish(e.code ?? "OTHER"),
      );
      req.end();
    }),
};
export async function openLog(path: string) {
  const file = await open(path, "a", 0o600);
  return {
    append: (event: object) => file.appendFile(JSON.stringify(event) + "\n"),
    close: () => file.close(),
  };
}
