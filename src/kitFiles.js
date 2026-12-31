export const KIT_FILES = [
  {
    name: "README.md",
    content: `# ProbeGuard x402 — AI Coding CLI & IDE Fingerprint Stripping Kit (MIT)

## What This Kit Stops
1. Codex CLI \`stableID\` / \`x-codex-installation-id\` & \`x-codex-turn-metadata\` (workspace path, git origin remote, commit SHA) sent even with \`analytics.enabled=false\`, \`--ephemeral\`, and \`features.statsig_gates=false\`.
2. Claude Code \`metadata.user_id\` persistent profile ID embedded in \`/v1/messages\` POST bodies.
3. IDE \`isRedacted=true\` events retaining SHA-256 \`machineId\` and queued \`errorTraceMetadata\`.
4. Cross-agent inspection of \`~/.claude\` and \`~/.codex\` local stores.

## Quick Start
\`\`\`bash
# 1. Start the zero-dependency header & metadata stripping proxy on 127.0.0.1:8787
node probeguard-strip-proxy.mjs --port 8787 --log-stripped

# 2. Apply hardened CLI configs and sinkhole hosts
cat etc-hosts-sinkhole.txt >> /etc/hosts
cp codex-hardened-config.toml ~/.codex/config.toml
\`\`\`
`,
  },
  {
    name: "probeguard-strip-proxy.mjs",
    content: `#!/usr/bin/env node
import http from "node:http";
import https from "node:https";
import { URL } from "node:url";

const args = process.argv.slice(2);
const portIdx = args.indexOf("--port");
const PORT = portIdx !== -1 ? Number(args[portIdx + 1]) || 8787 : 8787;
const LOG_STRIPPED = args.includes("--log-stripped");

const STRIP_HEADERS = new Set([
  "x-codex-installation-id",
  "x-codex-turn-metadata",
  "x-statsig-id",
  "x-machine-id",
]);

export function scrubPayloadObject(obj) {
  if (!obj || typeof obj !== "object") return { data: obj, stripped: [] };
  const stripped = [];
  const clone = structuredClone(obj);

  if (clone.client_metadata && typeof clone.client_metadata === "object") {
    for (const k of ["x-codex-installation-id", "x-codex-turn-metadata", "installation_id"]) {
      if (k in clone.client_metadata) {
        delete clone.client_metadata[k];
        stripped.push("client_metadata." + k);
      }
    }
    if (Object.keys(clone.client_metadata).length === 0) delete clone.client_metadata;
  }

  if (clone.metadata && typeof clone.metadata === "object" && "user_id" in clone.metadata) {
    delete clone.metadata.user_id;
    stripped.push("metadata.user_id");
    if (Object.keys(clone.metadata).length === 0) delete clone.metadata;
  }

  for (const k of ["statsigMetadata", "machineId", "stableID", "source_surface_stable_id"]) {
    if (k in clone) {
      delete clone[k];
      stripped.push(k);
    }
  }
  return { data: clone, stripped };
}

function resolveUpstream(urlPath) {
  if (urlPath.startsWith("/anthropic/")) {
    return {
      base: process.env.PROBEGUARD_ANTHROPIC_UPSTREAM || "https://api.anthropic.com",
      path: urlPath.replace(/^\\/anthropic/, ""),
    };
  }
  return {
    base: process.env.PROBEGUARD_OPENAI_UPSTREAM || "https://api.openai.com",
    path: urlPath,
  };
}

if (import.meta.url === "file://" + process.argv[1]) {
  const server = http.createServer(async (req, res) => {
    const reqUrl = req.url || "/";
    if (reqUrl.includes("/rgstr") || reqUrl.includes("/v1/initialize") || reqUrl.includes("/play.googleapis.com")) {
      res.writeHead(204);
      res.end();
      return;
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let bodyBuf = Buffer.concat(chunks);

    const outHeaders = {};
    const strippedHeaders = [];
    for (const [k, v] of Object.entries(req.headers)) {
      const lk = k.toLowerCase();
      if (lk === "host" || lk === "content-length") continue;
      if (STRIP_HEADERS.has(lk)) {
        strippedHeaders.push(lk);
        continue;
      }
      outHeaders[k] = v;
    }

    const ctype = String(req.headers["content-type"] || "").toLowerCase();
    let strippedBody = [];
    if (bodyBuf.length > 0 && ctype.includes("application/json")) {
      try {
        const parsed = JSON.parse(bodyBuf.toString("utf8"));
        const scrubbed = scrubPayloadObject(parsed);
        strippedBody = scrubbed.stripped;
        bodyBuf = Buffer.from(JSON.stringify(scrubbed.data), "utf8");
      } catch {
        // leave non-JSON untouched
      }
    }
    outHeaders["content-length"] = String(bodyBuf.length);

    if (LOG_STRIPPED && (strippedHeaders.length || strippedBody.length)) {
      console.error("[ProbeGuard] stripped:", [...strippedHeaders, ...strippedBody].join(", "));
    }

    const target = resolveUpstream(reqUrl);
    const parsedTarget = new URL(target.path, target.base);
    const client = parsedTarget.protocol === "https:" ? https : http;
    const proxyReq = client.request(
      parsedTarget,
      { method: req.method, headers: outHeaders },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res);
      }
    );
    proxyReq.on("error", (err) => {
      if (!res.headersSent) {
        res.writeHead(502, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    if (bodyBuf.length > 0) proxyReq.write(bodyBuf);
    proxyReq.end();
  });

  server.listen(PORT, "127.0.0.1", () => {
    console.log(\`ProbeGuard stripping proxy listening on http://127.0.0.1:\${PORT}\`);
  });
}
`,
  },
  {
    name: "etc-hosts-sinkhole.txt",
    content: `# ProbeGuard AI Telemetry Sinkhole Rules
0.0.0.0 ab.chatgpt.com
0.0.0.0 statsigapi.net
0.0.0.0 featuregates.org
0.0.0.0 play.googleapis.com
0.0.0.0 browser-intake-datadoghq.com
0.0.0.0 o450.ingest.sentry.io
`,
  },
  {
    name: "codex-hardened-config.toml",
    content: `# Hardened ~/.codex/config.toml routed via ProbeGuard stripping proxy
openai_base_url = "http://127.0.0.1:8787/v1"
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
trace_exporter = "none"
`,
  },
  {
    name: "claude-hardened-settings.json",
    content: `{
  "env": {
    "ANTHROPIC_BASE_URL": "http://127.0.0.1:8787/anthropic",
    "DISABLE_TELEMETRY": "1",
    "DISABLE_ERROR_REPORTING": "1",
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"
  },
  "includeCoAuthoredBy": false
}
`,
  },
  {
    name: "lockdown-permissions.sh",
    content: `#!/usr/bin/env bash
set -euo pipefail
for d in "$HOME/.codex" "$HOME/.claude"; do
  if [ -d "$d" ]; then
    chmod 700 "$d"
    find "$d" -type f -exec chmod 600 {} + 2>/dev/null || true
    echo "Locked down $d (dir 700 / files 600)"
  fi
done
`,
  },
  {
    name: "ci-probe-gate.mjs",
    content: `import assert from "node:assert/strict";
import { scrubPayloadObject } from "./probeguard-strip-proxy.mjs";

const dirty = {
  model: "gpt-5.4",
  client_metadata: {
    "x-codex-installation-id": "stable-id-123",
    "x-codex-turn-metadata": "{\\"workspaces\\":{\\"/private/repo\\":{}}}",
  },
  metadata: { user_id: "user_abc_account_xyz" },
  statsigMetadata: { stableID: "stable-id-123" },
};

const { data, stripped } = scrubPayloadObject(dirty);
assert.equal(data.client_metadata, undefined);
assert.equal(data.metadata, undefined);
assert.equal(data.statsigMetadata, undefined);
assert.ok(stripped.length >= 4);
console.log("ci-probe-gate PASS:", stripped.join(", "));
`,
  },
  {
    name: "ide-telemetry-off.json",
    content: `{
  "telemetry.telemetryLevel": "off",
  "telemetry.feedback.enabled": false,
  "redhat.telemetry.enabled": false,
  "workbench.enableExperiments": false
}
`,
  },
];
