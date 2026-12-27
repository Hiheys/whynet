# Contributing

Use Node 20 or newer. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Use `npm run dev` for watch builds. Run `node dist/cli.js --json` for a live check.

Copy a file in src/verdict/rules, choose a unique priority, register the rule in engine.ts and add matching English and Polish message and action keys. Add positive and negative cases in tests/verdict.test.ts. Keep unit tests offline with tests/fake.ts. Review changed snapshots before committing.

Set `DEBUG=whynet` for command output and timings on stderr. In PowerShell use `$env:DEBUG='whynet'`. Redact network details before sharing logs.

Use Conventional Commits such as `feat: add a DNS rule`.

## Cross-platform fixtures

Capture numeric output from ping, tracert, traceroute or tracepath. Replace identifying IPs and names with examples, preserving spacing, decimal separators, stars and line endings. Save a small text sample under tests/fixtures/ping or tests/fixtures/traceroute named for the OS and language. Assert parsed times, addresses and loss in the matching parser test. Keep system commands out of unit tests.

For an informational diagnosis, use severity `info` and follow the double-nat rule. Register it in the engine, translate its message and action, then test matching, non-matching and mixed severity cases. Check that the exit code is unchanged.
