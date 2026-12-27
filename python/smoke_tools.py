"""Live smoke test for OpenAI / Anthropic tool-schema exporters (v1.2.0)."""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from us_intel_sdk import export_openai_tools, export_anthropic_tools, fetch_gateway_tools, exportOpenAITools  # noqa: E402

mcp = fetch_gateway_tools(timeout=20.0)
oai = export_openai_tools(timeout=20.0)
ant = export_anthropic_tools(timeout=20.0)
assert len(mcp) == 45, f"expected 45 gateway tools, got {len(mcp)}"
assert len(oai) == len(ant) == len(mcp)
names = {t["name"] for t in mcp}
for t in oai:
    assert t["type"] == "function"
    assert t["function"]["name"] in names
    assert t["function"]["parameters"]["type"] == "object"
    assert isinstance(t["function"]["parameters"]["properties"], dict)
    assert re.fullmatch(r"[a-zA-Z0-9_-]{1,64}", t["function"]["name"])
for t in ant:
    assert t["name"] in names
    assert t["input_schema"]["type"] == "object"
    assert isinstance(t["input_schema"]["properties"], dict)
assert exportOpenAITools is export_openai_tools
json.dumps(oai); json.dumps(ant)
print(f"PASS [PY] export_openai_tools: {len(oai)} tools")
print(f"PASS [PY] export_anthropic_tools: {len(ant)} tools")
