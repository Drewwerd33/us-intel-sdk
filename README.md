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
