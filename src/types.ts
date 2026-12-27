export type Status = "ok" | "warn" | "fail" | "skipped";

export interface CheckResult<T = unknown> {
  id: CheckId;
  status: Status;
  durationMs: number;
  data?: T; // check-specific details
  reason?: string; // machine-readable reason for skipped/fail, e.g. "ping-unavailable"
}

export type CheckId =
  "local" | "gateway" | "dns" | "internet" | "https" | "traceroute" | "captive";

export interface PingStats {
  sent: number;
  received: number;
  lossPct: number; // 0-100
  minMs?: number;
  avgMs?: number;
  maxMs?: number;
  jitterMs?: number;
  method: "icmp" | "tcp"; // tcp = fallback
}

export interface DnsProbe {
  label: string;
  resolver: "system" | string; // "system" or IP like "1.1.1.1"
  ok: boolean;
  ms?: number;
  addresses?: string[];
  errorCode?: string; // e.g. ETIMEOUT, ENOTFOUND, ECONNREFUSED
}

export interface Report {
  schemaVersion: 1;
  tool: { name: string; version: string };
  startedAt: string; // ISO
  target: string;
  platform: NodeJS.Platform;
  detected: {
    interface?: string;
    localIp?: string;
    gateway?: string;
    dnsServers: string[];
  };
  checks: CheckResult[];
  verdict: { primary: Finding; others: Finding[] };
  exitCode: 0 | 1 | 2;
}

export interface Finding {
  ruleId: string;
  severity: "info" | "ok" | "warn" | "fail";
  messageKey: string; // i18n key
  actionKey?: string; // i18n key for "what to do"
  params?: Record<string, string | number>;
}

// Injectable system access (so tests need no network or OS)
export interface Env {
  platform: NodeJS.Platform;
  exec(
    cmd: string,
    args: string[],
    timeoutMs: number,
  ): Promise<{
    stdout: string;
    code: number | null;
    error?: "ENOENT" | "TIMEOUT" | "OTHER";
  }>;
  execStream(
    cmd: string,
    args: string[],
    options: { timeoutMs: number; onLine: (line: string) => void },
  ): ReturnType<Env["exec"]>;
  readFile(path: string): Promise<string | undefined>;
  networkInterfaces: typeof import("node:os").networkInterfaces;
  dnsServers(): string[];
  resolve4(
    host: string,
    server: string | "system",
    timeoutMs: number,
  ): Promise<{ addresses: string[]; ms: number }>;
  tcpConnect(
    host: string,
    port: number,
    timeoutMs: number,
  ): Promise<{ ok: boolean; ms?: number; errorCode?: string }>;
  httpProbe(
    url: string,
    timeout: number,
  ): Promise<{
    status: number;
    body: string;
    contentType?: string;
    redirectTo?: string;
  }>;
  httpsProbe(host: string, timeoutMs: number): Promise<HttpsProbeResult>;
  now(): number;
}

export interface HttpsProbeResult {
  dnsMs?: number;
  tcpMs?: number;
  tlsMs?: number;
  ttfbMs?: number;
  statusCode?: number;
  certDaysLeft?: number;
  errorCode?: string;
}
export interface Context {
  trace?: "auto" | "always" | "never";
  explicitTarget?: boolean;
  env: Env;
  detected: Report["detected"];
  target: string;
  timeoutMs: number;
  lang: "en" | "pl";
}
