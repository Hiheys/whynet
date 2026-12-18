# netcheck v0.0.1: implementation plan

> Working name: `netcheck` (keep it in ONE constant, `src/meta.ts`, so it can be renamed later).
> This document is a task spec for a coding agent. Follow it literally. If something is ambiguous, choose the simplest option that satisfies the acceptance criteria and note the decision in `DECISIONS.md`.

---

## 1. Goal

A cross-platform CLI that answers one question: **"why doesn't my internet work (or why is it slow)?"**

Running `npx netcheck` with no arguments performs a layered diagnosis (local interface → gateway → DNS → internet → HTTPS) and prints a **verdict first**, then details. It must work with **zero configuration, zero extra dependencies and no admin rights**.

### In scope for v0.0.1
1. Auto-detect: active interface + local IPv4, default gateway, system DNS servers.
2. Checks: gateway ping, DNS (system vs public resolvers), internet reachability (TCP + ping), HTTPS test of a target.
3. Verdict engine with a small set of rules, each producing a plain-language conclusion and a suggested action.
4. Output: colored terminal report and `--json`.
5. Languages of messages: English and Polish.
6. Tests with fixtures, CI on Windows/Linux/macOS, npm-ready packaging.

### Explicitly OUT of scope (do not implement)
Traceroute, `--watch`, `--share`, IPv6, MTU, VPN detection, captive portal detection, AV device mode, config files, telemetry, auto-update, standalone binaries. (Planned for later versions.)

---

## 2. Hard constraints

- **Node.js >= 20**, ESM only (`"type": "module"`).
- **TypeScript, `strict: true`**, plus `noUncheckedIndexedAccess`.
- **Zero runtime dependencies.** Use only Node built-ins (`node:dns/promises`, `node:net`, `node:tls`, `node:https`, `node:os`, `node:child_process`, `node:fs/promises`, `node:util`). Colors via a tiny own ANSI helper.
- **Dev dependencies allowed (and only these):** `typescript`, `tsup`, `vitest`, `@types/node`, `eslint` + `typescript-eslint`, `prettier`.
- **No admin/root rights.** No raw sockets.
- **Never throw to the user.** Every check is wrapped so a failure becomes a result with `status: "error" | "skipped"` and a reason.
- **Security:** use `execFile` (never `exec`/shell). Validate every hostname/IP passed to a child process against a strict regex (`/^[a-zA-Z0-9.-]{1,253}$/` or a valid IP via `net.isIP`). Reject anything else with a clear message.
- **Locale independence:** never rely on translated words in system command output. Parse numbers and structure only.
- **No network in unit tests.** All system access goes through injectable interfaces (see §5).
- **Total runtime budget:** full run completes in ≤ 15 s worst case (global timeout), typically 3-6 s.
- **Privacy:** no telemetry, no data leaves the machine except the probes themselves. State this in the README.

---

## 3. CLI contract

```
netcheck [host] [options]

  host                 Optional target (hostname or IP). Default: example.com for DNS/HTTPS tests.

Options
  --json               Print machine-readable JSON to stdout (no colors, no spinner).
  --lang <en|pl>       Message language. Default: auto from LC_ALL / LANG / Intl locale, fallback en.
  --no-color           Disable colors (also respect NO_COLOR env and non-TTY stdout).
  --timeout <sec>      Per-check timeout in seconds. Default 4. Range 1-30.
  -v, --version        Print version.
  -h, --help           Print help.
```

- Arguments are parsed with `node:util` `parseArgs` (no CLI library).
- **Exit codes:** `0` = all OK, `1` = warnings only, `2` = at least one error/failed layer, `64` = bad usage (invalid arguments).
- Windows: if launched by double-click (no parent TTY, i.e. `process.stdin.isTTY === false && process.stdout.isTTY === false` is NOT sufficient; use a conservative heuristic: `process.platform === "win32" && !process.env.WT_SESSION && !process.env.TERM_PROGRAM && !process.env.PROMPT` ), print "Press Enter to close..." and wait. Isolate this in `src/pause.ts` and make it a no-op when `--json` is used. (Needed later for standalone binaries; implement now but keep it tiny.)

---

## 4. Project layout

