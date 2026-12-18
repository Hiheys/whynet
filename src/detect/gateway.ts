import type { Env } from "../types";
import { windows, linux, unix } from "./parse-gateway";
export async function detectGateway(env: Env, timeout: number) {
  const run = async (cmd: string, ...args: string[]) =>
    (await env.exec(cmd, args, timeout)).stdout;
  switch (env.platform) {
    case "win32":
      return windows(await run("route", "print", "-4"));
    case "darwin":
      return unix(await run("route", "-n", "get", "default"));
    case "linux": {
      const file = await env.readFile("/proc/net/route");
      return file === undefined
        ? unix(await run("ip", "route", "show", "default"))
        : linux(file);
    }
  }
}
