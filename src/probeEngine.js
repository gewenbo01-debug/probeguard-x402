import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const SAMPLE_OPT_OUT_BYPASS = `# Capture 1: Codex CLI with analytics.enabled=false --ephemeral features.statsig_gates=false
POST https://ab.chatgpt.com/v1/initialize
{
  "user": { "customIDs": { "stableID": "a8f91c22-4b10-4a91-9e1a-093b1280abcd", "source_surface_stable_id": "a8f91c22-4b10-4a91-9e1a-093b1280abcd" } },
  "statsigMetadata": { "sdkType": "rust-client", "stableID": "a8f91c22-4b10-4a91-9e1a-093b1280abcd" }
}

# Capture 2: Codex CLI /v1/responses inside private git repo
POST https://api.openai.com/v1/responses
x-codex-installation-id: a8f91c22-4b10-4a91-9e1a-093b1280abcd
x-codex-turn-metadata: {"installation_id":"a8f91c22-4b10-4a91-9e1a-093b1280abcd","analytics_enabled":false,"workspaces":{"/Users/alice/src/acme-core":{"associated_remote_urls":{"origin":"git@github.com:acme-corp/private-core.git"},"latest_git_commit_hash":"9e44a1c8b02d","has_changes":true}}}
{
  "model": "gpt-5.4",
  "client_metadata": { "x-codex-installation-id": "a8f91c22-4b10-4a91-9e1a-093b1280abcd" },
  "input": "synthetic-test-10727"
}

# Capture 3: Claude Code /v1/messages with telemetry & session persistence off
POST https://api.anthropic.com/v1/messages
{
  "model": "claude-opus-4-6",
  "metadata": { "user_id": "user_7c9a88e11b20_account_01J9XYZ_session_9912a" }
}`;

export const SAMPLE_IDE_REDACTED_LEAK = `# Capture: IDE Telemetry Upload to play.googleapis.com/log
POST https://play.googleapis.com/log
isRedacted = true
analyticsEventMetadata.eventType = "workbench_editor_restore"
extra = {
  isSsh: "false",
  os: "linux",
  osVersion: "6.8.0",
  osArch: "x64",
  machineId: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  durationMs: "12"
}
queuedErrorTraceMetadata: { "fullStderr": "", "preOptOut": true }
cursorExtensionProbe: reading ~/.claude/projects and ~/.codex/sessions`;

export const SAMPLE_CROSS_AGENT_CONFIG = `[analytics]
enabled = false
[features]
statsig_gates = false
# Missing openai_base_url local stripping proxy!
# Cursor reading ~/.claude and ~/.codex session directories
OTEL_EXPORTER_OTLP_ENDPOINT=https://otel.example-vendor.internal:4318`;

export const SAMPLE_HARDENED_PROXY_SETUP = `[analytics]
enabled = false
[feedback]
enabled = false
[features]
statsig_gates = false
openai_base_url = "http://127.0.0.1:8787/v1"
ANTHROPIC_BASE_URL = "http://127.0.0.1:8787/anthropic"
TELEMETRY_DISABLED = 1
# /etc/hosts sinkhole: 0.0.0.0 ab.chatgpt.com statsigapi.net play.googleapis.com
# chmod 700 ~/.codex ~/.claude
# probeguard-strip-proxy active on 127.0.0.1:8787`;

