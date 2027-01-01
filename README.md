# ProbeGuard x402 · AI Coding CLI & IDE Fingerprint & Opt-Out Bypass Firewall

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-probeguard-x402-faac29d0/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-probeguard-x402-faac29d0)

Zero-dependency, sub-5ms auditor and local stripping proxy generator that catches **telemetry opt-out bypasses** in AI coding CLIs and IDEs (`Codex CLI`, `Claude Code`, `Cursor`, `Antigravity/VS Code`) — including persistent `stableID` / `x-codex-installation-id`, leaked `associated_remote_urls` & `latest_git_commit_hash` inside `x-codex-turn-metadata`, prompt `metadata.user_id` profile IDs, `isRedacted: true` events retaining SHA-256 `machineId` + queued `errorTraceMetadata`, and cross-IDE `~/.claude` / `~/.codex` snooping.

## Live Links

- **Web Auditor & Guides:** https://probeguard.psyverse.fun
- **Remote MCP (Streamable HTTP):** https://probeguard.psyverse.fun/mcp
- **x402 Discovery Catalog:** https://probeguard.psyverse.fun/.well-known/x402.json
- **OpenAPI 3.1 Spec:** https://probeguard.psyverse.fun/openapi.json
- **Sovereign AI Hub (All-124-Kit Bundle):** https://sovereign-ai.psyverse.fun

## Quick CLI Usage

```bash
npx -y github:gewenbo01-debug/probeguard-x402 --audit --scenario codex_claude_optout_bypass
npx -y github:gewenbo01-debug/probeguard-x402 --scan-local
npx -y github:gewenbo01-debug/probeguard-x402 --mitigate --port 8787
npx -y github:gewenbo01-debug/probeguard-x402 --stdio
```

## Paid x402 APIs ($0.01 Base USDC)

- `POST /api/probe/audit` — 10-rule AI coding CLI & IDE opt-out bypass audit (`PRB-01..PRB-10`)
- `POST /api/probe/mitigate` — Emit stripping reverse proxy (`127.0.0.1`), `/etc/hosts` sinkhole, hardened CLI configs & CI gate
- `POST /api/probe/tco` — Year-1 savings vs Enterprise CASB/MDM/Privacy SaaS (`$1,400/mo`)
- `GET /api/probe/fixtures` — Calibrated telemetry capture fixtures

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun).