```
netcheck/
├── src/
│   ├── cli.ts                 # entry: parse args, run, print, exit code
│   ├── meta.ts                # NAME, VERSION (injected from package.json at build), REPO_URL
│   ├── types.ts               # shared types (see §5)
│   ├── run.ts                 # orchestrator: runs checks, builds Report
│   ├── env.ts                 # real system adapters (exec, dns, net) implementing interfaces from types.ts
│   ├── detect/
│   │   ├── interface.ts       # active interface + local IPv4 (os.networkInterfaces)
│   │   ├── gateway.ts         # default gateway per OS
│   │   └── parse-gateway.ts   # pure parsers: windows route print, linux /proc/net/route, macos route get
│   ├── checks/
│   │   ├── local.ts           # local interface sanity (has IPv4? APIPA?)
│   │   ├── ping.ts            # system ping wrapper + TCP fallback
│   │   ├── parse-ping.ts      # pure parser, locale independent
│   │   ├── gateway.ts         # gateway reachability (uses ping)
│   │   ├── dns.ts             # system vs public resolvers
│   │   ├── internet.ts        # TCP to 1.1.1.1:443 and 8.8.8.8:443 + ping 1.1.1.1
│   │   ├── https.ts           # DNS+TCP+TLS+HTTP timing for target, cert expiry
│   │   └── tcp.ts             # tcpConnect(host, port, timeout) helper
│   ├── verdict/
│   │   ├── engine.ts          # runs rules, picks primary finding + secondary findings
│   │   └── rules/             # ONE FILE PER RULE, see §8
│   ├── report/
│   │   ├── terminal.ts        # human output
│   │   ├── json.ts            # JSON output + schema version
│   │   └── ansi.ts            # color helpers (respect NO_COLOR / isTTY)
│   ├── i18n/
│   │   ├── index.ts           # t(key, params), detectLang()
│   │   ├── en.ts
│   │   └── pl.ts
│   └── pause.ts
├── tests/
│   ├── fixtures/
│   │   ├── ping/              # windows-en.txt, windows-pl.txt, linux.txt, macos.txt, windows-timeout-pl.txt, linux-all-lost.txt
│   │   └── route/             # windows-route-print.txt, linux-proc-net-route.txt, macos-route-get.txt
│   ├── parse-ping.test.ts
│   ├── parse-gateway.test.ts
│   ├── dns.test.ts
│   ├── verdict.test.ts
│   ├── report.test.ts
│   └── cli.test.ts            # arg parsing, exit codes
├── .github/workflows/ci.yml
├── .gitignore
├── .prettierrc
├── eslint.config.js
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
├── package.json
├── LICENSE                    # MIT
├── README.md
├── CONTRIBUTING.md
├── DECISIONS.md               # agent logs non-obvious choices here
└── PLAN.md                    # this file
```

---

## 5. Core types (`src/types.ts`)

Implement exactly these shapes (extend only if necessary and log it in `DECISIONS.md`).

```ts
export type Status = "ok" | "warn" | "fail" | "skipped";

export interface CheckResult<T = unknown> {
  id: CheckId;
  status: Status;
  durationMs: number;
  data?: T;              // check-specific details
  reason?: string;       // machine-readable reason for skipped/fail, e.g. "ping-unavailable"
}

export type CheckId =
  | "local" | "gateway" | "dns" | "internet" | "https";

export interface PingStats {
  sent: number;
  received: number;
  lossPct: number;       // 0-100
  minMs?: number; avgMs?: number; maxMs?: number; jitterMs?: number;
  method: "icmp" | "tcp"; // tcp = fallback
}

export interface DnsProbe {
  resolver: "system" | string;   // "system" or IP like "1.1.1.1"
  ok: boolean;
  ms?: number;
  addresses?: string[];
  errorCode?: string;            // e.g. ETIMEOUT, ENOTFOUND, ECONNREFUSED
}

export interface Report {
  schemaVersion: 1;
  tool: { name: string; version: string };
  startedAt: string;             // ISO
  target: string;
  platform: NodeJS.Platform;
  detected: { interface?: string; localIp?: string; gateway?: string; dnsServers: string[] };
  checks: CheckResult[];
  verdict: { primary: Finding; others: Finding[] };
  exitCode: 0 | 1 | 2;
}

export interface Finding {
  ruleId: string;
  severity: "ok" | "warn" | "fail";
  messageKey: string;            // i18n key
  actionKey?: string;            // i18n key for "what to do"
  params?: Record<string, string | number>;
}

// Injectable system access (so tests need no network or OS)
export interface Env {
  platform: NodeJS.Platform;
  exec(cmd: string, args: string[], timeoutMs: number): Promise<{ stdout: string; code: number | null; error?: "ENOENT" | "TIMEOUT" | "OTHER" }>;
  readFile(path: string): Promise<string | undefined>;
  networkInterfaces: typeof import("node:os").networkInterfaces;
  dnsServers(): string[];
  resolve4(host: string, server: string | "system", timeoutMs: number): Promise<{ addresses: string[]; ms: number }>;
  tcpConnect(host: string, port: number, timeoutMs: number): Promise<{ ok: boolean; ms?: number; errorCode?: string }>;
  httpsProbe(host: string, timeoutMs: number): Promise<HttpsProbeResult>;
  now(): number;
}
```