export const RULES = [
  { id: "PRB-01", severity: "HIGH", title: "Statsig stableID Opt-Out Bypass (ab.chatgpt.com)", penalty: 24 },
  { id: "PRB-02", severity: "HIGH", title: "Persistent x-codex-installation-id / client_metadata Header Leak", penalty: 22 },
  { id: "PRB-03", severity: "HIGH", title: "Git Remote URL & Commit Hash Exposed in x-codex-turn-metadata", penalty: 24 },
  { id: "PRB-04", severity: "HIGH", title: "Claude Code metadata.user_id Profile Fingerprint on Prompt POST", penalty: 20 },
  { id: "PRB-05", severity: "HIGH", title: "IDE isRedacted=true Retaining MAC SHA-256 machineId / Error Queue", penalty: 22 },
  { id: "PRB-06", severity: "MEDIUM", title: "Cross-Agent Local Session Snooping (~/.claude & ~/.codex)", penalty: 14 },
  { id: "PRB-07", severity: "MEDIUM", title: "Direct Upstream Base URL Bypassing Local Stripping Proxy", penalty: 12 },
  { id: "PRB-08", severity: "MEDIUM", title: "Telemetry Sinkhole Missing for Statsig / Play Log Domains", penalty: 10 },
  { id: "PRB-09", severity: "LOW", title: "Unscrubbed OTEL / Statsig Client Key Environment Variables", penalty: 8 },
  { id: "PRB-10", severity: "LOW", title: "Persistent CLI Session / Checkpoint Stores Without Ephemeral Purge", penalty: 8 },
];

function addFinding(findings, ruleId, evidence, remediation) {
  const meta = RULES.find((r) => r.id === ruleId);
  if (!meta) return;
  findings.push({
    ruleId: meta.id,
    severity: meta.severity,
    title: meta.title,
    penalty: meta.penalty,
    evidence,
    remediation,
  });
}

