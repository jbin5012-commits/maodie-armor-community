# Contributing

Thanks for considering a contribution.

## Scope

This project stays within authorized security assessment and reverse engineering:

- prompt append + assemble-layer append (append-only)
- pentest console / reverse console tools
- truncation continuation and benign-request refusal reminder
- recon / fingerprint / asset-correlation / passive-recon skill packs

Out of scope and declined: arbitrary command execution, auto full-chain attack tools, approval bypass, sandbox widening, host core patching, jailbreak prompts, red-team offensive skill packs.

## Workflow

1. Fork the repo and create a branch: `git checkout -b feat/short-name`
2. Make the change with clear comments only where the code is non-obvious
3. Run `npm run check && npm test`
4. Open a pull request describing what changed and why

## Style

- ES modules, Node >= 22.5
- No runtime dependencies
- Chinese or English comments both fine
