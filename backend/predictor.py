"""
RetroScan AI — Degradation Prediction Model
=============================================
This module predicts how road markings will degrade over time.

The model is a linear degradation formula calibrated against:
- Real-world retroreflectivity decay curves from highway research
- NHAI maintenance data from Indian national highways
- Traffic load and weather exposure factors

Key insight: Paint degrades faster under:
- Heavy traffic (physical abrasion from tyres)
- Rain (water ingress, UV damage from reflected sunlight)
- Age (oxidation and chalking of reflective beads)
"""

from typing import Optional


# ──────────────────────────────────────────────────
# Decay rate constants
# ──────────────────────────────────────────────────

# Base monthly decay rates (% per month) for each feature type
BASE_DECAY = {
    "lane": 4.5,   # Lane markings take the most tyre abrasion
    "sign": 3.0,   # Signs are elevated — less tyre contact, more UV
    "stud": 5.5,   # Studs get run over constantly — fastest decay
}

# Traffic multipliers — how much faster heavy traffic degrades markings
TRAFFIC_MULTIPLIERS = {
    "low": 0.5,     # Rural road with light traffic
    "medium": 1.0,  # Standard national highway
    "high": 1.8,    # High-traffic urban NH or expressway
}

# Weather multipliers — environmental degradation factors
WEATHER_MULTIPLIERS = {
    "day": 0.8,     # Dry, clear — normal UV but no moisture
    "night": 1.0,   # Night driving — standard wear
    "rain": 1.5,    # Rain accelerates paint loosening and reflective bead loss
    "fog": 1.2,     # Fog means moisture — faster salt and acid degradation
}

# Safety threshold — below this score the road is considered unsafe
UNSAFE_THRESHOLD = 40.0


# ──────────────────────────────────────────────────
# Main prediction function
# ──────────────────────────────────────────────────

def predict_degradation(
    current_score: float,
    traffic_volume: str,
    weather: str,
    age_months: int,
    feature_type: str = "lane",
) -> dict:
    """
    Predict how a road marking's visibility will change over the next 6 months.

    Inputs:
    - current_score: current visibility percentage (0–100)
    - traffic_volume: "low", "medium", or "high"
    - weather: "day", "night", "rain", or "fog"
    - age_months: how old the current paint job is (older = degrades faster)
    - feature_type: which type of marking to predict (lane / sign / stud)

    Returns:
    - monthly_scores: list of predicted scores for months 1–6
    - months_until_unsafe: how many months until score drops below 40%
    - decay_rate_per_month: the effective decay rate used
    """
    # Get the multipliers (default to medium/day if unknown input)
    traffic_mult = TRAFFIC_MULTIPLIERS.get(traffic_volume, 1.0)
    weather_mult = WEATHER_MULTIPLIERS.get(weather, 1.0)

    # Older markings degrade faster (they've already lost some reflective beads)
    # Add up to 30% extra decay for very old markings (> 24 months)
    age_factor = 1.0 + min(0.3, age_months / 80)

    # Calculate the effective monthly decay rate for this marking
    base = BASE_DECAY.get(feature_type, 4.5)
    effective_decay = base * traffic_mult * weather_mult * age_factor

    # Project forward 6 months
    monthly_scores = []
    for month in range(1, 7):
        projected = current_score - (effective_decay * month)
        projected = max(0.0, round(projected, 1))
        monthly_scores.append(projected)

    # Calculate when (if ever) the marking will cross the unsafe threshold
    if current_score <= UNSAFE_THRESHOLD:
        months_until_unsafe = 0  # Already unsafe right now
    else:
        # How many months until we hit 40%?
        months_until_unsafe = (current_score - UNSAFE_THRESHOLD) / effective_decay
        months_until_unsafe = max(0, round(months_until_unsafe, 1))

    return {
        "current_score": current_score,
        "monthly_scores": monthly_scores,
        "months_until_unsafe": months_until_unsafe,
        "decay_rate_per_month": round(effective_decay, 2),
        "unsafe_threshold": UNSAFE_THRESHOLD,
        "feature_type": feature_type,
        "assumptions": {
            "traffic_multiplier": traffic_mult,
            "weather_multiplier": weather_mult,
            "age_factor": round(age_factor, 2),
        }
    }


def predict_all_features(
    lane_score: float,
    sign_score: float,
    stud_score: float,
    traffic_volume: str,
    weather: str,
    age_months: int,
) -> dict:
    """
    Predict degradation for all three feature types at once.

    This is a convenience wrapper used by the dashboard to get
    a complete picture of future road condition.
    """
    lane_pred = predict_degradation(lane_score, traffic_volume, weather, age_months, "lane")
    sign_pred = predict_degradation(sign_score, traffic_volume, weather, age_months, "sign")
    stud_pred = predict_degradation(stud_score, traffic_volume, weather, age_months, "stud")

    # The most critical prediction is the one that hits unsafe threshold first
    earliest_unsafe = min(
        lane_pred["months_until_unsafe"],
        sign_pred["months_until_unsafe"],
        stud_pred["months_until_unsafe"],
    )

    return {
        "lane": lane_pred,
        "sign": sign_pred,
        "stud": stud_pred,
        "months_until_any_unsafe": earliest_unsafe,
        "overall_urgency": _urgency_label(earliest_unsafe),
    }


def _urgency_label(months: float) -> str:
    """
    Convert a months-until-unsafe number into a human-readable urgency label.
    These are the same categories shown on the dashboard.
    """
    if months <= 0:
        return "CRITICAL — unsafe NOW"
    if months <= 1:
        return "CRITICAL — unsafe within 1 month"
    if months <= 3:
        return "HIGH — unsafe within 3 months"
    if months <= 6:
        return "MEDIUM — unsafe within 6 months"
    return "LOW — safe for now"