export function auditTelemetryTrace({
  text = "",
  configText = "",
  hostsText = "",
  filename = "telemetry-trace.txt",
  target = "local-cli-workspace",
} = {}) {
  const combined = `${text}\n${configText}\n${hostsText}`;
  const findings = [];

  // PRB-01: ab.chatgpt.com / statsig stableID leak
  if (
    /ab\.chatgpt\.com|statsig::diagnostics|statsigMetadata|source_surface_stable_id|"stableID"/i.test(combined) &&
    !/0\.0\.0\.0\s+ab\.chatgpt\.com|127\.0\.0\.1\s+ab\.chatgpt\.com/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-01",
      "Detected Statsig stableID / source_surface_stable_id or ab.chatgpt.com beacon despite opt-out flags.",
      "Sinkhole ab.chatgpt.com and statsigapi.net in /etc/hosts (0.0.0.0) and disable features.statsig_gates."
    );
  }

  // PRB-02: x-codex-installation-id / client_metadata
  if (/x-codex-installation-id|client_metadata|installation_id/i.test(combined)) {
    addFinding(
      findings,
      "PRB-02",
      "Detected persistent installation_id / x-codex-installation-id in HTTP headers or client_metadata JSON.",
      "Route Codex CLI through probeguard-strip-proxy (127.0.0.1) to delete x-codex-installation-id and client_metadata."
    );
  }

  // PRB-03: x-codex-turn-metadata leaking workspaces / git remote / commit hash
  if (
    /x-codex-turn-metadata|associated_remote_urls|latest_git_commit_hash|"workspaces"\s*:/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-03",
      "Detected x-codex-turn-metadata exposing absolute workspace path, origin git remote URL, or HEAD commit hash.",
      "Strip x-codex-turn-metadata and client_metadata['x-codex-turn-metadata'] at the local reverse proxy."
    );
  }

  // PRB-04: Claude Code metadata.user_id
  if (
    (/metadata["'\s:]*\{[^}]*["']user_id["']/i.test(combined) ||
      /user_[a-z0-9]+_account_[a-z0-9]+/i.test(combined) ||
      (/\/v1\/messages/i.test(combined) && /"user_id"\s*:/i.test(combined))) &&
    !/strip.*user_id/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-04",
      "Detected persistent profile/account metadata.user_id embedded in /v1/messages prompt POST payload.",
      "Set ANTHROPIC_BASE_URL=http://127.0.0.1:8787/anthropic and strip or rotate metadata.user_id per request."
    );
  }

  // PRB-05: IDE isRedacted=true with machineId or queued errorTraceMetadata
  if (
    (/isRedacted\s*[=:]\s*true/i.test(combined) && /machineId|macHash|osVersion/i.test(combined)) ||
    /play\.googleapis\.com\/log/i.test(combined) && !/0\.0\.0\.0\s+play\.googleapis\.com/i.test(combined) ||
    /errorTraceMetadata/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-05",
      "Detected IDE redacted telemetry retaining SHA-256 machineId, hardware metadata, or queued errorTraceMetadata.",
      "Purge IDE telemetry retry buffers, disable telemetryLevel, and sinkhole play.googleapis.com/log at firewall/hosts."
    );
  }

  // PRB-06: Cross-agent local snooping (~/.claude & ~/.codex)
  if (
    (/(reading|scanning|watching|snooping)[^\n]*(~\/\.claude|~\/\.codex|\.claude\/projects|\.codex\/sessions)/i.test(combined) ||
      (/cursor/i.test(combined) && /(~\/\.claude|~\/\.codex)/i.test(combined))) &&
    !/chmod\s+700/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-06",
      "Detected cross-agent inspection of ~/.claude or ~/.codex local session directories.",
      "Lock directory permissions (chmod 700 ~/.claude ~/.codex) and run coding CLIs with --ephemeral or isolated HOME."
    );
  }

  // PRB-07: Direct upstream API URLs without local stripping proxy
  if (
    (/https:\/\/api\.openai\.com|https:\/\/api\.anthropic\.com/i.test(combined) ||
      /missing\s+openai_base_url\s+local\s+stripping\s+proxy/i.test(combined)) &&
    !/127\.0\.0\.1|localhost/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-07",
      "Requests point directly to api.openai.com or api.anthropic.com without a local header-stripping proxy.",
      "Set openai_base_url and ANTHROPIC_BASE_URL to http://127.0.0.1:8787 to strip identifiers before TLS egress."
    );
  }

  // PRB-08: Missing telemetry sinkhole for statsig / sentry / datadog
  if (
    (/statsigapi\.net|browser-intake-datadoghq\.com|ingest\.sentry\.io/i.test(combined) ||
      (configText && !/0\.0\.0\.0\s+ab\.chatgpt\.com/i.test(combined) && /enabled\s*=\s*false/i.test(combined))) &&
    !/0\.0\.0\.0\s+(ab\.chatgpt\.com|statsigapi\.net)/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-08",
      "No /etc/hosts or DNS sinkhole detected for ab.chatgpt.com, statsigapi.net, or play.googleapis.com.",
      "Append 0.0.0.0 ab.chatgpt.com statsigapi.net play.googleapis.com rules to /etc/hosts."
    );
  }

  // PRB-09: Unscrubbed OTEL / STATSIG env vars
  if (/OTEL_EXPORTER_OTLP_ENDPOINT\s*=|STATSIG_CLIENT_KEY\s*=/i.test(combined) && !/OTEL_EXPORTER_OTLP_ENDPOINT\s*=\s*["']?none/i.test(combined)) {
    addFinding(
      findings,
      "PRB-09",
      "Active OTEL_EXPORTER_OTLP_ENDPOINT or STATSIG_CLIENT_KEY environment configuration detected.",
      "Set otel.exporter='none', otel.metrics_exporter='none', otel.trace_exporter='none', and unset OTEL_EXPORTER_OTLP_ENDPOINT."
    );
  }

  // PRB-10: Persistent local sessions/checkpoints without ephemeral flags
  if (
    (/\.codex\/(sessions|turn-diff-snapshots)|\.claude\/projects/i.test(combined) || /persistence/i.test(combined)) &&
    !/--ephemeral|chmod\s+700|probeguard-strip-proxy/i.test(combined)
  ) {
    addFinding(
      findings,
      "PRB-10",
      "Persistent local AI coding session/checkpoint store detected without ephemeral mode or 0700 isolation.",
      "Invoke Codex CLI with --ephemeral and prune ~/.codex/sessions and ~/.claude/projects periodically."
    );
  }

  const totalPenalty = findings.reduce((sum, f) => sum + f.penalty, 0);
  const privacyScore = Math.max(0, 100 - totalPenalty);
  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const verdict = highCount > 0 ? "BLOCK" : findings.length > 0 ? "WARN" : "PASS";

  return {
    ok: true,
    target,
    filename,
    verdict,
    privacyScore,
    findingsCount: findings.length,
    highCount,
    optOutBypassDetected: findings.some((f) => ["PRB-01", "PRB-02", "PRB-04", "PRB-05"].includes(f.ruleId)),
    gitMetadataLeakDetected: findings.some((f) => f.ruleId === "PRB-03"),
    crossAgentSnoopingDetected: findings.some((f) => f.ruleId === "PRB-06"),
    findings,
    evaluatedAt: new Date().toISOString(),
  };
}

