# Implementation decisions

- Use tsup watch instead of adding tsx. Pin tsup's esbuild to a patched release. The repository URL points to Hiheys/whynet. The build injects the npm version.
- Follow the shared fail status for exceptions. Define the missing HTTPS result type with optional fields for partial probes. Keep ICMP filtering metadata in check data.
- Prefer the route owner over virtual adapter exclusions. Reject command options and malformed DNS labels. IPv6 targets are outside this release.
- Ignore multi-time Windows summary lines. Warn on any partial gateway loss, including two out of three. Reserve 15% of the ping budget for parallel TCP fallback.
- TTFB is cumulative from request start. Other HTTPS timings are phase durations. Stop the CLI after stdout flush because system lookup can outlive its timeout.
- Missing gateway is a failure. APIPA is a warning as specified by the local check. Generic fallback findings cover otherwise unexplained errors and warnings such as slow HTTPS.
- Require interactive streams in addition to the Windows environment heuristic to avoid blocking pipelines. Time in the header is UTC.

- For short deadlines, reduce the number of ping requests to fit the budget. Skip the Windows pause when launched through npm or npx.

## 0.1.2

- Env.execStream uses execFile with its built-in process timeout and forwards complete lines plus any final fragment. The callback also returns partial stdout after a timeout.
- Use a 15 s deadline for the initial checks. Tracing shares 12 s across sequential destinations and ends before 25 s total. Reuse an IPv4 from DNS and add a separate traceroute check per destination. A partial trace ending at a responding hop is inconclusive. Require a second elevated reply to confirm a jump.
- A silent first hop with no later replies triggers the gateway rule. Later trailing losses point to the last responder. Private addresses suggest NAT but do not prove it. HTTP portal detection uses node:http and reads only a small response sample.
- Watch uses --interval as its documented syntax and accepts a numeric argument immediately after --watch. Only system DNS determines DNS availability. Cloudflare adds context. Count layer outages separately, but subtract overlapping downtime once. Measure from confirmed transitions.
- Share defaults to English unless --lang is supplied. Mask RFC1918 and shared CGNAT addresses throughout the output. Use actual Hiheys project links and the full public CI matrix.
- Smoke tests send SIGINT on Unix. On Windows the smoke test emits the equivalent Node event from a test-only preload because child.kill terminates the process without running cleanup. The CLI itself handles console Ctrl+C on all platforms.
