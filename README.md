# whynet

Find out which part of your IPv4 connection is slow or failing and what to try next.

## Quick start

With Node.js 20 or newer, run:

```sh
npx whynet
```

To check a specific site, run `npx whynet example.com`. Use a public hostname because whynet sends it to public DNS resolvers. If you need whynet during an outage, install it ahead of time with `npm install -g whynet` and run `whynet` directly.

## What makes whynet useful?

When a page won't load, a failed ping alone tells you very little. **whynet compares the results of several checks and leads with a diagnosis and a suggested next step.** The measurements follow so you can see why it reached that conclusion.

| What whynet observes                                                                | What that helps you decide                                                                                      |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Your configured DNS server fails to resolve a name, but a public resolver succeeds. | Check your DNS settings. The report also shows whether the operating system can resolve the name independently. |
| Ping gets no replies, but TCP port 443 responds.                                    | The network may filter ICMP. You still have evidence that the destination is reachable over TCP.                |
| DNS and internet checks pass, but the site's TLS certificate fails validation.      | Check your clock and the certificate error before troubleshooting Wi-Fi.                                        |

For slow sites, the JSON report separates DNS lookup, TCP connection and TLS handshake times. It also shows elapsed time to the first response byte. These timings help locate delays without downloading a large test file. They don't measure download or upload speed.

The CLI has zero runtime dependencies. It understands English and Polish Windows ping output, and you can choose the report language independently with `--lang en` or `--lang pl`.

<!-- TODO: docs/demo.gif -->

## Updating whynet

On a fresh system with internet access, `npx whynet` fetches the release tagged `latest` on npm. If the current project or a parent directory already has whynet installed, `npx whynet` can run that copy instead.

Run `npx whynet -v` to see which version you get and `npm view whynet dist-tags.latest` to check the latest release.

- **One-time run** — Use `npx whynet@latest` to run the latest release without changing your project. Check it with `npx whynet@latest -v`.
- **Global installation** — Run `npm install -g whynet@latest`, then `whynet -v`.
- **Project installation** — In the directory whose `package.json` lists whynet, run `npm install whynet@latest`, then `npx whynet -v`. Use `npm install -D whynet@latest` for a dev dependency.

If your project specifies `^0.0.1`, `npm update` alone won't install `0.1.2` because it falls outside that range. Use the project installation command above to update the range.

## Catching intermittent problems

```sh
npx whynet --watch --interval 5 --log events.jsonl
```

Every five seconds this checks the gateway, DNS for example.com (system and Cloudflare) and TCP to 1.1.1.1:443. Watch uses these fixed targets even if you supply a host. Each probe gets half the interval, capped at two seconds. A slow check skips the next scheduled tick. Watch omits HTTPS, portal detection and tracing.

Two consecutive failures mark a layer down. One successful check brings it back up. System DNS determines DNS availability. Cloudflare helps explain failures. The terminal shows a live status line. Redirected output contains only changes and the final summary. Press Ctrl+C to finish with exit code 0.

```text
2026-12-27T14:02:11.000Z DNS stopped answering. Cloudflare DNS still works.
2026-12-27T14:02:19.000Z DNS recovered after 8 s.
Watched 600 s · checks 120 · skipped 0 · outages 1 · longest 8 s (DNS) · availability 98.7%
```

The optional log appends one JSON object per line. A transition records time in UTC, layer, direction and milliseconds in the previous state. Recovery includes outage duration. The summary counts outages per layer and measures availability as the percentage of time all layers were up. Overlapping downtime counts once.

```jsonl
{"type":"transition","ts":"2026-12-27T14:02:11.000Z","layer":"dns","from":"up","to":"down","afterMs":11000}
{"type":"transition","ts":"2026-12-27T14:02:19.000Z","layer":"dns","from":"down","to":"up","afterMs":8000,"outageMs":8000}
{"type":"summary","ts":"2026-12-27T14:12:00.000Z","watchedMs":600000,"ticks":120,"skippedTicks":0,"outages":1,"longestMs":8000,"longestLayer":"dns","availabilityPct":98.7,"down":[]}
```

## Sharing a diagnosis

