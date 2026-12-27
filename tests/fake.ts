import type { Context, Env } from "../src/types";
export function fake(overrides: Partial<Env> = {}): Context {
  const localIp = "192.168.1.5",
    gateway = "192.168.1.1";
  return {
    target: "example.com",
    lang: "en",
    timeoutMs: 4000,
    detected: { localIp, gateway, dnsServers: [gateway] },
    env: {
      platform: "win32",
      now: () => 0,
      dnsServers: () => [gateway],
      readFile: async () => undefined,
      networkInterfaces: () => ({
        Ethernet: [
          {
            address: localIp,
            family: "IPv4",
            internal: false,
            cidr: null,
            mac: "",
            netmask: "",
          },
        ],
      }),
      exec: async (cmd) => ({
        code: 0,
        stdout:
          cmd === "route"
            ? "0.0.0.0 0.0.0.0 " + gateway + " " + localIp + " 1"
            : "time=2ms\n".repeat(3),
      }),
      execStream: async () => ({ code: null, stdout: "", error: "ENOENT" }),
      tcpConnect: async () => ({ ok: true, ms: 5 }),
      resolve4: async () => ({ addresses: ["1.2.3.4"], ms: 7 }),
      httpProbe: async () => ({ status: 200, body: "success" }),
      httpsProbe: async () => ({
        statusCode: 200,
        tlsMs: 10,
        ttfbMs: 30,
        certDaysLeft: 40,
      }),
      ...overrides,
    },
  };
}
