# Changelog

## [0.1.2] - Unreleased

### Added

- Automatic and forced traceroute with partial results, route break and latency diagnoses, and informational double NAT or CGNAT hints.
- Wi-Fi sign-in portal detection using one HTTP connectivity check.
- Local Markdown reports with optional address masking and interface removal.
- Continuous monitoring with configurable intervals, local JSON Lines events and an availability summary.
- English and Polish messages, project links, private security reporting instructions, issue templates, packed CI artifacts and a tag-driven GitHub release workflow.

### Changed

- DNS now labels each resolver and abbreviates lists of system servers in text reports.
- Schema 1 includes DNS labels, portal and route checks, and informational findings. Tracing extends the overall deadline to 25 seconds.
- Short ping budgets adjust the number of probes. Windows npm launches skip the pause.

### Fixed

- Public DNS success now leads to a specific diagnosis when configured resolvers fail.
- HTTP server errors and TLS failures no longer produce a redundant unreachable-site diagnosis.
- Markdown reports and monitoring omit the JSON footer, spinner and exit prompt.
