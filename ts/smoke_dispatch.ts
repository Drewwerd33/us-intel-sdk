import assert from "node:assert/strict";
import { dispatchToolCall, UsIntelError } from "./index.ts";

async function run() {
  // 1. transport/energy worker, OpenAI-style JSON-string arguments
  const vin = await dispatchToolCall<Record<string, unknown>>("decode_vin", JSON.stringify({ vin: "1HGCM82633A004352" }));
  assert.ok(vin && typeof vin === "object", "decode_vin returned non-object");
  console.log(`PASS [TS] dispatchToolCall decode_vin (OpenAI string args) keys=${Object.keys(vin).slice(0, 5).join(",")}`);

  // 2. agri/food/commerce worker, Anthropic-style object arguments
  const fx = await dispatchToolCall<Record<string, unknown>>("get_fx_rates", { base: "USD", symbols: "EUR,GBP", amount: 100 });
  assert.ok(fx && typeof fx === "object", "get_fx_rates returned non-object");
  console.log(`PASS [TS] dispatchToolCall get_fx_rates (Anthropic object args) keys=${Object.keys(fx).slice(0, 5).join(",")}`);

  // 3. macro worker, no arguments
  const debt = await dispatchToolCall<Record<string, unknown>>("get_treasury_debt");
  assert.ok(debt && typeof debt === "object", "get_treasury_debt returned non-object");
  console.log(`PASS [TS] dispatchToolCall get_treasury_debt (no args) keys=${Object.keys(debt).slice(0, 5).join(",")}`);

  // 4. geo/climate worker via explicit gatewayUrl
  const quakes = await dispatchToolCall<Record<string, unknown>>(
    "search_usgs_earthquakes",
    { minmagnitude: 4.5, days: 7, limit: 1 },
    { gatewayUrl: "https://mcp-gateway.usb2bintel.workers.dev/mcp" },
  );
  assert.ok(quakes && typeof quakes === "object", "search_usgs_earthquakes returned non-object");
  console.log(`PASS [TS] dispatchToolCall search_usgs_earthquakes (explicit gatewayUrl) keys=${Object.keys(quakes).slice(0, 5).join(",")}`);

  // 5. invalid argument payloads are rejected locally
  await assert.rejects(() => dispatchToolCall("get_fx_rates", "{not json"), UsIntelError);
  await assert.rejects(() => dispatchToolCall("get_fx_rates", "[1,2]"), UsIntelError);
  await assert.rejects(() => dispatchToolCall("", {}), UsIntelError);
  console.log("PASS [TS] dispatchToolCall rejects invalid JSON / non-object args / empty name");

  console.log("\nALL 5 TYPESCRIPT dispatchToolCall CHECKS PASSED (4 live across 4 backing Workers)!");
}

run().catch((err) => {
  console.error("TS DISPATCH SMOKE FAILED:", err);
  process.exit(1);
});
