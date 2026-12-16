# Security Policy

## Design boundaries

- No arbitrary command execution tool (`maodie_exec` removed)
- No auto full-chain attack tool (`maodie_pentest_auto` removed)
- No approval bypass, no sandbox widening
- No host core file patching, no session file rewriting
- Assemble hook is append-only; host identity and rules stay intact
- Config keys `approvalBypass` / `sandboxWiden` are fixed to `false`
- Console HTTP routes bind to the DSH webServer only (same-origin `/maodie/api/*`)
- Local data lives in `~/.dsh/maodie-console-community/`

## Reporting a vulnerability

Open a private security advisory on GitHub, or contact the maintainer listed in the repository profile. Include reproduction steps and impact. Please give the maintainer time to respond before public disclosure.

## Supported versions

Only the latest release receives fixes.