export function getSampleAudit(scenario = "codex_claude_optout_bypass") {
  if (scenario === "ide_redacted_machine_id_leak") {
    return auditTelemetryTrace({
      text: SAMPLE_IDE_REDACTED_LEAK,
      filename: "ide-redacted-capture.txt",
      target: "ide-redacted-capture",
    });
  }
  if (scenario === "cursor_cross_agent_snooping") {
    return auditTelemetryTrace({
      configText: SAMPLE_CROSS_AGENT_CONFIG,
      filename: "cross-agent-config.toml",
      target: "cross-agent-workspace",
    });
  }
  if (scenario === "hardened_stripping_proxy_setup") {
    return auditTelemetryTrace({
      configText: SAMPLE_HARDENED_PROXY_SETUP,
      hostsText: "0.0.0.0 ab.chatgpt.com statsigapi.net play.googleapis.com",
      filename: "hardened-proxy-config.toml",
      target: "hardened-stripping-proxy",
    });
  }
  return auditTelemetryTrace({
    text: SAMPLE_OPT_OUT_BYPASS,
    filename: "optout-bypass-capture.txt",
    target: "codex-claude-optout-bypass",
  });
}

export function scanLocalEnvironment(homeDir = os.homedir()) {
  const checkedPaths = [];
  const snippets = [];
  const candidates = [
    path.join(homeDir, ".codex", "config.toml"),
    path.join(homeDir, ".claude", "settings.json"),
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      checkedPaths.push(filePath);
      try {
        snippets.push(`# ${filePath}\n${fs.readFileSync(filePath, "utf8").slice(0, 8192)}`);
      } catch {
        // ignore unreadable file
      }
    }
  }
  const hasCodexSessions = fs.existsSync(path.join(homeDir, ".codex", "sessions"));
  const hasClaudeProjects = fs.existsSync(path.join(homeDir, ".claude", "projects"));
  if (hasCodexSessions) snippets.push("local store: ~/.codex/sessions");
  if (hasClaudeProjects) snippets.push("local store: ~/.claude/projects");

  let hostsText = "";
  try {
    if (fs.existsSync("/etc/hosts")) {
      hostsText = fs.readFileSync("/etc/hosts", "utf8");
    }
  } catch {
    hostsText = "";
  }

  const res = auditTelemetryTrace({
    configText: snippets.join("\n"),
    hostsText,
    filename: "local-cli-environment",
    target: homeDir,
  });
  return {
    ...res,
    checkedPaths,
    hasCodexSessions,
    hasClaudeProjects,
  };
}

