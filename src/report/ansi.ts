import type { Status } from "../types";
export function paint(text: string, status: Status | "info", enabled: boolean) {
  return enabled
    ? "\x1b[" +
        { info: 36, ok: 32, warn: 33, fail: 31, skipped: 2 }[status] +
        "m" +
        text +
        "\x1b[0m"
    : text;
}
export function unicode(platform: NodeJS.Platform, env: NodeJS.ProcessEnv) {
  return !(
    (platform === "win32" && !env.WT_SESSION && !env.TERM_PROGRAM) ||
    ["linux", "dumb"].includes(env.TERM ?? "")
  );
}
