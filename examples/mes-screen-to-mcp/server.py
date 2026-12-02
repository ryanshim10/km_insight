"""Local STDIO lesson using fictional fixtures; no login, MES API, or database."""

from typing import Annotated, Any

from fastmcp import FastMCP
from fastmcp.exceptions import ToolError
from pydantic import Field

mcp = FastMCP("Manufacturing alarm demo")

# A fixed teaching context, NOT an authenticated user or production policy.
# Neither the subject nor allowed_plants is an MCP tool argument.
DEMO_CONTEXT = {
    "subject": "demo-maintainer",
    "allowed_plants": frozenset({"P1"}),
}
FIXTURE_AS_OF = "2026-12-02T09:00:00+09:00"
OPEN_STATUSES = {"OPEN"}


def alarm(alarm_id, plant_id, equipment_id, severity, status, occurred_at):
    return dict(alarm_id=alarm_id, plant_id=plant_id,
                equipment_id=equipment_id, severity=severity,
                status=status, occurred_at=occurred_at)


DEMO_ALARMS = [
    alarm("A101", "P1", "EQ-01", "HIGH", "OPEN", "2026-01-15T09:00:00+09:00"),
    alarm("A102", "P1", "EQ-01", "CRITICAL", "OPEN", "2026-12-01T08:00:00+09:00"),
    alarm("A103", "P1", "EQ-02", "HIGH", "OPEN", "2026-12-01T10:00:00+09:00"),
    alarm("A104", "P1", "EQ-03", "CRITICAL", "OPEN", "2026-12-02T08:00:00+09:00"),
    alarm("A105", "P1", "EQ-04", "HIGH", "CLOSED", "2026-12-01T12:00:00+09:00"),
    alarm("A106", "P1", "EQ-05", "MEDIUM", "OPEN", "2026-12-01T13:00:00+09:00"),
    alarm("A107", "P1", "EQ-06", "CRITICAL", "OPEN", "2026-12-01T14:00:00+09:00"),
    alarm("A108", "P1", "EQ-07", "HIGH", "OPEN", "2026-12-01T15:00:00+09:00"),
    alarm("A109", "P1", "EQ-09", "CRITICAL", "RESOLVED", "2026-12-01T16:00:00+09:00"),
    alarm("A201", "P2", "EQ-08", "CRITICAL", "OPEN", "2026-12-01T17:00:00+09:00"),
    # Reused alarm ID in another plant: its order must not suppress P1/A103.
    alarm("A103", "P2", "EQ-10", "HIGH", "OPEN", "2026-12-01T18:00:00+09:00"),
]
DEMO_WORK_ORDERS = [
    {"work_order_id": "WO-1", "plant_id": "P1", "alarm_id": "A102", "status": "OPEN"},
    {"work_order_id": "WO-2", "plant_id": "P1", "alarm_id": "A107", "status": "CANCELLED"},
    {"work_order_id": "WO-3", "plant_id": "P1", "alarm_id": "A108", "status": "COMPLETED"},
    {"work_order_id": "WO-4", "plant_id": "P2", "alarm_id": "A103", "status": "OPEN"},
]


def read_mes_fixture(plant_id: str):
    """Adapter seam: fictional data only; replace with an authorized MES API."""
    alarms = [dict(row) for row in DEMO_ALARMS if row["plant_id"] == plant_id]
    alarm_ids = {row["alarm_id"] for row in alarms}
    orders = [dict(row) for row in DEMO_WORK_ORDERS
              if row["plant_id"] == plant_id and row["alarm_id"] in alarm_ids]
    return alarms, orders


@mcp.tool(annotations={"readOnlyHint": True})
def list_high_risk_alarms_without_work_orders(
    plant_id: str = "P1",
    max_rows: Annotated[int, Field(ge=1, le=100)] = 50,
) -> dict[str, Any]:
    """List a permitted plant's open HIGH/CRITICAL alarms with no linked work order.

    Local fictional demo only. Includes old unresolved alarms. An order in ANY
    status, including CANCELLED/COMPLETED, means the alarm is excluded.
    """
    allowed_plants = DEMO_CONTEXT["allowed_plants"]
    if plant_id not in allowed_plants:
        raise ToolError("Forbidden plant: the fixed demo context permits P1 only.")

    alarms, orders = read_mes_fixture(plant_id)
    linked_alarm_keys = {(order["plant_id"], order["alarm_id"]) for order in orders}
    rows = [row for row in alarms
            if row["plant_id"] in allowed_plants
            and row["severity"] in {"HIGH", "CRITICAL"}
            and row["status"] in OPEN_STATUSES
            and (row["plant_id"], row["alarm_id"]) not in linked_alarm_keys]
    rows.sort(key=lambda row: (
        {"CRITICAL": 0, "HIGH": 1}[row["severity"]],
        row["occurred_at"], row["alarm_id"],
    ))
    items = rows[:max_rows]
    return {
        "items": items,
        "returned_count": len(items),
        "has_more": len(rows) > max_rows,
        "source": "demo_fixture",
        "applied_scope": [plant_id],
        "as_of": FIXTURE_AS_OF,
    }


if __name__ == "__main__":
    mcp.run(transport="stdio", show_banner=False)