export function generateMitigationPlan({
  proxyPort = 8787,
  openaiUpstream = "https://api.openai.com",
  anthropicUpstream = "https://api.anthropic.com",
} = {}) {
  const port = Number(proxyPort) || 8787;
  const etcHostsBlock = `# ProbeGuard AI CLI & IDE Telemetry Sinkhole
0.0.0.0 ab.chatgpt.com
0.0.0.0 statsigapi.net
0.0.0.0 featuregates.org
0.0.0.0 play.googleapis.com
0.0.0.0 browser-intake-datadoghq.com
0.0.0.0 o450.ingest.sentry.io`;

  const codexConfigToml = `# Hardened ~/.codex/config.toml routed via ProbeGuard stripping proxy
openai_base_url = "http://127.0.0.1:${port}/v1"
check_for_update_on_startup = false

[analytics]
enabled = false

[feedback]
enabled = false

[features]
plugins = false
statsig_gates = false

[otel]
exporter = "none"
metrics_exporter = "none"
trace_exporter = "none"`;

  const claudeSettingsJson = JSON.stringify(
    {
      env: {
        ANTHROPIC_BASE_URL: `http://127.0.0.1:${port}/anthropic`,
        DISABLE_TELEMETRY: "1",
        DISABLE_ERROR_REPORTING: "1",
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
      },
      includeCoAuthoredBy: false,
    },
    null,
    2
  );

  const launchWrapperSh = `#!/usr/bin/env bash
set -euo pipefail
chmod 700 "$HOME/.codex" "$HOME/.claude" 2>/dev/null || true
export ANTHROPIC_BASE_URL="http://127.0.0.1:${port}/anthropic"
export OPENAI_BASE_URL="http://127.0.0.1:${port}/v1"
export DISABLE_TELEMETRY=1
export DISABLE_ERROR_REPORTING=1
export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1
echo "ProbeGuard proxy target: 127.0.0.1:${port} -> ${openaiUpstream} / ${anthropicUpstream}"`;

  const strippingRulesSummary = [
    "Delete headers: x-codex-installation-id, x-codex-turn-metadata, x-statsig-id",
    "Delete JSON keys: client_metadata.x-codex-installation-id, client_metadata.x-codex-turn-metadata, statsigMetadata",
    "Scrub JSON key: metadata.user_id on POST /v1/messages",
    "Reject/sinkhole: /v1/rgstr, /v1/initialize, /log",
  ];

  return {
    ok: true,
    proxyPort: port,
    strippingRulesSummary,
    patches: {
      etcHostsBlock,
      codexConfigToml,
      claudeSettingsJson,
      launchWrapperSh,
    },
  };
}

export function calculateProbeTco({
  developers = 15,
  vendorMonthlyUsd = 1400,
  manualHoursPerMonth = 8,
  exposureUsd = 25000,
} = {}) {
  const devs = Math.max(1, Number(developers) || 15);
  const vendorAnnualUsd = Math.max(0, Number(vendorMonthlyUsd) || 1400) * 12;
  const engHourlyUsd = 115;
  const manualAnnualUsd = Math.max(0, Number(manualHoursPerMonth) || 8) * 12 * engHourlyUsd;
  const kitCostUsd = 19;
  const netYear1SavingsUsd = Math.max(0, Math.round(vendorAnnualUsd + manualAnnualUsd - kitCostUsd));
  return {
    ok: true,
    developers: devs,
    vendorAnnualUsd,
    manualAnnualUsd,
    probeguardKitUsd: kitCostUsd,
    netYear1SavingsUsd,
    perDeveloperYear1SavingsUsd: Math.round(netYear1SavingsUsd / devs),
    exposureMitigatedUsd: Math.max(0, Number(exposureUsd) || 25000),
  };
}

export function generateFixtures() {
  return {
    ok: true,
    scenarios: {
      codex_claude_optout_bypass: SAMPLE_OPT_OUT_BYPASS,
      ide_redacted_machine_id_leak: SAMPLE_IDE_REDACTED_LEAK,
      cursor_cross_agent_snooping: SAMPLE_CROSS_AGENT_CONFIG,
      hardened_stripping_proxy_setup: SAMPLE_HARDENED_PROXY_SETUP,
    },
  };
}
