import assert from "node:assert/strict";
import { UsIntelClient } from "./index.ts";

const client = new UsIntelClient({ timeoutMs: 20_000, retries: 2 });

async function run() {
  const fx = await client.agriFoodCommerce.fxRates({ base: "USD", symbols: "EUR,GBP", amount: 100 });
if (!fx.ok || !fx.data) throw new Error("agriFoodCommerce.fxRates failed");
console.log("PASS agriFoodCommerce.fxRates");
console.log("Running TypeScript zero-dependency live smoke tests across all 7 Workers + MCP Gateway...");
  const [b2b, legal, macro, science, devOss, geo, transport, mcp] = await Promise.all([
    client.b2b.federalRegister({ q: "artificial intelligence", limit: 1 }),
    client.legal.cpscRecalls({ limit: 1 }),
    client.macro.treasuryDebt({ limit: 1 }),
    client.science.openAlex({ query: "CRISPR", limit: 1 }),
    client.devOss.npmPackage({ name: "typescript" }),
    client.geoClimate.usgsEarthquakes({ minmagnitude: 4.5, days: 7, limit: 1 }),
    client.transportEnergy.decodeVin({ vin: "1HGCM82633A004352" }),
    client.mcpCall<{ count?: number }>("get_space_weather", { limit: 2 }),
  ]);

  for (const [name, res] of [
    ["b2b", b2b],
    ["legal", legal],
    ["macro", macro],
    ["science", science],
    ["devOss", devOss],
    ["geoClimate", geo],
    ["transportEnergy", transport],
    ["mcpGateway", mcp],
  ] as const) {
    assert.ok(res && typeof res === "object", `${name} returned non-object`);
    console.log(`PASS [TS]: ${name} (keys=${Object.keys(res).slice(0, 5).join(",")})`);
  }
  console.log("\nALL 8 TYPESCRIPT SDK LIVE SMOKE TESTS PASSED!");
}

run().catch((err) => {
  console.error("TS SMOKE FAILED:", err);
  process.exit(1);
});
