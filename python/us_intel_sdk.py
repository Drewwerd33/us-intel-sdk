"""Zero-dependency Python 3 client for the US Public Data Intel API Suite (8 Cloudflare Workers + 1-URL MCP Gateway)."""

from __future__ import annotations

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional

DEFAULT_BASE_URLS: Dict[str, str] = {
    "b2b": "https://us-b2b-intel-api.usb2bintel.workers.dev",
    "legal": "https://us-legal-intel-api.usb2bintel.workers.dev",
    "macro": "https://us-macro-intel-api.usb2bintel.workers.dev",
    "science": "https://us-science-health-intel-api.usb2bintel.workers.dev",
    "devOss": "https://us-dev-oss-intel-api.usb2bintel.workers.dev",
    "geoClimate": "https://us-geo-climate-intel-api.usb2bintel.workers.dev",
    "transportEnergy": "https://us-transport-energy-intel-api.usb2bintel.workers.dev",
    "agriFoodCommerce": "https://us-agri-food-commerce-intel-api.usb2bintel.workers.dev",
    "mcpGateway": "https://mcp-gateway.usb2bintel.workers.dev",
}


class UsIntelError(RuntimeError):
    def __init__(self, message: str, status: int, url: str, body: str = "") -> None:
        super().__init__(message)
        self.status = status
        self.url = url
        self.body = body


