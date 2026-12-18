# netcheck

Find out which part of your IPv4 connection is slow or failing and what to try next.

<!-- TODO: docs/demo.gif -->

## Quick start

With Node.js 20 or newer, once published, run `npx netcheck`. To try the local package before publication, run `npm ci`, `npm run build`, `npm pack` and `npx --yes ./netcheck-0.0.1.tgz`.

## How it works

Interface → Gateway → DNS → Internet → HTTPS

1. The local check finds an external-facing IPv4 address and flags self-assigned addresses.
2. The gateway check measures router latency and packet loss.
3. DNS compares configured servers and OS lookup with Cloudflare and Google.
4. Internet probes test TCP port 443 on 1.1.1.1 and 8.8.8.8 and ping 1.1.1.1.
5. HTTPS sends HEAD, validates the certificate and measures connection and response times without following redirects.

After local detection the remaining checks run concurrently. A failed target can indicate a site-specific problem. An unresolvable name alone does not establish a DNS outage.

## Example verdicts

```text
VERDICT  Everything looks fine.

✔ Local network   Ethernet • 192.168.1.5
✔ Gateway         192.168.1.1 • 2 ms • 0% loss
```

```text
VERDICT  Internet works, but DNS cannot resolve the name.
  → Try 1.1.1.1 or 8.8.8.8 for DNS or restart the router.
```

## Options

`netcheck [host] [options]` accepts a hostname or IPv4 address. The default is example.com. An IP target still uses example.com for DNS.

| Flag                   | Effect                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| --json                 | Print schema 1 JSON only                                                                  |
| --lang en or --lang pl | Override automatic language selection                                                     |
| --no-color             | Disable colors, as does NO_COLOR or redirected output                                     |
| --timeout N            | Integer seconds per check, 1–30, default 4. The overall diagnostic deadline is 15 seconds |
| -h, --help             | Show help                                                                                 |
| -v, --version          | Print version                                                                             |

Exit codes are 0 for success, 1 for warnings, 2 for failures and 64 for invalid arguments.

## JSON

Run `netcheck example.com --json`. A shortened example follows.

```json
{
  "schemaVersion": 1,
  "tool": { "name": "netcheck", "version": "0.0.1" },
  "startedAt": "2026-12-18T12:00:00.000Z",
  "target": "example.com",
  "platform": "win32",
  "detected": {
    "interface": "Ethernet",
    "localIp": "192.168.1.5",
    "gateway": "192.168.1.1",
    "dnsServers": ["192.168.1.1"]
  },
  "checks": [{ "id": "local", "status": "ok", "durationMs": 0 }],
  "verdict": {
    "primary": { "ruleId": "all-ok", "severity": "ok", "messageKey": "all-ok" },
    "others": []
  },
  "exitCode": 0
}
```

The timestamp is ISO UTC. Detection fields except dnsServers may be absent. Full reports have five checks, each with id, status (ok, warn, fail or skipped), durationMs and optional data and reason. Data contains local addressing, gateway ping statistics, DNS probes, internet TCP and ping results, or HTTPS timings and errors. Findings have stable message keys, optional actionKey and params, with up to three secondary findings. See [types](src/types.ts).

## Privacy and platforms

No telemetry. Only the diagnostic probes leave your machine. The hostname goes to system and public DNS resolvers and the HTTPS target receives a request. Reports can include private network addresses.

Windows, Linux and macOS require no administrator rights. Some networks filter ICMP. Successful TCP fallback shows connectivity even when ping fails. A router filtering both ICMP and TCP 443 can appear offline. Windows consoles without a recognized terminal environment may pause for Enter. JSON never pauses.

## Roadmap

Traceroute, `--watch`, `--share`, standalone binaries and AV device mode.

[Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)
