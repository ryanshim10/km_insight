"""Discover and call the local fixture server over STDIO; no LLM is required."""

import asyncio
import json
from pathlib import Path

from fastmcp import Client


async def main():
    # A trusted, fixed local file path; never take this path from model input.
    server_path = Path(__file__).resolve().with_name("server.py")
    async with Client(server_path) as client:
        tools = await client.list_tools()
        print("Tools:", [tool.name for tool in tools])
        result = await client.call_tool(
            "list_high_risk_alarms_without_work_orders",
            {"plant_id": "P1", "max_rows": 50},
        )
        print(json.dumps(result.data, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
