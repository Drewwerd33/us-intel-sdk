# US Public Data Intel SDK (TypeScript + Python)

Zero-dependency TypeScript (native `fetch`) and Python 3 (stdlib `urllib.request`) client SDK covering all **8 live Cloudflare Workers** plus the **1-URL Unified MCP Gateway**:

| Namespace (TS / Py) | Live Worker | Highlights |
|---|---|---|
| `b2b` | `us-b2b-intel-api.usb2bintel.workers.dev` | SEC Form D, 8-K, 13F, Form 4, USASpending, ATS Jobs, FDA, Federal Register, ClinicalTrials |
| `legal` | `us-legal-intel-api.usb2bintel.workers.dev` | DOJ Press Releases, CFPB Complaints, CPSC Recalls, Federal Register Rules, FDA Enforcement |
| `macro` | `us-macro-intel-api.usb2bintel.workers.dev` | US Treasury Debt & Rates, FDIC Banks, SEC Company Facts, World Bank Indicators |
| `science` | `us-science-health-intel-api.usb2bintel.workers.dev` | PubMed, OpenAlex, ClinicalTrials.gov, CMS NPI Providers, bioRxiv/medRxiv |
| `devOss` / `dev_oss` | `us-dev-oss-intel-api.usb2bintel.workers.dev` | NIST NVD CVEs, npm, PyPI, crates.io, Docker Hub |
| `geoClimate` / `geo_climate` | `us-geo-climate-intel-api.usb2bintel.workers.dev` | NOAA NWS Alerts, USGS Earthquakes, FEMA Disasters, NWS Forecast, US Census Geocoder |
| `transportEnergy` / `transport_energy` | `us-transport-energy-intel-api.usb2bintel.workers.dev` | NHTSA Recalls & VIN Decoder, FAA NAS Airport Status, Live ADS-B Flights, NOAA SWPC Space Weather |
| `mcpCall()` / `mcp_call()` | `mcp-gateway.usb2bintel.workers.dev/mcp` | Single-URL Streamable HTTP MCP Gateway routing to all 45 live tools |

## Use the MCP Gateway in Cursor, Claude Desktop & VS Code

The **US Public Data Intel MCP Gateway** is one remote Streamable HTTP endpoint that exposes all **45 tools** across the 8 Workers: SEC EDGAR filings (8-K, Form D, 13F, Form 4 insider trades), USASpending federal contracts, US Treasury debt & rates, FDIC banks, SEC XBRL financials, DOJ / CFPB / CPSC / FDA enforcement, Federal Register rules, PubMed, ClinicalTrials.gov, CMS NPI providers, NIST NVD CVEs, npm / PyPI / crates.io / Docker Hub, NOAA weather alerts, USGS earthquakes, FEMA disasters, US Census geocoding, NHTSA recalls & VIN decoding, FAA airport status, live flights, NOAA space weather, openFDA food safety, and more. No API key is required.

**Endpoint:** `https://mcp-gateway.usb2bintel.workers.dev/mcp`

### Cursor

Add to `.cursor/mcp.json` in your project (or `~/.cursor/mcp.json` for all projects):

```json
{
  "mcpServers": {
    "us-intel-gateway": {
      "url": "https://mcp-gateway.usb2bintel.workers.dev/mcp"
    }
  }
}
```

### Claude Desktop

Claude Desktop launches remote servers through the [`mcp-remote`](https://www.npmjs.com/package/mcp-remote) bridge (needs Node.js). Add to `claude_desktop_config.json` (**Settings → Developer → Edit Config**), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "us-intel-gateway": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://mcp-gateway.usb2bintel.workers.dev/mcp"]
    }
  }
}
```

### VS Code (GitHub Copilot agent mode)

Add to `.vscode/mcp.json` in your workspace (or run **MCP: Open User Configuration**):

```json
{
  "servers": {
    "us-intel-gateway": {
      "type": "http",
      "url": "https://mcp-gateway.usb2bintel.workers.dev/mcp"
    }
  }
}
```

Quick check that the endpoint is live:

```bash
curl -s https://mcp-gateway.usb2bintel.workers.dev/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

## Need high-volume REST API access?

