# Contributing

Use Node 20 or newer. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Use `npm run dev` for watch builds. Run `node dist/cli.js --json` for a live check.

Copy a file in src/verdict/rules, choose a unique priority, register the rule in engine.ts and add matching English and Polish message and action keys. Add positive and negative cases in tests/verdict.test.ts. Keep unit tests offline with tests/fake.ts. Review changed snapshots before committing.

Set `DEBUG=netcheck` for command output and timings on stderr. In PowerShell use `$env:DEBUG='netcheck'`. Redact network details before sharing logs.

Use Conventional Commits such as `feat: add a DNS rule`.
