/**
 * Zero-dependency TypeScript client for the US Public Data Intel API Suite (8 Cloudflare Workers + 1-URL MCP Gateway).
 * Works in Node 20+, Deno, Bun, Cloudflare Workers, and modern browsers using native fetch.
 */

export interface ClientOptions {
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  apiKey?: string;
  headers?: Record<string, string>;
  baseUrls?: Partial<Record<WorkerKey, string>>;
}

export type WorkerKey =
  | "b2b"
  | "legal"
  | "macro"
  | "science"
  | "devOss"
  | "geoClimate"
  | "transportEnergy"
  | "agriFoodCommerce"
  | "mcpGateway";

export const DEFAULT_BASE_URLS: Record<WorkerKey, string> = {
  b2b: "https://us-b2b-intel-api.usb2bintel.workers.dev",
  legal: "https://us-legal-intel-api.usb2bintel.workers.dev",
  macro: "https://us-macro-intel-api.usb2bintel.workers.dev",
  science: "https://us-science-health-intel-api.usb2bintel.workers.dev",
  devOss: "https://us-dev-oss-intel-api.usb2bintel.workers.dev",
  geoClimate: "https://us-geo-climate-intel-api.usb2bintel.workers.dev",
  transportEnergy: "https://us-transport-energy-intel-api.usb2bintel.workers.dev",
  agriFoodCommerce: "https://us-agri-food-commerce-intel-api.usb2bintel.workers.dev",
  mcpGateway: "https://mcp-gateway.usb2bintel.workers.dev",
};

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export interface IntelResponse<T = unknown> {
  source?: string;
  count?: number;
  data?: T;
  [key: string]: unknown;
}

export class UsIntelError extends Error {
  readonly status: number;
  readonly url: string;
  readonly body?: string;
  constructor(message: string, status: number, url: string, body?: string) {
    super(message);
    this.name = "UsIntelError";
    this.status = status;
    this.url = url;
    this.body = body;
  }
}

export class UsIntelClient {
  private readonly timeoutMs: number;
  private readonly retries: number;
  private readonly retryDelayMs: number;
  private readonly headers: Record<string, string>;
  private readonly urls: Record<WorkerKey, string>;

  constructor(options: ClientOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.retries = options.retries ?? 2;
    this.retryDelayMs = options.retryDelayMs ?? 400;
    this.headers = {
      Accept: "application/json",
      ...(options.apiKey ? { "X-API-Key": options.apiKey } : {}),
      ...(options.headers ?? {}),
    };
    this.urls = { ...DEFAULT_BASE_URLS, ...(options.baseUrls ?? {}) };
  }

