"""
RetroScan AI — Validation Data
=============================================
Hardcoded validation dataset mapping known road conditions to expected 
retroreflectivity ranges based on published research and IRC standards.
"""

VALIDATION_DATA = [
    {
        "condition": "New thermoplastic marking (< 3 months)",
        "expected_mcd_range": "250-350 mcd/lux/m²",
        "our_expected_score_range": "75-95",
        "source": "IRC:35-2015 Table 3"
    },
    {
        "condition": "Moderate wear marking (6-12 months)",
        "expected_mcd_range": "150-250 mcd/lux/m²",
        "our_expected_score_range": "50-75",
        "source": "NCHRP Report 744"
    },
    {
        "condition": "Heavy wear marking (18-24 months)",
        "expected_mcd_range": "80-150 mcd/lux/m²",
        "our_expected_score_range": "30-50",
        "source": "FHWA-HRT-08-026"
    },
    {
        "condition": "Below maintenance minimum",
        "expected_mcd_range": "< 80 mcd/lux/m²",
        "our_expected_score_range": "0-30",
        "source": "IRC:35-2015 Section 8.4"
    }
]
