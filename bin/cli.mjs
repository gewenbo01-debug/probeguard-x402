#!/usr/bin/env node
import os from "node:os";
import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import {
  calculateProbeTco,
  generateMitigationPlan,
  getSampleAudit,
  scanLocalEnvironment,
} from "../src/probeEngine.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-local")) {
  const homeDir = getArg("--home", os.homedir());
  const res = scanLocalEnvironment(homeDir);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--audit")) {
  const scenario = getArg("--scenario", "codex_claude_optout_bypass");
  const res = getSampleAudit(scenario);
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.verdict === "BLOCK" ? 2 : 0);
} else if (args.includes("--mitigate")) {
  const proxyPort = Number(getArg("--port", "8787"));
  console.log(JSON.stringify(generateMitigationPlan({ proxyPort }), null, 2));
} else if (args.includes("--tco")) {
  const devs = Number(getArg("--devs", "15"));
  console.log(JSON.stringify(calculateProbeTco({ developers: devs }), null, 2));
} else {
  console.log(
    JSON.stringify(
      {
        name: "probeguard-x402",
        usage: [
          "probeguard-x402 --stdio",
          "probeguard-x402 --scan-local",
          "probeguard-x402 --audit --scenario codex_claude_optout_bypass",
          "probeguard-x402 --mitigate --port 8787",
          "probeguard-x402 --tco --devs 15",
        ],
      },
      null,
      2
    )
  );
}
