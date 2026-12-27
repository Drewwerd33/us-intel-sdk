"""Live zero-dependency Python 3 smoke tests across all 8 Workers + 1-URL MCP Gateway."""

from us_intel_sdk import UsIntelClient


def main() -> None:
    print("Running Python 3 zero-dependency live smoke tests across all 8 Workers + MCP Gateway...")
    client = UsIntelClient(timeout=20.0, retries=2)
    checks = [
        ("b2b", lambda: client.b2b.federal_register(q="artificial intelligence", limit=1)),
        ("legal", lambda: client.legal.cpsc_recalls(limit=1)),
        ("macro", lambda: client.macro.treasury_debt(limit=1)),
        ("science", lambda: client.science.openalex(query="CRISPR", limit=1)),
        ("dev_oss", lambda: client.dev_oss.pypi_package(name="requests")),
        ("geo_climate", lambda: client.geo_climate.usgs_earthquakes(minmagnitude=4.5, days=7, limit=1)),
        ("transport_energy", lambda: client.transport_energy.decode_vin(vin="1HGCM82633A004352")),
        ("agri_food_commerce", lambda: client.agri_food_commerce.fx_rates(base="USD", symbols="EUR,GBP", amount=100)),
        ("mcp_gateway", lambda: client.mcp_call("get_faa_airport_status", {"limit": 3})),
    ]
    for name, fn in checks:
        res = fn()
        assert isinstance(res, dict), f"{name} returned {type(res)}"
        print(f"PASS [PY]: {name} (keys={','.join(list(res.keys())[:5])})")
    print("\nALL 9 PYTHON SDK LIVE SMOKE TESTS PASSED!")


if __name__ == "__main__":
    main()