  async get<T = IntelResponse>(worker: WorkerKey, path: string, params?: QueryParams): Promise<T> {
    const base = this.urls[worker].replace(/\/$/, "");
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
      }
    }
    const url = qs.size > 0 ? `${base}${path}?${qs.toString()}` : `${base}${path}`;
    return this.request<T>(url, { method: "GET", headers: this.headers });
  }

  async mcpCall<T = unknown>(toolName: string, args: Record<string, unknown> = {}): Promise<T> {
    const url = `${this.urls.mcpGateway.replace(/\/$/, "")}/mcp`;
    const rpc = await this.request<{ result?: { content?: { text?: string }[]; isError?: boolean }; error?: { message: string } }>(url, {
      method: "POST",
      headers: { ...this.headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method: "tools/call",
        params: { name: toolName, arguments: args },
      }),
    });
    if (rpc.error) throw new UsIntelError(`MCP error: ${rpc.error.message}`, 400, url);
    const text = rpc.result?.content?.[0]?.text;
    if (!text) return rpc.result as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return text as T;
    }
  }

  private async request<T>(url: string, init: RequestInit): Promise<T> {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        const res = await fetch(url, {
          ...init,
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        if (res.ok) return (await res.json()) as T;
        const body = await res.text().catch(() => "");
        if ((res.status === 429 || res.status >= 500) && attempt < this.retries) {
          await new Promise((r) => setTimeout(r, this.retryDelayMs * (attempt + 1)));
          continue;
        }
        throw new UsIntelError(`HTTP ${res.status} for ${url}`, res.status, url, body.slice(0, 500));
      } catch (err) {
        lastErr = err;
        if (err instanceof UsIntelError && err.status < 500 && err.status !== 429) throw err;
        if (attempt < this.retries) {
          await new Promise((r) => setTimeout(r, this.retryDelayMs * (attempt + 1)));
          continue;
        }
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
  }

  readonly b2b = {
    formD: (p?: QueryParams) => this.get("b2b", "/v1/sec/form-d", p),
    sec8k: (p?: QueryParams) => this.get("b2b", "/v1/sec/8k", p),
    sec13f: (p?: QueryParams) => this.get("b2b", "/v1/sec/13f", p),
    contracts: (p?: QueryParams) => this.get("b2b", "/v1/usaspending/contracts", p),
    atsJobs: (p?: QueryParams) => this.get("b2b", "/v1/ats/jobs", p),
    fdaRecalls: (p?: QueryParams) => this.get("b2b", "/v1/fda/recalls", p),
    federalRegister: (p?: QueryParams) => this.get("b2b", "/v1/federal-register/documents", p),
    clinicalTrials: (p?: QueryParams) => this.get("b2b", "/v1/clinical-trials", p),
    form4Transactions: (p: { cik: string; accession: string; xmlUrl?: string }) =>
      this.get("b2b", "/v1/sec/form4-transactions", p),
    insiderTrades: (p?: QueryParams) => this.get("b2b", "/v1/sec/insider-trades", p),
  };

  readonly legal = {
    dojPressReleases: (p?: QueryParams) => this.get("legal", "/v1/doj/press-releases", p),
    cfpbComplaints: (p?: QueryParams) => this.get("legal", "/v1/cfpb/complaints", p),
    cpscRecalls: (p?: QueryParams) => this.get("legal", "/v1/cpsc/recalls", p),
    federalRegisterRules: (p?: QueryParams) => this.get("legal", "/v1/federal-register/rules", p),
    fdaEnforcement: (p?: QueryParams) => this.get("legal", "/v1/fda/enforcement", p),
  };

  readonly macro = {
    treasuryDebt: (p?: QueryParams) => this.get("macro", "/v1/treasury/debt", p),
    treasuryRates: (p?: QueryParams) => this.get("macro", "/v1/treasury/rates", p),
    fdicBanks: (p?: QueryParams) => this.get("macro", "/v1/fdic/banks", p),
    secCompanyFacts: (p?: QueryParams) => this.get("macro", "/v1/sec/company-facts", p),
    worldBankIndicators: (p?: QueryParams) => this.get("macro", "/v1/worldbank/indicators", p),
  };

  readonly science = {
    pubmed: (p?: QueryParams) => this.get("science", "/v1/pubmed/search", p),
    openAlex: (p?: QueryParams) => this.get("science", "/v1/openalex/works", p),
    clinicalTrials: (p?: QueryParams) => this.get("science", "/v1/clinical-trials/search", p),
    npiProviders: (p?: QueryParams) => this.get("science", "/v1/npi/providers", p),
    biorxiv: (p?: QueryParams) => this.get("science", "/v1/biorxiv/preprints", p),
  };

  readonly devOss = {
    nvdCves: (p?: QueryParams) => this.get("devOss", "/v1/nvd/cves", p),
    npmPackage: (p?: QueryParams) => this.get("devOss", "/v1/npm/package", p),
    pypiPackage: (p?: QueryParams) => this.get("devOss", "/v1/pypi/package", p),
    crates: (p?: QueryParams) => this.get("devOss", "/v1/crates/search", p),
    dockerHub: (p?: QueryParams) => this.get("devOss", "/v1/dockerhub/search", p),
  };

  readonly geoClimate = {
    nwsAlerts: (p?: QueryParams) => this.get("geoClimate", "/v1/nws/alerts", p),
    usgsEarthquakes: (p?: QueryParams) => this.get("geoClimate", "/v1/usgs/earthquakes", p),
    femaDisasters: (p?: QueryParams) => this.get("geoClimate", "/v1/fema/disasters", p),
    weatherForecast: (p?: QueryParams) => this.get("geoClimate", "/v1/weather/forecast", p),
    censusGeocode: (p?: QueryParams) => this.get("geoClimate", "/v1/census/geocode", p),
  };

  readonly transportEnergy = {
    nhtsaRecalls: (p?: QueryParams) => this.get("transportEnergy", "/v1/nhtsa/recalls", p),
    decodeVin: (p?: QueryParams) => this.get("transportEnergy", "/v1/nhtsa/vin", p),
    faaAirportStatus: (p?: QueryParams) => this.get("transportEnergy", "/v1/faa/airport-status", p),
    liveFlights: (p?: QueryParams) => this.get("transportEnergy", "/v1/opensky/flights", p),
    spaceWeather: (p?: QueryParams) => this.get("transportEnergy", "/v1/noaa/space-weather", p),
  };

  readonly agriFoodCommerce = {
    fdaFoodRecalls: (p?: QueryParams) => this.get("agriFoodCommerce", "/v1/fda/food-recalls", p),
    fdaFoodEvents: (p?: QueryParams) => this.get("agriFoodCommerce", "/v1/fda/food-events", p),
    fdaAnimalVetEvents: (p?: QueryParams) => this.get("agriFoodCommerce", "/v1/fda/animal-vet-events", p),
    foodBarcode: (p?: QueryParams) => this.get("agriFoodCommerce", "/v1/food/barcode", p),
    fxRates: (p?: QueryParams) => this.get("agriFoodCommerce", "/v1/fx/rates", p),
  };
}

export default UsIntelClient;

// ---------------------------------------------------------------------------
// v1.2.0: OpenAI + Anthropic tool-schema exporters (live tools/list from the gateway)
// ---------------------------------------------------------------------------

export interface McpToolDefinition {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  [key: string]: unknown;
}

/** OpenAI Chat Completions function-calling tool. */
export interface OpenAITool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

/** Anthropic Messages API tool. */
export interface AnthropicTool {
  name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

export interface ToolExportOptions extends ClientOptions {
  /** Override the gateway MCP endpoint (default: https://mcp-gateway.usb2bintel.workers.dev/mcp). */
  gatewayUrl?: string;
  fetchImpl?: typeof fetch;
}

export const DEFAULT_MCP_GATEWAY_URL = `${DEFAULT_BASE_URLS.mcpGateway}/mcp`;

function normalizeSchema(schema: Record<string, unknown> | undefined): Record<string, unknown> {
  const s: Record<string, unknown> = { ...(schema ?? {}) };
  if (s.type !== "object") s.type = "object";
  if (!s.properties || typeof s.properties !== "object") s.properties = {};
  // Provider APIs reject JSON Schema meta keywords they do not use.
  delete s.$schema;
  return s;
}

/** Fetch the live MCP `tools/list` from the 1-URL gateway. */
export async function fetchGatewayTools(options: ToolExportOptions = {}): Promise<McpToolDefinition[]> {
  const url = options.gatewayUrl ?? `${(options.baseUrls?.mcpGateway ?? DEFAULT_BASE_URLS.mcpGateway).replace(/\/$/, "")}/mcp`;
  const doFetch = options.fetchImpl ?? fetch;
  const retries = options.retries ?? 2;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await doFetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          ...(options.apiKey ? { "X-API-Key": options.apiKey } : {}),
          ...(options.headers ?? {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "tools/list" }),
        signal: AbortSignal.timeout(options.timeoutMs ?? 15_000),
      });
      if (!res.ok) throw new UsIntelError(`tools/list failed (HTTP ${res.status})`, res.status, url, await res.text());
      const text = await res.text();
      // Streamable HTTP may answer as SSE ("data: {...}").
      const jsonText = text.trimStart().startsWith("{")
        ? text
        : text.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("");
      const rpc = JSON.parse(jsonText) as { result?: { tools?: McpToolDefinition[] }; error?: { message?: string } };
      if (rpc.error) throw new UsIntelError(`MCP error: ${rpc.error.message ?? "unknown"}`, 400, url);
      const tools = rpc.result?.tools;
      if (!Array.isArray(tools)) throw new UsIntelError("tools/list returned no tools array", 502, url);
      return tools;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, (options.retryDelayMs ?? 400) * (attempt + 1)));
    }
  }
  throw lastErr;
}