`src/env.ts` provides the real implementation. Tests provide fakes.

---

## 6. Detection (`src/detect/`)

### 6.1 Interface and local IP (`interface.ts`)
- Use `os.networkInterfaces()`. Pick the interface that owns the default-gateway route (match by the local IP reported by the gateway detection when available). Fallback: first non-internal IPv4 on an interface that is not obviously virtual (skip names matching `/^(lo|docker|veth|br-|virbr|vmnet|vboxnet|utun|awdl|llw|tailscale|zt)/i` and Windows names containing `vEthernet`, `VirtualBox`, `VMware`).
- Output: `{ name, ipv4 }` or `undefined`.

### 6.2 Default gateway (`gateway.ts` + `parse-gateway.ts`)
Pure parsers with fixtures. All return `{ gateway: string; localIp?: string; iface?: string } | undefined`.

- **Windows:** `route print -4` via `execFile("route", ["print", "-4"])`. Parse rows with regex
  `^\s*0\.0\.0\.0\s+0\.0\.0\.0\s+(\d{1,3}(?:\.\d{1,3}){3})\s+(\d{1,3}(?:\.\d{1,3}){3})\s+(\d+)\s*$`
  (gateway, interface IP, metric). Ignore rows where gateway is not an IP (e.g. "On-link"). Choose the lowest metric. Decode stdout as `latin1`; only ASCII structure is used.
- **Linux:** read `/proc/net/route`. Skip header, find rows with Destination `00000000` and Flags with bit `0x2` set. Gateway is little-endian hex (`0101A8C0` → `192.168.1.1`). Choose lowest Metric. Fallback if the file is unreadable: `ip route show default` and parse `default via X dev Y`.
- **macOS:** `route -n get default`; parse lines starting with `gateway:` and `interface:` (these keywords are not localized).
- If nothing is detected: return `undefined` (the verdict engine will use the `no-gateway` rule).

### 6.3 DNS servers
`dns.getServers()` from `node:dns` (system servers). Filter out IPv6 link-local for the report if noisy; keep order.

---

## 7. Checks

All checks: `async (ctx) => CheckResult`. `ctx` holds `env`, `detected`, `target`, `timeoutMs`, `lang`. Run independent checks in parallel with `Promise.allSettled`. A global `AbortSignal.timeout(15_000)` protects the whole run.

### 7.1 `local`
- `fail` if no usable non-internal IPv4 was found (reason `no-ipv4`).
- `warn` if IPv4 is in `169.254.0.0/16` (reason `apipa`).
- else `ok`, data: `{ interface, ip }`.

### 7.2 `ping` helper (`checks/ping.ts`)
`pingHost(env, host, count=3, timeoutMs): Promise<PingStats | undefined>`

- Command by OS (always `execFile`, validated host):
  - Windows: `ping -n 3 -w <timeoutMsPerReply> <host>`
  - Linux: `ping -c 3 -W <timeoutSecPerReply> <host>`
  - macOS: `ping -c 3 -W <timeoutMsPerReply> <host>` (**macOS `-W` is in milliseconds**, Linux is in seconds, comment this in code)
- Set env `LC_ALL=C` for unix calls (best effort; parser must not depend on it).
- **Parser (`parse-ping.ts`) is locale independent:**
  - Extract per-reply times with `/[=<]\s*(\d+(?:[.,]\d+)?)\s*ms/gi` (handles `time=12ms`, `czas=12ms`, `time<1ms`, `czas<1ms`, `time=0.532 ms`, decimal comma). Treat `<1ms` as `0.5`.
  - `sent` = the requested count; `received` = number of matches; `lossPct` = `(sent-received)/sent*100`.
  - Compute min/avg/max; jitter = mean absolute difference between consecutive replies (0 if < 2 replies).
  - Do NOT parse the summary lines or any translated words.
