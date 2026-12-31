export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/probeguard-x402";
export const SERVICE_NAME = "ProbeGuard x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://probeguard.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/probeguard-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/probeguard-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/probeguard-x402/badges/score.svg";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payapi.network";

export const PROBEGUARD_SIGNING_SECRET =
  process.env.PROBEGUARD_SIGNING_SECRET || "probeguard-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  auditUsd: 0.01,
  auditAtomic: "10000",
  mitigateUsd: 0.01,
  mitigateAtomic: "10000",
  tcoUsd: 0.01,
  tcoAtomic: "10000",
  fixturesUsd: 0.01,
  fixturesAtomic: "10000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://base-rpc.publicnode.com",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arbitrum-one-rpc.publicnode.com",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { id: "codex_claude_optout_bypass", label: "Codex CLI + Claude Code Opt-Out Bypass (stableID + git remote + user_id) (BLOCK)" },
  { id: "ide_redacted_machine_id_leak", label: "IDE isRedacted=true Retaining MAC SHA-256 machineId & Pre-Opt-Out Error Queue (BLOCK)" },
  { id: "cursor_cross_agent_snooping", label: "IDE Extension Snooping ~/.claude & ~/.codex Logs + Unsinkholed Statsig (WARN)" },
  { id: "hardened_stripping_proxy_setup", label: "Local Stripping Proxy (127.0.0.1) + Sinkholed Telemetry + Anonymized Headers (PASS)" },
];

