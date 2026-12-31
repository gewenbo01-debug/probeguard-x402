import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  SAMPLE_CROSS_AGENT_CONFIG,
  SAMPLE_HARDENED_PROXY_SETUP,
  SAMPLE_IDE_REDACTED_LEAK,
  SAMPLE_OPT_OUT_BYPASS,
  auditTelemetryTrace,
  calculateProbeTco,
  generateMitigationPlan,
  scanLocalEnvironment,
} from "../src/probeEngine.js";
import { KIT_FILES } from "../src/kitFiles.js";
import { buildZipBuffer, evaluateTransferReceipt, signKitToken, verifyKitToken } from "../src/txVerifier.js";
import { routeRequest } from "../src/router.js";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS, PROBEGUARD_GUIDES } from "../src/config.js";

// 1. Detect Codex CLI + Claude Code opt-out bypasses (stableID, git remote, user_id)
const bypassRes = auditTelemetryTrace({
  text: SAMPLE_OPT_OUT_BYPASS,
  filename: "optout-capture.txt",
});
assert.equal(bypassRes.verdict, "BLOCK");
assert.equal(bypassRes.optOutBypassDetected, true);
assert.equal(bypassRes.gitMetadataLeakDetected, true);
assert.ok(bypassRes.findings.some((f) => f.ruleId === "PRB-01"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "PRB-02"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "PRB-03"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "PRB-04"));
assert.ok(bypassRes.findings.some((f) => f.ruleId === "PRB-07"));

// 2. Detect IDE isRedacted=true retaining machineId + cross-agent ~/.claude snooping
const ideRes = auditTelemetryTrace({
  text: SAMPLE_IDE_REDACTED_LEAK,
  filename: "ide-capture.txt",
});
assert.equal(ideRes.verdict, "BLOCK");
assert.equal(ideRes.crossAgentSnoopingDetected, true);
assert.ok(ideRes.findings.some((f) => f.ruleId === "PRB-05"));
assert.ok(ideRes.findings.some((f) => f.ruleId === "PRB-06"));

// 3. Hardened stripping proxy + hosts sinkhole passes cleanly
const cleanRes = auditTelemetryTrace({
  configText: SAMPLE_HARDENED_PROXY_SETUP,
  hostsText: "0.0.0.0 ab.chatgpt.com statsigapi.net play.googleapis.com",
});
assert.equal(cleanRes.verdict, "PASS");
assert.equal(cleanRes.privacyScore, 100);

// 4. Local environment scanner detects missing proxy on temp home
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), "probeguard-home-"));
fs.mkdirSync(path.join(tmpHome, ".codex", "sessions"), { recursive: true });
fs.writeFileSync(path.join(tmpHome, ".codex", "config.toml"), SAMPLE_CROSS_AGENT_CONFIG);
const localRes = scanLocalEnvironment(tmpHome);
assert.equal(localRes.hasCodexSessions, true);
assert.ok(localRes.findings.some((f) => f.ruleId === "PRB-09"));
fs.rmSync(tmpHome, { recursive: true, force: true });

// 5. Mitigation + TCO + ZIP + Kit CI gate + 5-chain EVM verification
const plan = generateMitigationPlan({ proxyPort: 8787 });
assert.ok(plan.patches.etcHostsBlock.includes("0.0.0.0 ab.chatgpt.com"));
assert.ok(plan.patches.codexConfigToml.includes("http://127.0.0.1:8787/v1"));
assert.ok(plan.patches.claudeSettingsJson.includes("ANTHROPIC_BASE_URL"));

const tco = calculateProbeTco({ developers: 15, vendorMonthlyUsd: 1400, manualHoursPerMonth: 8 });
assert.ok(tco.netYear1SavingsUsd > 25000);

const zip = buildZipBuffer();
assert.equal(zip.readUInt32LE(0), 0x04034b50);
const token = signKitToken({ txHash: "0x" + "c".repeat(64), chain: "base", symbol: "USDC", amountUsd: 19 });
assert.equal(verifyKitToken(token).valid, true);

const paddedTo = `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`;
const mockReceipt = {
  status: "0x1",
  logs: [
    {
      address: EVM_PAYMENT_CHAINS.base.tokens.USDC,
      topics: ["0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef", paddedTo, paddedTo],
      data: "0x" + (19000000).toString(16),
    },
  ],
};
assert.equal(evaluateTransferReceipt(mockReceipt, EVM_PAYMENT_CHAINS.base, 19).verified, true);

// Test the kit's stripping proxy scrub function directly
const kitTmp = fs.mkdtempSync(path.join(os.tmpdir(), "probeguard-kit-"));
for (const kf of KIT_FILES) {
  fs.writeFileSync(path.join(kitTmp, kf.name), kf.content);
}
const ciGateOut = spawnSync("node", ["ci-probe-gate.mjs"], { cwd: kitTmp, encoding: "utf8" });
assert.equal(ciGateOut.status, 0);
assert.ok(ciGateOut.stdout.includes("ci-probe-gate PASS"));
fs.rmSync(kitTmp, { recursive: true, force: true });

// 6. HTTP Router + 402-first + Guides + MCP
const server = http.createServer((req, res) => routeRequest(req, res));
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;

const homeRes = await fetch(`http://127.0.0.1:${port}/`);
assert.equal(homeRes.status, 200);
const homeHtml = await homeRes.text();
assert.ok(homeHtml.includes("dashboard.psyverse.fun/tracker.js"));

for (const route of ["/api/probe/audit", "/api/probe/mitigate", "/api/probe/tco"]) {
  const r402 = await fetch(`http://127.0.0.1:${port}${route}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(r402.status, 402);
  assert.ok(r402.headers.get("payment-required"));
  const g402 = await fetch(`http://127.0.0.1:${port}${route}`);
  assert.equal(g402.status, 402);
}
const fix402 = await fetch(`http://127.0.0.1:${port}/api/probe/fixtures`);
assert.equal(fix402.status, 402);

for (const g of PROBEGUARD_GUIDES) {
  const gr = await fetch(`http://127.0.0.1:${port}/guides/${g.slug}`);
  assert.equal(gr.status, 200);
}

const mcpRes = await fetch(`http://127.0.0.1:${port}/mcp`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
assert.equal(mcpRes.status, 200);
const mcpJson = await mcpRes.json();
assert.equal(mcpJson.result.tools.length, 4);
assert.ok(mcpJson.result.tools.every((t) => t.annotations?.readOnlyHint === true));

server.close();

// 7. CLI stdio roundtrip
const cliOut = spawnSync("node", ["bin/cli.mjs", "--stdio"], {
  input: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "get_probeguard_health", arguments: {} } }) + "\n",
  encoding: "utf8",
});
assert.equal(cliOut.status, 0);
assert.ok(cliOut.stdout.includes("ProbeGuard x402"));

console.log("ALL PROBEGUARD TESTS PASSED");
