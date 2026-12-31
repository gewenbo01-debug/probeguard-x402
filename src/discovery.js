import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  PROBEGUARD_GUIDES,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  SAMPLE_CROSS_AGENT_CONFIG,
  SAMPLE_OPT_OUT_BYPASS,
  calculateProbeTco,
  generateMitigationPlan,
  getSampleAudit,
} from "./probeEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      maxAmountRequired: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      resource: resourceUrl,
      description,
      mimeType: "application/json",
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/probe/audit`,
      pricing: "$0.01 USDC (Base)",
      description:
        "10-rule AI coding CLI & IDE opt-out bypass audit (Codex stableID/git-remote, Claude user_id, IDE machineId, cross-agent snooping) ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.auditAtomic,
        "AI Coding CLI & IDE Fingerprint Opt-Out Bypass Audit ($0.01 Base USDC)",
        `${baseUrl}/api/probe/audit`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/probe/mitigate`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Generate localhost header-stripping proxy rules, /etc/hosts sinkhole & hardened Codex/Claude configs ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.mitigateAtomic,
        "AI CLI Stripping Proxy & Telemetry Sinkhole Mitigation Plan ($0.01 Base USDC)",
        `${baseUrl}/api/probe/mitigate`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/probe/tco`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Calculate Year-1 savings vs Enterprise CASB/MDM privacy suites ($1,400/mo) ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.tcoAtomic,
        "Enterprise CASB & AI Telemetry Governance TCO Calculator ($0.01 Base USDC)",
        `${baseUrl}/api/probe/tco`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/probe/fixtures`,
      pricing: "$0.01 USDC (Base)",
      description:
        "Calibrated Codex CLI, Claude Code, IDE isRedacted=true & cross-agent snooping test fixtures ($0.01 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated AI CLI/IDE Telemetry Bypass Test Fixtures ($0.01 Base USDC)",
        `${baseUrl}/api/probe/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — AI Coding CLI & IDE Fingerprint Opt-Out Bypass Auditor`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/audit`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Audit Codex CLI, Claude Code, Cursor & IDE telemetry opt-out bypasses and generate stripping proxy configs via x402 ($0.01), MCP & CLI.",
    url: baseUrl,
    mcpEndpoint: `${baseUrl}/mcp`,
    transport: "streamable-http",
    repository: GITHUB_REPO_URL,
    paymentPortal: PAYMENT_PORTAL,
    payTo: PAY_TO_ADDRESS,
    hub: HUB_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sample = getSampleAudit("codex_claude_optout_bypass");
  const mitigateSample = generateMitigationPlan({ proxyPort: 8787 });
  const tcoSample = calculateProbeTco({});

  return {
    openapi: "3.1.0",
    info: {
      title: `${SERVICE_NAME} API`,
      version: SERVICE_VERSION,
      description:
        "10-rule AI coding CLI & IDE telemetry opt-out bypass auditor, header-stripping proxy generator & CASB TCO calculator.",
      "x-guidance":
        "Use free GET /api/sample/audit for calibrated demos. Call POST /api/probe/audit ($0.01 Base USDC) or POST /api/probe/mitigate ($0.01 Base USDC) for paid x402 workflows, or connect Streamable HTTP MCP at /mcp.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { summary: "Service health & pricing metadata", responses: { 200: { description: "Healthy JSON payload" } } },
      },
      "/api/sample/audit": {
        get: {
          summary: "Free calibrated AI CLI/IDE opt-out bypass sample audit",
          parameters: [{ name: "scenario", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "Sample telemetry audit output" } },
        },
      },
      "/api/probe/audit": {
        post: {
          summary: "10-rule Codex CLI, Claude Code & IDE telemetry opt-out bypass audit",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.auditUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    text: { type: "string" },
                    configText: { type: "string" },
                    hostsText: { type: "string" },
                    filename: { type: "string" },
                  },
                },
                example: {
                  text: SAMPLE_OPT_OUT_BYPASS.slice(0, 180),
                  configText: SAMPLE_CROSS_AGENT_CONFIG,
                  filename: "telemetry-capture.txt",
                },
              },
            },
          },
          responses: {
            200: { description: "Telemetry opt-out bypass findings", content: { "application/json": { example: sample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/probe/mitigate": {
        post: {
          summary: "Generate localhost header-stripping proxy, /etc/hosts sinkhole & hardened CLI configs",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.mitigateUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    proxyPort: { type: "number" },
                    openaiUpstream: { type: "string" },
                    anthropicUpstream: { type: "string" },
                  },
                },
                example: { proxyPort: 8787 },
              },
            },
          },
          responses: {
            200: { description: "Stripping proxy & sinkhole mitigation plan", content: { "application/json": { example: mitigateSample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/probe/tco": {
        post: {
          summary: "Calculate Year-1 savings vs Enterprise CASB/MDM privacy suites ($1,400/mo)",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.tcoUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    developers: { type: "number" },
                    vendorMonthlyUsd: { type: "number" },
                    manualHoursPerMonth: { type: "number" },
                  },
                },
                example: { developers: 15, vendorMonthlyUsd: 1400, manualHoursPerMonth: 8 },
              },
            },
          },
          responses: {
            200: { description: "CASB TCO savings report", content: { "application/json": { example: tcoSample } } },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/probe/fixtures": {
        get: {
          summary: "Fetch calibrated AI CLI/IDE opt-out bypass & isRedacted=true test fixtures",
          "x-payment-info": {
            payable: true,
            amountUsd: PRICING.fixturesUsd,
            network: "eip155:8453",
            asset: BASE_USDC_ADDRESS,
            payTo: PAY_TO_ADDRESS,
          },
          parameters: [{ name: "scenario", in: "query", required: false, schema: { type: "string", default: "all" } }],
          responses: {
            200: { description: "Calibrated fixture pack" },
            402: { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-dependency AI coding CLI & IDE telemetry opt-out bypass auditor (Codex CLI stableID/git-remote, Claude Code user_id, IDE machineId, cross-agent snooping) & header-stripping proxy generator.

- Home & Interactive Auditor: ${baseUrl}/
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- x402 Catalog: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Shareable Report: ${baseUrl}/report?scenario=codex_claude_optout_bypass
- Paid x402 Endpoints (Base USDC -> ${PAY_TO_ADDRESS}):
  - POST ${baseUrl}/api/probe/audit ($0.01)
  - POST ${baseUrl}/api/probe/mitigate ($0.01)
  - POST ${baseUrl}/api/probe/tco ($0.01)
  - GET ${baseUrl}/api/probe/fixtures ($0.01)
- $19 MIT Stripping Proxy & Telemetry Kit: ${baseUrl}/#kit-checkout
- Sovereign AI All-126-Kit Bundle ($59): ${HUB_URL}/
- Guides:
${PROBEGUARD_GUIDES.map((g) => `  - ${baseUrl}/guides/${g.slug} — ${g.title}`).join("\n")}
`;
}