export function toOpenAITools(tools: McpToolDefinition[]): OpenAITool[] {
  return tools.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description ?? "",
      parameters: normalizeSchema(t.inputSchema),
    },
  }));
}

export function toAnthropicTools(tools: McpToolDefinition[]): AnthropicTool[] {
  return tools.map((t) => ({
    name: t.name,
    description: t.description ?? "",
    input_schema: normalizeSchema(t.inputSchema),
  }));
}

/** Live OpenAI function-calling tools array (pass directly as `tools` to chat.completions.create). */
export async function exportOpenAITools(options: ToolExportOptions = {}): Promise<OpenAITool[]> {
  return toOpenAITools(await fetchGatewayTools(options));
}

/** Live Anthropic tools array (pass directly as `tools` to messages.create). */
export async function exportAnthropicTools(options: ToolExportOptions = {}): Promise<AnthropicTool[]> {
  return toAnthropicTools(await fetchGatewayTools(options));
}

// ---------------------------------------------------------------------------
// v1.2.1: dispatchToolCall - execute an OpenAI / Anthropic tool call via the gateway
// ---------------------------------------------------------------------------

/** Arguments as an object, or the raw JSON string OpenAI returns in `tool_call.function.arguments`. */
export type ToolCallArguments = Record<string, unknown> | string | null | undefined;

