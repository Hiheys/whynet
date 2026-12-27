import type { Env } from "./types";
import { DEFAULT_HOST, PUBLIC } from "./meta";
import { detectGateway } from "./detect/gateway";
import { pingHost } from "./checks/ping";
import { monitor, type Transition, type Sample } from "./watch/state";
import { translate, type Lang } from "./i18n";

export async function sample(
  env: Env,
  interval: number,
): Promise<Sample & { publicDns: boolean }> {
  const timeout = Math.min(2000, interval / 2);
  const started = env.now();
  async function gateway() {
    const route = await detectGateway(env, timeout);
    const remaining = timeout - (env.now() - started);
    return !!(
      route &&
      remaining > 0 &&
      (await pingHost(env, route.gateway, 1, remaining))?.received
    );
  }
  const resolve = async (server: string) =>
    (await env.resolve4(DEFAULT_HOST, server, timeout)).addresses.length > 0;
  const [g, d, i, p] = await Promise.allSettled([
    gateway(),
    resolve("system"),
    env.tcpConnect(PUBLIC[0]!, 443, timeout),
    resolve(PUBLIC[0]!),
  ]);
  return {
    publicDns: p.status === "fulfilled" && p.value,
    gateway: g.status === "fulfilled" && g.value,
    dns: d.status === "fulfilled" && d.value,
    internet: i.status === "fulfilled" && i.value.ok,
  };
}
export async function watch(
  env: Env,
  interval: number,
  lang: Lang,
  signal: AbortSignal,
  write: (text: string) => void,
  tty: boolean,
  log?: (event: object) => Promise<void>,
) {
  const state = monitor(env.now),
    t = translate(lang);
  const clear = tty ? "\r" + " ".repeat(80) + "\r" : "";
  let publicDns = false;
  async function emit(events: Transition[]) {
    for (const e of events) {
      await log?.(e);
      const line = t(e.layer + "." + e.to, {
        seconds: (e.outageMs ?? 0) / 1000,
      });
      write(
        clear +
          e.ts +
          " " +
          line +
          (publicDns && e.layer === "dns" && e.to === "down"
            ? " " + t("public-up")
            : "") +
          "\n",
      );
    }
    if (tty) {
      const s = state.summary();
      write(
        clear +
          (s.down.length ? s.down.map((l) => t(l)).join(", ") : "OK") +
          " " +
          t("watch.status", {
            time: s.ts.slice(11, 19),
            count: s.outages,
            pct: s.availabilityPct.toFixed(1),
          }),
      );
    }
  }
  let current: Promise<void> | undefined;
  let failure: unknown;
  await new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    function start() {
      const next = state.tick(async () => {
        const result = await sample(env, interval);
        publicDns = result.publicDns;
        return result;
      }, emit);
      if (!current)
        current = next
          .catch((e) => {
            failure = e;
            stop();
          })
          .finally(() => {
            current = undefined;
          });
    }
    function stop() {
      clearInterval(timer);
      signal.removeEventListener("abort", stop);
      resolve();
    }
    const timer = setInterval(start, interval);
    signal.addEventListener("abort", stop, { once: true });
    start();
  });
  await current;
  if (failure) throw failure;
  const s = state.summary();
  await log?.(s);
  write(
    clear +
      t("watch.summary", {
        seconds: Math.round(s.watchedMs / 1000),
        ticks: s.ticks,
        skipped: s.skippedTicks,
        count: s.outages,
        longest: s.longestMs / 1000,
        layer: s.longestLayer ? t(s.longestLayer) : "-",
        pct: s.availabilityPct.toFixed(1),
      }) +
      "\n",
  );
}