class _Namespace:
    def __init__(self, client: "UsIntelClient", worker: str) -> None:
        self._client = client
        self._worker = worker

    def _get(self, path: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self._client.get(self._worker, path, params)


class _B2B(_Namespace):
    def form_d(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/sec/form-d", params)
    def sec_8k(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/sec/8k", params)
    def sec_13f(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/sec/13f", params)
    def contracts(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/usaspending/contracts", params)
    def ats_jobs(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/ats/jobs", params)
    def fda_recalls(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fda/recalls", params)
    def federal_register(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/federal-register/documents", params)
    def clinical_trials(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/clinical-trials", params)
    def form4_transactions(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/sec/form4-transactions", params)
    def insider_trades(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/sec/insider-trades", params)


class _Legal(_Namespace):
    def doj_press_releases(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/doj/press-releases", params)
    def cfpb_complaints(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/cfpb/complaints", params)
    def cpsc_recalls(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/cpsc/recalls", params)
    def federal_register_rules(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/federal-register/rules", params)
    def fda_enforcement(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fda/enforcement", params)


class _Macro(_Namespace):
    def treasury_debt(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/treasury/debt", params)
    def treasury_rates(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/treasury/rates", params)
    def fdic_banks(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fdic/banks", params)
    def sec_company_facts(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/sec/company-facts", params)
    def worldbank_indicators(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/worldbank/indicators", params)


class _Science(_Namespace):
    def pubmed(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/pubmed/search", params)
    def openalex(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/openalex/works", params)
    def clinical_trials(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/clinical-trials/search", params)
    def npi_providers(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/npi/providers", params)
    def biorxiv(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/biorxiv/preprints", params)


class _DevOss(_Namespace):
    def nvd_cves(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/nvd/cves", params)
    def npm_package(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/npm/package", params)
    def pypi_package(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/pypi/package", params)
    def crates(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/crates/search", params)
    def dockerhub(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/dockerhub/search", params)


class _GeoClimate(_Namespace):
    def nws_alerts(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/nws/alerts", params)
    def usgs_earthquakes(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/usgs/earthquakes", params)
    def fema_disasters(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fema/disasters", params)
    def weather_forecast(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/weather/forecast", params)
    def census_geocode(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/census/geocode", params)


class _TransportEnergy(_Namespace):
    def nhtsa_recalls(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/nhtsa/recalls", params)
    def decode_vin(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/nhtsa/vin", params)
    def faa_airport_status(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/faa/airport-status", params)
    def live_flights(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/opensky/flights", params)
    def space_weather(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/noaa/space-weather", params)


class _AgriFoodCommerce(_Namespace):
    def fda_food_recalls(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fda/food-recalls", params)
    def fda_food_events(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fda/food-events", params)
    def fda_animal_vet_events(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fda/animal-vet-events", params)
    def food_barcode(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/food/barcode", params)
    def fx_rates(self, **params: Any) -> Dict[str, Any]: return self._get("/v1/fx/rates", params)


class UsIntelClient:
    def __init__(
        self,
        timeout: float = 15.0,
        retries: int = 2,
        retry_delay: float = 0.4,
        api_key: Optional[str] = None,
        base_urls: Optional[Dict[str, str]] = None,
    ) -> None:
        self.timeout = timeout
        self.retries = retries
        self.retry_delay = retry_delay
        self.headers = {
            "Accept": "application/json",
            "User-Agent": "us-intel-sdk-python/1.1.0",
        }
        if api_key:
            self.headers["X-API-Key"] = api_key
        self.urls = {**DEFAULT_BASE_URLS, **(base_urls or {})}

        self.b2b = _B2B(self, "b2b")
        self.legal = _Legal(self, "legal")
        self.macro = _Macro(self, "macro")
        self.science = _Science(self, "science")
        self.dev_oss = _DevOss(self, "devOss")
        self.geo_climate = _GeoClimate(self, "geoClimate")
        self.transport_energy = _TransportEnergy(self, "transportEnergy")
        self.agri_food_commerce = _AgriFoodCommerce(self, "agriFoodCommerce")

    def get(self, worker: str, path: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        base = self.urls[worker].rstrip("/")
        clean = {k: str(v) for k, v in (params or {}).items() if v is not None and v != ""}
        qs = urllib.parse.urlencode(clean)
        url = f"{base}{path}?{qs}" if qs else f"{base}{path}"
        return self._request(url, method="GET")

    def mcp_call(self, tool_name: str, arguments: Optional[Dict[str, Any]] = None) -> Any:
        url = f"{self.urls['mcpGateway'].rstrip('/')}/mcp"
        payload = json.dumps({
            "jsonrpc": "2.0",
            "id": int(time.time() * 1000),
            "method": "tools/call",
            "params": {"name": tool_name, "arguments": arguments or {}},
        }).encode("utf-8")
        rpc = self._request(url, method="POST", data=payload, extra_headers={"Content-Type": "application/json"})
        if "error" in rpc:
            raise UsIntelError(f"MCP error: {rpc['error']}", 400, url)
        content = rpc.get("result", {}).get("content", [])
        if content and isinstance(content[0], dict) and "text" in content[0]:
            try:
                return json.loads(content[0]["text"])
            except json.JSONDecodeError:
                return content[0]["text"]
        return rpc.get("result")

    def _request(
        self,
        url: str,
        method: str = "GET",
        data: Optional[bytes] = None,
        extra_headers: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        headers = {**self.headers, **(extra_headers or {})}
        last_err: Optional[Exception] = None
        for attempt in range(self.retries + 1):
            req = urllib.request.Request(url, data=data, headers=headers, method=method)
            try:
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    return json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as err:
                body = err.read().decode("utf-8", errors="replace")[:500]
                if err.code in (429, 500, 502, 503, 504) and attempt < self.retries:
                    time.sleep(self.retry_delay * (attempt + 1))
                    continue
                raise UsIntelError(f"HTTP {err.code} for {url}", err.code, url, body) from err
            except Exception as err:
                last_err = err
                if attempt < self.retries:
                    time.sleep(self.retry_delay * (attempt + 1))
                    continue
        raise last_err if last_err else RuntimeError(f"Request failed: {url}")


# ---------------------------------------------------------------------------
# v1.2.0: OpenAI + Anthropic tool-schema exporters (live tools/list from the gateway)
# ---------------------------------------------------------------------------

DEFAULT_MCP_GATEWAY_URL = DEFAULT_BASE_URLS["mcpGateway"] + "/mcp"


def _normalize_schema(schema: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    s: Dict[str, Any] = dict(schema or {})
    if s.get("type") != "object":
        s["type"] = "object"
    if not isinstance(s.get("properties"), dict):
        s["properties"] = {}
    s.pop("$schema", None)
    return s


def fetch_gateway_tools(
    gateway_url: Optional[str] = None,
    timeout: float = 15.0,
    retries: int = 2,
    api_key: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Fetch the live MCP ``tools/list`` from the 1-URL gateway."""
    url = gateway_url or DEFAULT_MCP_GATEWAY_URL
    payload = json.dumps({"jsonrpc": "2.0", "id": int(time.time() * 1000), "method": "tools/list"}).encode("utf-8")
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "User-Agent": "us-intel-sdk-python/1.2.0",
    }
    if api_key:
        headers["X-API-Key"] = api_key
    last_err: Optional[Exception] = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                text = resp.read().decode("utf-8")
            if not text.lstrip().startswith("{"):
                text = "".join(l[5:].strip() for l in text.splitlines() if l.startswith("data:"))
            rpc = json.loads(text)
            if "error" in rpc:
                raise UsIntelError(f"MCP error: {rpc['error']}", 400, url)
            tools = rpc.get("result", {}).get("tools")
            if not isinstance(tools, list):
                raise UsIntelError("tools/list returned no tools array", 502, url)
            return tools
        except urllib.error.HTTPError as e:
            last_err = UsIntelError(f"tools/list failed (HTTP {e.code})", e.code, url)
        except Exception as e:  # noqa: BLE001 - retried below
            last_err = e
        if attempt < retries:
            time.sleep(0.4 * (attempt + 1))
    assert last_err is not None
    raise last_err


def to_openai_tools(tools: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [
        {
            "type": "function",
            "function": {
                "name": t["name"],
                "description": t.get("description") or "",
                "parameters": _normalize_schema(t.get("inputSchema")),
            },
        }
        for t in tools
    ]


def to_anthropic_tools(tools: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [
        {
            "name": t["name"],
            "description": t.get("description") or "",
            "input_schema": _normalize_schema(t.get("inputSchema")),
        }
        for t in tools
    ]


def export_openai_tools(gateway_url: Optional[str] = None, **kwargs: Any) -> List[Dict[str, Any]]:
    """Live OpenAI function-calling ``tools`` array (Chat Completions format)."""
    return to_openai_tools(fetch_gateway_tools(gateway_url, **kwargs))


def export_anthropic_tools(gateway_url: Optional[str] = None, **kwargs: Any) -> List[Dict[str, Any]]:
    """Live Anthropic Messages API ``tools`` array."""
    return to_anthropic_tools(fetch_gateway_tools(gateway_url, **kwargs))


# camelCase aliases matching the TypeScript SDK names
exportOpenAITools = export_openai_tools
exportAnthropicTools = export_anthropic_tools


# ---------------------------------------------------------------------------
# v1.2.1: dispatch_tool_call - execute an OpenAI / Anthropic tool call via the gateway
# ---------------------------------------------------------------------------

def _coerce_tool_arguments(args: Any) -> Dict[str, Any]:
    """Accept a dict, or the raw JSON string OpenAI returns in tool_call.function.arguments."""
    if args is None or args == "":
        return {}
    value = args
    if isinstance(args, (str, bytes)):
        try:
            value = json.loads(args)
        except ValueError as err:
            raise UsIntelError("Tool call arguments are not valid JSON", 400, DEFAULT_MCP_GATEWAY_URL) from err
    if not isinstance(value, dict):
        raise UsIntelError("Tool call arguments must be a JSON object", 400, DEFAULT_MCP_GATEWAY_URL)
    return value


def dispatch_tool_call(
    name: str,
    args: Any = None,
    gateway_url: Optional[str] = None,
    **kwargs: Any,
) -> Any:
    """Execute any tool exported by export_openai_tools() / export_anthropic_tools().

    Calls ``tools/call`` on the 1-URL MCP Gateway
    (https://mcp-gateway.usb2bintel.workers.dev/mcp). ``args`` may be a dict
    (Anthropic ``tool_use.input``) or the JSON string OpenAI returns in
    ``tool_call.function.arguments``. Returns the parsed tool result.
    """
    if not isinstance(name, str) or not name.strip():
        raise UsIntelError("dispatch_tool_call requires a tool name", 400, DEFAULT_MCP_GATEWAY_URL)
    parsed = _coerce_tool_arguments(args)
    if gateway_url:
        base_urls = dict(kwargs.pop("base_urls", None) or {})
        base_urls["mcpGateway"] = re.sub(r"/mcp/?$", "", gateway_url)
        kwargs["base_urls"] = base_urls
    return UsIntelClient(**kwargs).mcp_call(name.strip(), parsed)


dispatchToolCall = dispatch_tool_call