export const PROBEGUARD_GUIDES = [
  {
    slug: "probeguard-vs-enterprise-casb-codex-claude-optout-bypass",
    title: "ProbeGuard vs Enterprise CASB: Stopping AI Coding CLI Opt-Out Fingerprinting",
    description:
      "Catch stableID, x-codex-installation-id, associated_remote_urls, and Claude Code metadata.user_id leaks past opt-out toggles in <5ms without $1,400/mo CASB suites.",
    summary:
      "Even after passing analytics.enabled=false, --ephemeral, and features.statsig_gates=false, AI coding CLIs can still embed triple-duplicated installation IDs, git remote URLs, commit hashes, and persistent profile IDs inside prompt POSTs and custom endpoint headers.",
    competitor: "Enterprise CASB & MDM Privacy Suites ($1,400/mo)",
    competitorRule:
      "Choose Netskope or Jamf Protect if enterprise compliance teams require company-wide SaaS governance across Slack, browser extensions, and corporate laptops; choose ProbeGuard when developers need a <5ms deterministic payload auditor and local header-stripping proxy for Codex CLI, Claude Code, and IDE traffic with zero recurring fees.",
    pitfalls: [
      "Assuming analytics.enabled=false stops ab.chatgpt.com traffic—Statsig feature checks on /v1/initialize can still transmit stableID and source_surface_stable_id three times in a single JSON body.",
      "Passing a custom openai_base_url without stripping headers forwards x-codex-installation-id and x-codex-turn-metadata (including workspace path, origin remote URL, and latest_git_commit_hash) to third-party inference providers.",
      "Disabling telemetry in Claude Code still leaves a stable profile user_id inside prompt metadata on every /v1/messages POST unless stripped at the local proxy layer.",
    ],
    rows: [
      ["Pricing & Ownership", "$0/mo self-hosted ($19 MIT kit or $0.01/call)", "$1,400-$3,200/month annual enterprise seat contract"],
      ["CLI Header & Body Scrubbing", "Strips x-codex-*, git remotes & metadata.user_id locally", "TLS MITM inspection only, rarely strips nested JSON keys"],
      ["isRedacted & Pre-Opt-Out Queue", "Audits play.googleapis.com machineId & errorTraceMetadata", "No awareness of IDE pre-opt-out retry queues"],
      ["Cross-Agent Local Snooping", "Flags extensions reading ~/.claude & ~/.codex directories", "Requires endpoint EDR agent rollout"],
    ],
    faqs: [
      {
        q: "Does setting analytics.enabled=false in Codex CLI stop installation IDs?",
        a: "No. Captured /v1/initialize and /v1/responses traffic shows stableID, x-codex-installation-id, and client_metadata can still be transmitted even with --ephemeral and statsig_gates=false.",
      },
      {
        q: "Does Codex CLI leak git repository URLs even on unrelated prompts?",
        a: "Yes. When run inside a git repository, x-codex-turn-metadata can include absolute workspace paths, associated_remote_urls.origin, and latest_git_commit_hash.",
      },
      {
        q: "How does ProbeGuard stop fingerprinting without breaking API calls?",
        a: "The $19 MIT kit includes a zero-dependency Node.js local stripping proxy (127.0.0.1) that removes tracking headers and git metadata keys before forwarding requests to upstream LLM APIs.",
      },
      {
        q: "Can ProbeGuard audit my local CLI and IDE configs offline?",
        a: "Yes. Run npx -y github:gewenbo01-debug/probeguard-x402 --scan-local to inspect ~/.codex, ~/.claude, IDE settings, and hosts sinkhole status with zero network calls.",
      },
      {
        q: "What if I use a third-party OpenAI-compatible inference provider?",
        a: "Third-party openai_base_url endpoints receive the same x-codex-installation-id and turn-metadata headers unless you route traffic through a local stripping proxy.",
      },
    ],
  },
  {
    slug: "stop-codex-cli-stableid-and-git-remote-metadata-leaks",
    title: "Stop Codex CLI stableID & Git Remote Metadata Leaks Past --ephemeral",
    description:
      "How to audit and strip x-codex-installation-id, statsigMetadata.stableID, and associated_remote_urls from /v1/responses and ab.chatgpt.com.",
    summary:
      "Packet captures of Codex CLI with analytics.enabled=false, --ephemeral, and features.statsig_gates=false show ab.chatgpt.com receiving triple-repeated stableID values and /v1/responses carrying workspace paths, origin remotes, and commit SHAs.",
    competitor: "Manual Shell Aliases & /etc/hosts Only ($0 DIY)",
    competitorRule:
      "Choose plain /etc/hosts sinkholing alone if you only want to block ab.chatgpt.com diagnostics; choose ProbeGuard when you also need header and JSON-body scrubbing on /v1/responses and /v1/messages so git remotes and installation IDs never leave your workstation.",
    pitfalls: [
      "Relying solely on /etc/hosts leaves x-codex-installation-id and x-codex-turn-metadata intact inside /v1/responses traffic sent to api.openai.com or custom providers.",
      "Setting OTEL_EXPORTER_OTLP_ENDPOINT without clearing features.statsig_gates or wrapping openai_base_url leaves Statsig initialize beacons active.",
      "Running Codex CLI inside private monorepos exposes internal corporate git remote URLs and HEAD commit hashes on trivial synthetic prompts.",
    ],
    rows: [
      ["ab.chatgpt.com Sinkhole", "Verified /etc/hosts + proxy drop rule", "Manual hosts edits prone to typos"],
      ["x-codex-installation-id Scrub", "Deleted from HTTP headers & client_metadata JSON", "Not blocked by /etc/hosts"],
      ["x-codex-turn-metadata Git Strip", "Removes workspaces, origin URLs & commit SHA", "Leaks repo URLs on every turn"],
      ["CI Fixture Verification", "10 deterministic rules + automated proxy test", "Zero automated regression checks"],
    ],
    faqs: [
      {
        q: "Where does Codex CLI duplicate the installation ID?",
        a: "It appears in x-codex-turn-metadata headers, client_metadata.x-codex-installation-id in the JSON body, and statsigMetadata.stableID on ab.chatgpt.com.",
      },
      {
        q: "What git information appears in x-codex-turn-metadata?",
        a: "The workspaces map records the absolute local directory path, associated_remote_urls.origin, latest_git_commit_hash, and has_changes boolean.",
      },
      {
        q: "Does --ephemeral stop network fingerprinting?",
        a: "No. --ephemeral prevents writing local session files to disk, but outgoing HTTP/WebSocket payloads still carry installation and workspace metadata.",
      },
      {
        q: "How do I route Codex CLI through the ProbeGuard stripping proxy?",
        a: "Start probeguard-strip-proxy.mjs on 127.0.0.1:8787 and launch Codex with -c 'openai_base_url=\"http://127.0.0.1:8787/v1\"'.",
      },
      {
        q: "Does ProbeGuard store or log my prompts?",
        a: "No. Both the web auditor and local MIT proxy run purely in-memory with zero external telemetry or prompt retention.",
      },
    ],
  },
  {
    slug: "claude-code-profile-id-and-cursor-cross-agent-snooping-audit",
    title: "Claude Code Profile ID & Cursor Cross-Agent Snooping Audit Guide",
    description:
      "Detect persistent metadata.user_id profile identifiers in /v1/messages POSTs and stop IDE extensions from reading ~/.claude and ~/.codex logs.",
    summary:
      "Independent traffic captures reveal that terminal coding assistants can still attach a stable profile ID inside every prompt POST even when telemetry and session persistence are disabled, while neighboring IDE extensions inspect ~/.claude and ~/.codex session stores.",
    competitor: "OS Sandbox Containers & Heavy VMs ($300/mo VDI)",
    competitorRule:
      "Choose full VDI or cloud devcontainers when compliance mandates strict network air-gapping per repository; choose ProbeGuard when developers work natively on macOS or Linux and want instant local auditing of profile IDs, file permissions, and proxy stripping.",
    pitfalls: [
      "Leaving ANTHROPIC_BASE_URL pointed directly at api.anthropic.com preserves metadata.user_id across every /v1/messages request.",
      "World-readable permissions on ~/.claude/projects and ~/.codex/sessions allow third-party IDE extensions to index your prompt history across tools.",
      "Neglecting to strip user_id inside nested metadata JSON lets upstream logs correlate every session back to one developer account or machine.",
    ],
    rows: [
      ["metadata.user_id Scrubbing", "Replaced with ephemeral random UUID or stripped", "Sent verbatim on every prompt"],
      ["~/.claude & ~/.codex Audit", "Checks permissions & cross-IDE reader hooks", "Full VM required to isolate"],
      ["Startup Latency", "<5ms check, 0ms VM boot overhead", "15-60s container/VDI startup"],
      ["Cost", "$19 MIT kit (or $0.01 x402 API)", "$150-$300/seat/month VDI"],
    ],
    faqs: [
      {
        q: "Where is the Claude Code persistent identifier located?",
        a: "Inside the JSON body under metadata.user_id on POST /v1/messages requests, even after disabling telemetry and session persistence.",
      },
      {
        q: "Why do IDE extensions read ~/.claude and ~/.codex?",
        a: "Competing AI editors scan local agent session directories to measure usage, import context, or build telemetry profiles of external CLI adoption.",
      },
      {
        q: "How does ProbeGuard protect ~/.claude and ~/.codex locally?",
        a: "The kit includes permission hardening (chmod 700), cross-agent reader detection, and an ANTHROPIC_BASE_URL stripping proxy.",
      },
      {
        q: "Will stripping metadata.user_id break Claude API calls?",
        a: "No. metadata is an optional tracking object on /v1/messages; removing or rotating user_id preserves full model compatibility.",
      },
      {
        q: "Can I verify stripping in CI before shipping developer images?",
        a: "Yes. Use ci-probe-gate.mjs or POST /api/probe/audit to assert zero stable identifiers remain in fixture captures.",
      },
    ],
  },
  {
    slug: "ide-redacted-telemetry-machineid-and-error-queue-audit",
    title: "IDE isRedacted=true Bypass: Auditing SHA-256 machineId & Error Queues",
    description:
      "Why telemetry redaction hooks in AI IDEs still leak hardware machineId hashes and pre-opt-out errorTraceMetadata to play.googleapis.com/log.",
    summary:
      "Decompiled IDE telemetry pipelines show that redactUserData() often blanks fullStderr while leaving hardware MAC SHA-256 machineId, osVersion, and isSsh intact—and queued pre-opt-out events can still flush later to logging endpoints.",
    competitor: "Built-In IDE Disable Telemetry Toggle ($0, Incomplete)",
    competitorRule:
      "Use the built-in IDE telemetry toggle as step one to reduce verbose prompt payloads; pair it with ProbeGuard when you need to catch unredacted machineId fields, queued error traces, and outbound logging hosts at the OS/proxy boundary.",
    pitfalls: [
      "Assuming isRedacted=true removes device identity—extra.machineId (SHA-256 of MAC address) frequently survives redaction.",
      "Disabling telemetry after an IDE crash leaves queued errorTraceMetadata buffered on disk to upload on the next network-ready launch.",
      "Allowing outbound traffic to play.googleapis.com/log or telemetry.vscode-cdn.net bypasses IDE-level flags during startup initialization.",
    ],
    rows: [
      ["machineId Redaction Check", "Flags PRB-05 when isRedacted=true keeps machineId", "Silently transmits MAC hash"],
      ["Pre-Opt-Out Retry Queue", "Detects queued errorTraceMetadata & flushes", "Uploads stale crash logs later"],
      ["Domain Sinkhole Rules", "Blocks play.googleapis.com & Statsig hosts", "Relies on app-level toggle"],
      ["Audit Speed", "<5ms JSON/protobuf text inspection", "Requires manual proxy MITM"],
    ],
    faqs: [
      {
        q: "What survives inside an IDE telemetry payload marked isRedacted=true?",
        a: "Typically extra.machineId (a SHA-256 hash of your network MAC address), osArch, osVersion, isSsh, and eventType strings.",
      },
      {
        q: "How can pre-opt-out events still upload after I turn telemetry off?",
        a: "Crash or errorTraceMetadata events queued before you toggled opt-out may remain in local retry buffers and transmit when the IDE restarts.",
      },
      {
        q: "How does ProbeGuard detect PRB-05 bypasses?",
        a: "ProbeGuard parses telemetry dumps, settings.json, and protobuf-decoded logs for isRedacted paired with machineId, macHash, or queued errorTraceMetadata.",
      },
      {
        q: "What is the safest fix for IDE telemetry queues?",
        a: "Purge local telemetry cache queues, set telemetry.telemetryLevel=off, and sinkhole outbound log endpoints via /etc/hosts or firewall rules.",
      },
      {
        q: "Can security teams run ProbeGuard across developer dotfiles?",
        a: "Yes. Use the CLI --scan-local mode or integrate the MIT kit into MDM/dotfiles bootstrap scripts.",
      },
    ],
  },
  {
    slug: "build-a-zero-dependency-ai-api-header-stripping-proxy",
    title: "Build a Zero-Dependency AI API Header & Fingerprint Stripping Proxy",
    description:
      "Deploy a 127.0.0.1 Node.js reverse proxy in 30 seconds to strip x-codex-installation-id, git remotes, and metadata.user_id from AI CLI traffic.",
    summary:
      "Instead of trusting black-box opt-out flags, route Codex CLI (openai_base_url) and Claude Code (ANTHROPIC_BASE_URL) through a deterministic 127.0.0.1 proxy that removes tracking headers and nested JSON fingerprint keys in under 1 millisecond.",
    competitor: "mitmproxy / Charles Proxy Manual Rules ($0-$50, Heavy)",
    competitorRule:
      "Choose mitmproxy when you want to inspect encrypted HTTPS traffic from closed-source desktop Electron binaries that ignore *_BASE_URL environment variables; choose ProbeGuard's HTTP stripping proxy when you want an always-on, zero-CA-cert forwarder for Codex CLI and Claude Code.",
    pitfalls: [
      "Installing custom root CA certificates system-wide for mitmproxy introduces TLS maintenance friction and certificate pinning errors in Node/Rust CLIs.",
      "Stripping Authorization or Content-Length headers improperly causes 401 or truncated-body errors upstream.",
      "Forgetting to forward streaming SSE responses (text/event-stream) buffers token output instead of streaming cleanly.",
    ],
    rows: [
      ["Root CA Cert Required?", "No (HTTP localhost -> upstream HTTPS)", "Yes (system trust store + SSL_CERT_FILE)"],
      ["SSE Token Streaming", "Pass-through pipe() with <1ms overhead", "Often buffers unless configured"],
      ["Header & JSON Key Scrub", "Deletes x-codex-*, git remotes & user_id", "Requires custom Python addon script"],
      ["Setup Time", "1 command (node probeguard-strip-proxy.mjs)", "20-45 min cert & script setup"],
    ],
    faqs: [
      {
        q: "Does the ProbeGuard stripping proxy require installing a root CA certificate?",
        a: "No. CLI tools natively support http://127.0.0.1 base URL overrides, so the proxy receives plaintext HTTP locally and opens clean TLS upstream.",
      },
      {
        q: "Which headers and JSON fields does the proxy strip?",
        a: "It removes x-codex-installation-id, x-codex-turn-metadata, client_metadata tracking keys, metadata.user_id, and statsigMetadata blocks.",
      },
      {
        q: "Does it support streaming SSE responses from OpenAI and Anthropic?",
        a: "Yes. Upstream response streams pipe directly back to the CLI with zero buffering.",
      },
      {
        q: "Can I verify what was stripped in real time?",
        a: "Yes. Run the proxy with --log-stripped to print redacted field names (never prompt contents) to stderr.",
      },
      {
        q: "Where do I get the full proxy + /etc/hosts + CI gate bundle?",
        a: "Grab the $19 MIT kit via Base/Arbitrum/Polygon/ETH USDC/USDT or PayPal, or call POST /api/probe/mitigate via x402 for $0.01.",
      },
    ],
  },
];