Run `npx whynet --share --redact` for Markdown you can review and paste into a ticket. The report defaults to English. Add `--lang pl` for Polish. Without `--redact` it includes interface names and complete IPs. Redaction removes interface names and masks the last octet of private and CGNAT addresses, including in route tables. Review public addresses and hostnames before sharing.

## How it works

Interface → Gateway → DNS → Internet → HTTPS

1. The local check finds an external-facing IPv4 address and flags self-assigned addresses.
2. The gateway check measures router latency and packet loss.
3. DNS compares configured servers and OS lookup with Cloudflare and Google.
4. Internet probes test TCP port 443 on 1.1.1.1 and 8.8.8.8 and ping 1.1.1.1.
5. HTTPS sends HEAD, validates the certificate and measures connection and response times without following redirects.

6. A connectivity check looks for redirects or an unexpected page that may indicate a Wi-Fi sign-in portal.
7. Traceroute runs after gateway, internet or HTTPS warnings or failures, or DNS failure. Use `--trace` to always show hops or `--no-trace` to disable it. The CLI traces 1.1.1.1 and then a distinct IPv4 address for an explicitly supplied target if available. Both share 12 seconds and a 12-hop limit per route.

A silent intermediate hop alone is harmless. A sustained rise of at least 80 ms across responding hops triggers a warning. A silent tail can indicate filtering or a broken route. Two private hops suggest possible double NAT or CGNAT and do not change the exit code. Missing trace tools or inconclusive partial results may skip the route check.

After local detection the base checks run concurrently. A failed target can indicate a site-specific problem. An unresolvable name alone does not establish a DNS outage.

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

`whynet [host] [options]` accepts a hostname or IPv4 address. The default is example.com. An IP target still uses example.com for DNS.

| Flag                   | Effect                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------- |
| --json                 | Print schema 1 JSON only                                                              |
| --watch                | Monitor until Ctrl+C. Incompatible with --trace, --share and --json                   |
| --interval N           | Watch interval in seconds (2–3600, default 10)                                        |
| --log FILE             | Append watch events and a summary to a local JSON Lines file                          |
| --trace                | Force traceroute and show all hops                                                    |
| --no-trace             | Disable traceroute                                                                    |
| --share                | Markdown report for a ticket. Incompatible with --json                                |
| --redact               | With --share, hide interface names and mask private and CGNAT addresses               |
| --lang en or --lang pl | Override automatic language selection                                                 |
| --no-color             | Disable colors, as does NO_COLOR or redirected output                                 |
| --timeout N            | Integer seconds per check, 1–30, default 4. 15 seconds overall, up to 25 with tracing |
| -h, --help             | Show help                                                                             |
| -v, --version          | Print version                                                                         |

Exit codes are 0 for success, 1 for warnings, 2 for failures and 64 for invalid arguments.

## JSON

Run `npx whynet example.com --json`. A shortened example follows.

```json
{
  "schemaVersion": 1,
  "tool": { "name": "whynet", "version": "0.1.2" },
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

The timestamp is ISO UTC. Detection fields except dnsServers may be absent. Reports include the five base checks, captive and traceroute results (one per traced destination, or a skipped entry), each with id, status (ok, warn, fail or skipped), durationMs and optional data and reason. Data contains local addressing, gateway ping statistics, DNS probes, internet TCP and ping results, or HTTPS timings and errors. Findings have stable message keys, optional actionKey and params, with up to three secondary findings.

## Privacy and platforms

No telemetry. Watch logs and share reports stay local. The portal check sends one plain HTTP GET to http://detectportal.firefox.com/success.txt and does not follow redirects. This is the only additional third-party web request beyond the probes described above. Raw JSON may include the portal redirect URL. The hostname goes to system and public DNS resolvers and the HTTPS target receives a request. Reports can include private network addresses.

Windows, Linux and macOS require no administrator rights. Some networks filter ICMP. Successful TCP fallback shows connectivity even when ping fails. A router filtering both ICMP and TCP 443 can appear offline. Windows consoles without a recognized terminal environment may pause for Enter. JSON never pauses.

## Roadmap

Standalone binaries and AV device mode.

## Contributing

See the [contributing guide](CONTRIBUTING.md) for local builds, tests and instructions for adding a diagnostic rule.

[MIT license](LICENSE)