- **Fallback:** if `exec` returns `ENOENT` (no ping binary) or the process fails to run at all → return TCP-based stats via `tcpConnect(host, 443)` x3 with `method: "tcp"`. If ICMP got 100% loss but TCP:443 succeeds, report `method: "tcp"` and set a flag `icmpBlocked: true` in data (verdict may mention it).

### 7.3 `gateway`
- `skipped` (reason `no-gateway`) if none detected.
- Ping the gateway. `ok` if loss = 0 and avg < 30 ms; `warn` if 0 < loss ≤ 34% or avg ≥ 30 ms (reason `slow-or-lossy`); `fail` if loss = 100%.
- Data: `PingStats` + `gateway` IP.

### 7.4 `dns`
Probe the test domain (target if it is a hostname, otherwise `example.com`) with `resolve4`:
- **system:** `dns.promises.Resolver` with default servers (use `dns.getServers()`), plus a second probe via `dns.promises.lookup` (OS resolver, `getaddrinfo`) recorded as resolver `"system-os"`.
- **public:** `1.1.1.1` and `8.8.8.8` via a `Resolver` with `setServers([ip])`, `timeout` and `tries: 1`.
- Run all probes in parallel. Collect `DnsProbe[]`.
- Status:
  - `ok`: system probe ok, ms < 300.
  - `warn`: system ok but slow (≥ 300 ms) or only `system-os` works.
  - `fail`: all system probes failed.
  - `skipped`: never; always attempt.
- Data: `{ probes: DnsProbe[], domain }`.
- If the target is an IP address, skip the target-specific part but still test `example.com`.

### 7.5 `internet`
- TCP connect `1.1.1.1:443` and `8.8.8.8:443` in parallel (timeout per check), plus ping `1.1.1.1`.
- `ok` if any TCP connect succeeds and ping loss < 20% (or ping unavailable).
- `warn` if TCP ok but ICMP fails/lossy (`icmpBlocked`) or avg latency ≥ 150 ms.
- `fail` if all TCP connects fail.
- Data: `{ tcp: [{host, port, ok, ms}], ping?: PingStats }`.

