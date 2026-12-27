"""Live smoke test for dispatch_tool_call (v1.2.1)."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from us_intel_sdk import dispatch_tool_call, dispatchToolCall, UsIntelError  # noqa: E402


def main() -> None:
    vin = dispatch_tool_call("decode_vin", '{"vin": "1HGCM82633A004352"}')  # OpenAI-style JSON string
    assert isinstance(vin, dict), f"decode_vin returned {type(vin)}"
    print(f"PASS [PY] dispatch_tool_call decode_vin (OpenAI string args) keys={','.join(list(vin)[:5])}")

    fx = dispatch_tool_call("get_fx_rates", {"base": "USD", "symbols": "EUR,GBP", "amount": 100})  # Anthropic-style dict
    assert isinstance(fx, dict), f"get_fx_rates returned {type(fx)}"
    print(f"PASS [PY] dispatch_tool_call get_fx_rates (Anthropic dict args) keys={','.join(list(fx)[:5])}")

    debt = dispatch_tool_call("get_treasury_debt")
    assert isinstance(debt, dict), f"get_treasury_debt returned {type(debt)}"
    print(f"PASS [PY] dispatch_tool_call get_treasury_debt (no args) keys={','.join(list(debt)[:5])}")

    quakes = dispatch_tool_call(
        "search_usgs_earthquakes", {"minmagnitude": 4.5, "days": 7, "limit": 1},
        gateway_url="https://mcp-gateway.usb2bintel.workers.dev/mcp",
    )
    assert isinstance(quakes, dict), f"search_usgs_earthquakes returned {type(quakes)}"
    print(f"PASS [PY] dispatch_tool_call search_usgs_earthquakes (explicit gateway_url) keys={','.join(list(quakes)[:5])}")

    assert dispatchToolCall is dispatch_tool_call
    for bad_name, bad_args in (("get_fx_rates", "{not json"), ("get_fx_rates", "[1,2]"), ("", {})):
        try:
            dispatch_tool_call(bad_name, bad_args)
        except UsIntelError:
            continue
        raise AssertionError(f"expected UsIntelError for {bad_name!r} {bad_args!r}")
    print("PASS [PY] dispatch_tool_call rejects invalid JSON / non-object args / empty name")
    print("\nALL 5 PYTHON dispatch_tool_call CHECKS PASSED (4 live across 4 backing Workers)!")


if __name__ == "__main__":
    main()
