import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditTelemetryTrace,
  calculateProbeTco,
  generateMitigationPlan,
  getSampleAudit,
} from "./probeEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "audit_cli_telemetry_bypass",
    description:
      "Audit Codex CLI, Claude Code, Cursor & IDE traffic captures or config files against 10 opt-out bypass & fingerprinting rules (PRB-01..PRB-10).",
    annotations: {
      title: "AI CLI & IDE Opt-Out Bypass Auditor",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        text: { type: "string", maxLength: 262144, description: "Raw HTTP capture, JSON body, or diagnostic trace" },
        configText: { type: "string", maxLength: 65536, description: "Contents of ~/.codex/config.toml or ~/.claude/settings.json" },
        hostsText: { type: "string", maxLength: 65536, description: "Contents of /etc/hosts" },
        filename: { type: "string", description: "Optional artifact name" },
        scenario: { type: "string", description: "Optional calibrated scenario ID" },
      },
    },
  },
  {
    name: "generate_probeguard_mitigation",
    description:
      "Generate /etc/hosts telemetry sinkholes, hardened Codex/Claude configs, and localhost header-stripping proxy setup.",
    annotations: {
      title: "AI Telemetry Sinkhole & Stripping Proxy Generator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        proxyPort: { type: "number", minimum: 1024, maximum: 65535, description: "Localhost stripping proxy port (default 8787)" },
        openaiUpstream: { type: "string", description: "Upstream OpenAI API base URL" },
        anthropicUpstream: { type: "string", description: "Upstream Anthropic API base URL" },
      },
    },
  },
  {
    name: "calculate_probeguard_tco",
    description:
      "Calculate Year-1 engineering & CASB privacy savings vs $1,400/mo enterprise governance suites.",
    annotations: {
      title: "Enterprise CASB & AI Privacy TCO Calculator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        developers: { type: "number", minimum: 1, description: "Number of developers" },
        vendorMonthlyUsd: { type: "number", minimum: 0, description: "Monthly enterprise CASB/MDM fee in USD" },
        manualHoursPerMonth: { type: "number", minimum: 0, description: "Manual privacy audit hours per month" },
        exposureUsd: { type: "number", minimum: 0, description: "Estimated IP/git-remote leak exposure in USD" },
      },
    },
  },
  {
    name: "get_probeguard_health",
    description: "Return ProbeGuard x402 service metadata, Base USDC settlement address, and rule coverage.",
    annotations: {
      title: "ProbeGuard Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message, data) {
  return { jsonrpc: "2.0", id, error: data ? { code, message, data } : { code, message } };
}

export async function handleMcpRequest(rpc, req = null, deps = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC payload");
  }
  const { id = null, method, params = {} } = rpc;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    const requestedVersion = params?.protocolVersion || "2026-07-28";
    return jsonRpcResult(id, {
      protocolVersion: requestedVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: {
        name: SERVICE_ID,
        title: SERVICE_NAME,
        version: SERVICE_VERSION,
      },
      instructions:
        "Use audit_cli_telemetry_bypass to detect AI CLI/IDE opt-out bypasses (PRB-01..PRB-10) and generate_probeguard_mitigation for local stripping proxy configs.",
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_probeguard_health") {
      return jsonRpcResult(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ok: true,
                service: SERVICE_NAME,
                version: SERVICE_VERSION,
                canonicalUrl: CANONICAL_URL,
                rules: "PRB-01..PRB-10",
                pricing: PRICING,
              },
              null,
              2
            ),
          },
        ],
      });
    }

    if (toolName === "audit_cli_telemetry_bypass") {
      if (req && extractPaymentHeader(req)) {
        const settle = await verifyAndSettleX402({
          req,
          amountAtomic: PRICING.auditAtomic,
          resourceUrl: `${CANONICAL_URL}/api/probe/audit`,
          description: "AI Coding CLI & IDE Fingerprint Opt-Out Bypass Audit ($0.01 Base USDC)",
          fetchFn: deps.fetchFn,
        });
        if (!settle.paid) {
          return jsonRpcError(
            id,
            -32001,
            "Payment Required",
            buildPaymentRequiredBody({
              amountAtomic: PRICING.auditAtomic,
              resourceUrl: `${CANONICAL_URL}/api/probe/audit`,
              description: "AI Coding CLI & IDE Fingerprint Opt-Out Bypass Audit ($0.01 Base USDC)",
            })
          );
        }
      }
      const res =
        args.scenario && !args.text && !args.configText && !args.hostsText
          ? getSampleAudit(args.scenario)
          : auditTelemetryTrace(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] });
    }

    if (toolName === "generate_probeguard_mitigation") {
      const res = generateMitigationPlan(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] });
    }

    if (toolName === "calculate_probeguard_tco") {
      const res = calculateProbeTco(args);
      return jsonRpcResult(id, { content: [{ type: "text", text: JSON.stringify(res, null, 2) }] });
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return jsonRpcError(id, -32601, `Unsupported MCP method: ${method}`);
}