The MCP Gateway and the Workers above are free and keyless for interactive and light use. For production REST integrations with higher monthly quotas, usage dashboards, and API-key management, use the **[US Corporate and Gov Intel API on RapidAPI](https://rapidapi.com/usb2bintel/api/us-corporate-and-gov-intel2)**:

| Plan | Price | Requests / month |
|---|---|---|
| Basic | $0/mo | 100 |
| Pro | $9/mo | 5,000 |
| Ultra | $29/mo | 25,000 |

Prefer to explore first? The **[US Public Data Intel Hub](https://intel-hub.usb2bintel.workers.dev/)** has live docs, a Try-It panel, and a health dashboard for every API.

## TypeScript Quickstart (Node 20+ / Deno / Bun / Workers)

```ts
import { UsIntelClient } from "./ts/index.ts";

const client = new UsIntelClient();
const debt = await client.macro.treasuryDebt({ limit: 3 });
const vin = await client.transportEnergy.decodeVin({ vin: "1HGCM82633A004352" });
const sw = await client.mcpCall("get_space_weather", { limit: 3 });
```

## Python 3 Quickstart (Zero Dependencies)

```python
from us_intel_sdk import UsIntelClient

client = UsIntelClient()
debt = client.macro.treasury_debt(limit=3)
vin = client.transport_energy.decode_vin(vin="1HGCM82633A004352")
faa = client.mcp_call("get_faa_airport_status", {"limit": 5})
```

## Run Live Smoke Tests

```bash
npm test
# or individually:
node --experimental-strip-types ts/smoke.ts
python3 python/smoke.py
```

## OpenAI & Anthropic Tool Schemas (v1.2.0)

Fetch the live `tools/list` from the 1-URL gateway (`https://mcp-gateway.usb2bintel.workers.dev/mcp`, 45 tools) and get a ready-to-use `tools` array.

```ts
import { exportOpenAITools, exportAnthropicTools } from "./ts/index.ts";

const openaiTools = await exportOpenAITools();       // [{ type: "function", function: { name, description, parameters } }]
const anthropicTools = await exportAnthropicTools(); // [{ name, description, input_schema }]
// openai.chat.completions.create({ model, messages, tools: openaiTools })
// anthropic.messages.create({ model, max_tokens, messages, tools: anthropicTools })
```

```python
from us_intel_sdk import export_openai_tools, export_anthropic_tools

openai_tools = export_openai_tools()
anthropic_tools = export_anthropic_tools()
```

When the model returns a tool call, execute it with `client.mcpCall(name, args)` / `client.mcp_call(name, args)`.

Exporter smoke tests: `npm run test:tools`.

## Agent Loop Dispatch (v1.2.1)

`dispatchToolCall(name, args)` (TypeScript) and `dispatch_tool_call(name, args)` (Python) execute any exported tool by calling `tools/call` on the 1-URL MCP Gateway (`https://mcp-gateway.usb2bintel.workers.dev/mcp`). `args` can be a parsed object (Anthropic `tool_use.input`) or the JSON string OpenAI returns in `tool_call.function.arguments`.

### OpenAI agent loop (TypeScript)

```ts
import OpenAI from "openai";
import { exportOpenAITools, dispatchToolCall } from "./ts/index.ts";

const openai = new OpenAI();
const tools = await exportOpenAITools();
const messages: any[] = [{ role: "user", content: "Decode VIN 1HGCM82633A004352 and show USD to EUR." }];

for (;;) {
  const res = await openai.chat.completions.create({ model: "gpt-4.1-mini", messages, tools });
  const msg = res.choices[0].message;
  messages.push(msg);
  if (!msg.tool_calls?.length) { console.log(msg.content); break; }
  for (const call of msg.tool_calls) {
    if (call.type !== "function") continue;
    const result = await dispatchToolCall(call.function.name, call.function.arguments); // JSON string OK
    messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
  }
}
```

### Anthropic agent loop (Python)

```python
import json
import anthropic
from us_intel_sdk import export_anthropic_tools, dispatch_tool_call

client = anthropic.Anthropic()
tools = export_anthropic_tools()
messages = [{"role": "user", "content": "Any USGS earthquakes above M4.5 this week?"}]

while True:
    resp = client.messages.create(model="claude-sonnet-4-5", max_tokens=1024, messages=messages, tools=tools)
    messages.append({"role": "assistant", "content": resp.content})
    calls = [b for b in resp.content if b.type == "tool_use"]
    if not calls:
        print("".join(b.text for b in resp.content if b.type == "text"))
        break
    results = []
    for call in calls:
        out = dispatch_tool_call(call.name, call.input)
        results.append({"type": "tool_result", "tool_use_id": call.id, "content": json.dumps(out)})
    messages.append({"role": "user", "content": results})
```

Dispatch smoke tests (live, 4 backing Workers per language): `npm run test:dispatch` (also part of `npm test`).