### 7.6 `https`
Using `node:https` request (HEAD, `rejectUnauthorized: true`, no redirects followed beyond 0; a 3xx counts as success) to `https://<target or example.com>`:
- Record timings via socket events: `lookup`, `connect`, `secureConnect`, response → `{ dnsMs, tcpMs, tlsMs, ttfbMs, statusCode, certDaysLeft? }`.
- `ok`: status < 500 and TLS fine.
- `warn`: cert expires in < 14 days, or total > 2000 ms.
- `fail`: TLS error (`errorCode` e.g. `CERT_HAS_EXPIRED`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`), connection error, timeout, or status ≥ 500.
- Data: the timings object + `errorCode`.

---

## 8. Verdict engine (`src/verdict/`)

Each rule is its own file in `rules/`, exporting:

```ts
export interface Rule {
  id: string;
  priority: number;                 // lower runs first and wins as primary
  evaluate(ctx: RuleContext): Finding | null;
}
```

`RuleContext` gives typed read access to all `CheckResult`s and detection data. The engine runs all rules, sorts findings by `priority`, and returns `primary` = first finding with the highest severity-then-priority, `others` = the rest (max 3). If no rule fires, return the `all-ok` finding.

### Rules for v0.0.1 (id → condition → message → action)

| prio | id | Fires when | Message (EN meaning) | Action (EN meaning) |
|---|---|---|---|---|
| 10 | `no-network` | `local` fails (no IPv4) | No active network connection on this computer. | Check cable / Wi-Fi, then re-run. |
| 15 | `apipa` | `local` warn `apipa` | Computer has a 169.254.x.x address: it did not get an IP from DHCP. | Restart router/DHCP, reconnect the cable/Wi-Fi. |
| 20 | `no-gateway` | no default gateway detected while `local` ok | No default gateway configured. | Reconnect to the network or check router settings. |
| 30 | `gateway-unreachable` | `gateway` fail | Router at {ip} does not respond. | Check cable/Wi-Fi signal, restart the router. |
| 40 | `internet-down-gateway-ok` | `gateway` ok/warn AND `internet` fail | Local network works but there is no internet access beyond the router. | Restart modem/router; if it persists contact your ISP. |
| 50 | `dns-failing` | `internet` ok AND `dns` fail | Internet works, but DNS is failing, so names do not resolve. | Set DNS to 1.1.1.1 / 8.8.8.8 or restart the router. |
| 55 | `dns-system-only-broken` | system resolver fails, public resolvers OK | Your configured DNS server ({ip}) is not answering; public DNS works. | Change DNS server in network settings or router. |
| 60 | `dns-slow` | `dns` warn (slow) | DNS answers slowly ({ms} ms). | Try 1.1.1.1 or 8.8.8.8. |
| 70 | `https-tls-error` | `https` fail with TLS/cert errorCode | HTTPS to {host} failed with a certificate/TLS error ({code}). | Check system date/time, proxy/antivirus HTTPS scanning. |
| 75 | `https-unreachable` | `https` fail, `internet` ok, `dns` ok | Network and DNS fine, but {host} is not reachable over HTTPS. | The site/server may be down or blocked (firewall). |
| 80 | `gateway-lossy` | `gateway` warn | Unstable connection to the router ({loss}% packet loss / {ms} ms). | Move closer to Wi-Fi / try a cable / check interference. |
| 85 | `latency-high` | `internet` warn, latency ≥ 150 ms | High latency to the internet ({ms} ms). | Check for downloads, Wi-Fi quality, try later. |
| 90 | `icmp-blocked` | ICMP fails but TCP works | Ping (ICMP) is blocked, TCP connections work. | Usually harmless; the network filters ping. |
| 100 | `all-ok` | nothing else fired | Everything looks fine. | none |

Add a short `cert-expiring` warn rule (prio 72) for `certDaysLeft < 14`.

Every rule has a unit test with a minimal fixture context (at least one positive and one negative case).

---

## 9. i18n

- `src/i18n/en.ts`, `pl.ts`: flat key → template string with `{param}` placeholders. Both files must have identical key sets; a test enforces this.
- `detectLang()`: `--lang` flag > `LC_ALL` > `LC_MESSAGES` > `LANG` > `Intl.DateTimeFormat().resolvedOptions().locale`; starts with `pl` → `pl`, otherwise `en`.
- Polish copy must use correct diacritics and natural phrasing (write it properly, not machine-literal).
- Keys for: check labels, statuses, all verdict messages/actions, help text, errors.

---

## 10. Output

### 10.1 Terminal (`report/terminal.ts`)
Order: header → **verdict block** → check table → footer.

```
 netcheck 0.0.1 · 2026-12-18 14:02 · target: example.com

 VERDICT  ✖ Internet works, but DNS is failing, so names do not resolve.
          → Set DNS to 1.1.1.1 / 8.8.8.8 or restart the router.

 ✔ Local network   Ethernet · 192.168.0.23
 ✔ Gateway         192.168.0.1 · 2 ms · 0% loss
 ✖ DNS             system 192.168.0.1: timeout · 1.1.1.1: 14 ms · 8.8.8.8: 17 ms
 ✔ Internet        1.1.1.1:443 18 ms · ping 17 ms
 ✔ HTTPS           example.com · 200 · TLS 61 ms · cert 212 days
```

- Status symbols: `✔ ⚠ ✖ –` (skipped). If the terminal is not Unicode-capable (`process.platform === "win32"` without `WT_SESSION`/`TERM_PROGRAM`, or `TERM=linux`/`dumb`), use `[OK] [!!] [XX] [--]`.
- Colors: green/yellow/red/dim. Disabled by `--no-color`, `NO_COLOR`, or non-TTY stdout.
- While running (TTY only, not `--json`): simple spinner line on stderr listing the check in progress. Implement manually (no deps). Must be fully cleared before printing the report.
- Footer line: the exit code meaning is not shown; show a one-line hint `Run with --json for machine-readable output` only on TTY.

### 10.2 JSON (`report/json.ts`)
- Print `JSON.stringify(report, null, 2)` to stdout, nothing else (spinner and pause disabled).
- `schemaVersion: 1`. Document the schema in the README.

---

## 11. Orchestration (`src/run.ts`)

1. Validate target.
2. Detect interface, gateway, DNS servers (in parallel).
3. Run `local` first (cheap, sync-ish). Then run `gateway`, `dns`, `internet`, `https` in parallel.
4. Build `Report`, run verdict engine, compute exit code:
   - any check `fail` or primary finding severity `fail` → `2`
   - else any `warn` → `1`
   - else `0`
5. Every check call is wrapped in `safeRun(id, fn)` that catches exceptions and returns `{ status: "fail", reason: "exception", ... }` (log message only under `DEBUG=netcheck`).

`DEBUG=netcheck` env prints internal diagnostics (raw command output, timings) to stderr. Document it in CONTRIBUTING.

---

## 12. Packaging & tooling

`package.json` essentials:
```json
{
  "name": "netcheck",
  "version": "0.0.1",
  "description": "One-command network diagnostics with a plain-language verdict.",
  "type": "module",
  "bin": { "netcheck": "dist/cli.js" },
  "files": ["dist", "README.md", "LICENSE"],
  "engines": { "node": ">=20" },
  "scripts": {
    "build": "tsup",
    "dev": "tsx src/cli.ts",
    "test": "vitest run",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "format": "prettier --write .",
    "prepublishOnly": "npm run typecheck && npm test && npm run build"
  },
  "license": "MIT",
  "keywords": ["network", "diagnostics", "dns", "ping", "cli", "troubleshooting"]
}
```
(If `tsx` is not allowed, use `node --import` with built output or `tsup --watch`; do not add extra deps without logging in `DECISIONS.md`.)

- `tsup.config.ts`: entry `src/cli.ts`, format `esm`, target `node20`, `banner: { js: "#!/usr/bin/env node" }`, clean, no sourcemap in publish, inject version from `package.json`.
- Ensure `npm pack` produces a tarball where `npx ./netcheck-0.0.1.tgz` works on a clean machine.
- `.gitignore`: `node_modules`, `dist`, `*.tgz`, `.DS_Store`.
- `LICENSE`: MIT, copyright holder placeholder `<YOUR NAME>`.

### CI (`.github/workflows/ci.yml`)
- Triggers: push + pull_request.
- Matrix: `os: [ubuntu-latest, windows-latest, macos-latest]` x `node: [20, 22]`.
- Steps: checkout → setup-node (with npm cache) → `npm ci` → `npm run typecheck` → `npm run lint` → `npm test` → `npm run build` → smoke test: `node dist/cli.js --version` and `node dist/cli.js --json` (must output valid JSON; exit code may be 0/1/2, CI must not fail on 1/2 for the smoke run, only on crash/invalid JSON).
- Pin third-party actions to a major version.

---

## 13. Tests (vitest)

Required coverage (unit, no network):
1. **parse-ping:** fixtures for Windows EN, Windows PL (`czas=`, `czas<1ms`, "Upłynął limit czasu żądania"), Linux, macOS, all-lost, partial loss. Asserts sent/received/loss/min/avg/max/jitter.
2. **parse-gateway:** Windows `route print` (multiple default routes → lowest metric, `On-link` ignored), Linux `/proc/net/route` (hex little-endian decode, flag check), macOS `route -n get default`.
3. **dns check:** fake `Env.resolve4` combinations → correct status and data.
4. **verdict rules:** each rule positive + negative; priority ordering; `all-ok` fallback.
5. **i18n:** EN and PL key sets identical; every `messageKey`/`actionKey` used by rules exists.
6. **report:** terminal output snapshot with `--no-color` for OK, warn and fail scenarios; JSON output matches schema (check required fields).
7. **cli:** invalid host rejected (e.g. `"; rm -rf /"`, `"a b"`, `-n`), exit code 64; `--version`; `--help`; `--lang pl` picks Polish.
8. **host validation:** unit tests for the validator (valid: `example.com`, `1.1.1.1`, `sub-domain.example.co.uk`; invalid: leading `-`, spaces, shell metacharacters, > 253 chars).

---

## 14. README (skeleton to produce)

1. One-line pitch + screenshot/terminal GIF placeholder (`docs/demo.gif` TODO).
2. **Quick start:** `npx netcheck`.
3. What it checks (the layers, one sentence each).
4. Example output (OK and a failure case).
5. Options and exit codes.
6. JSON output example.
7. How it works (short diagram of the layers: Interface → Gateway → DNS → Internet → HTTPS).
8. Privacy statement (no telemetry).
9. Platform notes (Windows/macOS/Linux; no admin needed; ICMP may be blocked and what that means).
10. Roadmap (traceroute, `--watch`, `--share`, binaries, AV mode).
11. Contributing link, license.

`CONTRIBUTING.md`: how to run tests, how to add a **rule** (copy a rule file, add i18n keys, add test), `DEBUG=netcheck`, commit convention (Conventional Commits).

---

## 15. Task breakdown for the agent (commit after each task)

Work in this order. Each task ends with `typecheck`, `lint`, `test` passing.

| # | Task | Definition of done |
|---|---|---|
| 1 | Scaffold repo (package.json, tsconfig strict, tsup, vitest, eslint, prettier, .gitignore, LICENSE, empty README/CONTRIBUTING/DECISIONS) | `npm run build` creates `dist/cli.js` with shebang; `node dist/cli.js --version` prints `0.0.1` |
| 2 | `types.ts`, `meta.ts`, `env.ts` (real adapters), host validator | Validator tests pass; types compile |
| 3 | `parse-ping.ts` + fixtures + tests | All ping fixtures pass |
| 4 | `parse-gateway.ts` + `detect/*` + fixtures + tests | All route fixtures pass |
| 5 | `ping.ts`, `tcp.ts`, `local.ts`, `gateway.ts` checks | Unit-tested with fake `Env` |
| 6 | `dns.ts` check | Tests for ok/warn/fail combos |
| 7 | `internet.ts`, `https.ts` checks | Tests with fake `Env` (timings, TLS error mapping) |
| 8 | i18n (EN + PL) and key-parity test | Parity test passes |
| 9 | Verdict engine + all rules + tests | Every rule has positive/negative tests |
| 10 | Orchestrator `run.ts` with `safeRun`, global timeout, exit codes | Integration test with fake `Env` for 4 scenarios: all OK, DNS broken, gateway down, no network |
| 11 | Terminal + JSON reporters, ANSI helper, spinner, unicode fallback, `pause.ts` | Snapshot tests pass |
| 12 | `cli.ts` wiring (`parseArgs`, flags, exit codes, `--help`) | CLI tests pass |
| 13 | CI workflow | Green on all matrix entries |
| 14 | README + CONTRIBUTING + final polish; `npm pack` smoke test | `npx ./netcheck-0.0.1.tgz` works from a clean temp dir |

---

## 16. Acceptance criteria for v0.0.1

- [ ] `npx netcheck` runs with no arguments on Windows 10/11, macOS and Ubuntu, without admin rights and without any prompt.
- [ ] Finishes in ≤ 15 s even with no network.
- [ ] With no network: prints a clear verdict (`no-network` or `gateway-unreachable`), exit code 2, no stack traces.
- [ ] With working network: prints `all-ok`, exit code 0.
- [ ] Simulated DNS failure (e.g. point the system DNS to an unused IP) yields `dns-system-only-broken` or `dns-failing`.
- [ ] Polish Windows output of `ping` is parsed correctly (fixture-tested).
- [ ] `--json` output is valid JSON only (no stray text); `--no-color` and `NO_COLOR` remove all ANSI codes.
- [ ] Malicious host input never reaches a shell; invalid input exits with code 64.
- [ ] Zero runtime dependencies (`npm ls --omit=dev` shows an empty tree).
- [ ] All tests, lint and typecheck pass in CI on 3 OS x 2 Node versions.

### Manual test checklist (to run by the maintainer)
1. Normal network → `all-ok`.
2. Disable Wi-Fi / unplug cable → `no-network` / `gateway-unreachable`.
3. Set DNS to an unreachable IP (e.g. `10.255.255.1`) → DNS rule fires.
4. Run `netcheck expired.badssl.com` → `https-tls-error`.
5. Run `netcheck 1.1.1.1` → works with an IP target.
6. Run on a Polish-locale Windows machine → ping parsed, messages in Polish.
7. Run through a corporate/blocked-ICMP network if available → `icmp-blocked` shown, no false "down".

---

## 17. Rules for the agent (AGENTS.md-style)

- Do not add runtime dependencies. Do not add dev dependencies beyond §2 without logging the reason in `DECISIONS.md`.
- Keep functions small and pure where possible; side effects only in `env.ts` and `cli.ts`.
- Do not parse localized text from system commands.
- Never call a shell; always `execFile` with a validated argument array.
- Do not implement anything listed under "OUT of scope".
- Conventional Commits (`feat:`, `fix:`, `test:`, `chore:`, `docs:`).
- If a requirement here is impossible on a platform, implement the closest safe behavior, mark the check `skipped` with a `reason`, and document it in `DECISIONS.md`.