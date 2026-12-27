import assert from "node:assert/strict";
import { exportOpenAITools, exportAnthropicTools, fetchGatewayTools } from "./index.ts";

const mcp = await fetchGatewayTools({ timeoutMs: 20_000 });
const openai = await exportOpenAITools({ timeoutMs: 20_000 });
const anthropic = await exportAnthropicTools({ timeoutMs: 20_000 });
assert.equal(mcp.length, 45, `expected 45 gateway tools, got ${mcp.length}`);
assert.equal(openai.length, mcp.length);
assert.equal(anthropic.length, mcp.length);
const names = new Set(mcp.map((t) => t.name));
for (const t of openai) {
  assert.equal(t.type, "function");
  assert.ok(names.has(t.function.name));
  assert.equal(typeof t.function.description, "string");
  assert.equal(t.function.parameters.type, "object");
  assert.equal(typeof t.function.parameters.properties, "object");
  assert.match(t.function.name, /^[a-zA-Z0-9_-]{1,64}$/);
}
for (const t of anthropic) {
  assert.ok(names.has(t.name));
  assert.equal(t.input_schema.type, "object");
  assert.equal(typeof t.input_schema.properties, "object");
  assert.match(t.name, /^[a-zA-Z0-9_-]{1,64}$/);
}
console.log(`PASS [TS] exportOpenAITools: ${openai.length} tools; sample=${JSON.stringify(openai.find((t) => t.function.name === "get_fx_rates")).slice(0, 160)}`);
console.log(`PASS [TS] exportAnthropicTools: ${anthropic.length} tools`);