export interface DispatchOptions extends ClientOptions {
  /** Override the gateway MCP endpoint (default: https://mcp-gateway.usb2bintel.workers.dev/mcp). */
  gatewayUrl?: string;
}

function coerceToolArguments(args: ToolCallArguments): Record<string, unknown> {
  if (args === undefined || args === null || args === "") return {};
  let value: unknown = args;
  if (typeof args === "string") {
    try {
      value = JSON.parse(args);
    } catch {
      throw new UsIntelError("Tool call arguments are not valid JSON", 400, DEFAULT_MCP_GATEWAY_URL);
    }
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new UsIntelError("Tool call arguments must be a JSON object", 400, DEFAULT_MCP_GATEWAY_URL);
  }
  return value as Record<string, unknown>;
}

/**
 * Execute any tool exported by `exportOpenAITools()` / `exportAnthropicTools()` by calling
 * `tools/call` on the 1-URL MCP Gateway (https://mcp-gateway.usb2bintel.workers.dev/mcp).
 *
 * Accepts the tool name plus either a parsed arguments object (Anthropic `tool_use.input`)
 * or the JSON-string arguments OpenAI returns (`tool_call.function.arguments`).
 * Returns the parsed tool result (JSON when the tool returns JSON text).
 */
export async function dispatchToolCall<T = unknown>(
  name: string,
  args: ToolCallArguments = {},
  options: DispatchOptions = {},
): Promise<T> {
  if (typeof name !== "string" || !name.trim()) {
    throw new UsIntelError("dispatchToolCall requires a tool name", 400, DEFAULT_MCP_GATEWAY_URL);
  }
  const parsed = coerceToolArguments(args);
  const baseUrls = { ...(options.baseUrls ?? {}) };
  if (options.gatewayUrl) baseUrls.mcpGateway = options.gatewayUrl.replace(/\/mcp\/?$/, "");
  const client = new UsIntelClient({ ...options, baseUrls });
  return client.mcpCall<T>(name.trim(), parsed);
}
