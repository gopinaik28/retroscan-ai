"""
RetroScan AI — Maintenance Cost Estimator
==========================================
Calculates how much it will cost NHAI to repaint a road stretch.

The formula is simple:
  Area (sq.m) = road length × marking width
  Total cost (₹) = area × cost per sq.m

This module also assigns a priority level based on cost and urgency,
which determines how the result appears in the NHAI maintenance queue.
"""


# Cost per sq.m thresholds for priority classification
PRIORITY_THRESHOLDS = {
    "CRITICAL": 100_000,   # More than ₹1 lakh
    "HIGH": 50_000,        # ₹50,000–₹1 lakh
    "MEDIUM": 25_000,      # ₹25,000–₹50,000
    # Below ₹25,000 = LOW
}


def estimate_cost(
    road_length_km: float,
    cost_per_sqm: float,
    marking_width_m: float = 0.1,
    lane_score: float = None,
) -> dict:
    """
    Calculate total repaint cost for a road stretch.

    Parameters:
    - road_length_km: length of the road section in kilometres
    - cost_per_sqm: NHAI-contracted cost per square metre — ALWAYS passed by caller, no default
    - marking_width_m: width of the lane marking in metres (default 0.1m = 10 cm)
    - lane_score: optional visibility score — used to potentially elevate priority

    Returns a dictionary with area, total cost, and priority level.
    """
    # Convert km to metres for the area calculation
    road_length_m = road_length_km * 1000

    # Standard road has 2 edges × 2 sides × lane markings
    # We assume both directions of the highway are included
    area = road_length_m * marking_width_m * 2  # 2 = both sides of the road

    total_cost = area * cost_per_sqm

    # Determine priority level based on cost and visibility score
    priority = _determine_priority(total_cost, lane_score)

    return {
        "road_length_km": road_length_km,
        "road_length_m": road_length_m,
        "marking_width_m": marking_width_m,
        "area": round(area, 1),
        "cost_per_sqm": cost_per_sqm,
        "total_cost": round(total_cost, 0),
        "priority_level": priority,
        "calculation_breakdown": {
            "step_1": f"{road_length_km} km × 1000 = {road_length_m:.0f} m road length",
            "step_2": f"{road_length_m:.0f} m × {marking_width_m} m width × 2 sides = {area:.1f} sq.m",
            "step_3": f"{area:.1f} sq.m × ₹{cost_per_sqm}/sq.m = ₹{total_cost:,.0f}",
        }
    }


def _determine_priority(total_cost: float, lane_score: float = None) -> str:
    """
    Assign maintenance priority.

    Priority is primarily based on cost (which reflects road length and condition),
    but can be escalated to CRITICAL if the lane visibility score is very low.
    """
    # Visibility score can override cost-based priority
    if lane_score is not None and lane_score < 30:
        return "CRITICAL"

    if total_cost >= PRIORITY_THRESHOLDS["CRITICAL"]:
        return "CRITICAL"
    elif total_cost >= PRIORITY_THRESHOLDS["HIGH"]:
        return "HIGH"
    elif total_cost >= PRIORITY_THRESHOLDS["MEDIUM"]:
        return "MEDIUM"
    else:
        return "LOW"
