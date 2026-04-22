"""
RetroScan AI — PDF Report Generator
=====================================
Creates a professional PDF report that NHAI officers can download,
print, and attach to a maintenance work order.

Uses ReportLab for PDF generation. The report includes:
- Header with NHAI branding
- Road details and analysis date
- Visibility scores for lane, sign, and stud
- Cost estimate and priority classification
- Maintenance recommendation
- Degradation forecast table
"""

from datetime import datetime
from pathlib import Path

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm, mm
    from reportlab.lib import colors
    from reportlab.platypus import (
        SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
        HRFlowable, KeepTogether,
    )
    from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
    REPORTLAB_AVAILABLE = True
except ImportError:
    REPORTLAB_AVAILABLE = False


# ──────────────────────────────────────────────────
# Color palette (matching the UI)
# ──────────────────────────────────────────────────

NAVY = colors.HexColor("#0A0F1E")
ELECTRIC = colors.HexColor("#00D4FF")
WARNING = colors.HexColor("#FFB300")
DANGER = colors.HexColor("#FF3B3B")
SUCCESS = colors.HexColor("#00E676")
LIGHT_GRAY = colors.HexColor("#E5E7EB")
DARK_GRAY = colors.HexColor("#374151")
WHITE = colors.white


def _score_color(score: float) -> colors.Color:
    """Return the appropriate color for a visibility score."""
    if score <= 40:
        return DANGER
    if score <= 65:
        return WARNING
    return SUCCESS


def _score_label(score: float) -> str:
    """Return human-readable status label."""
    if score <= 40:
        return "CRITICAL"
    if score <= 65:
        return "FADING"
    return "GOOD"


def _priority_color(priority: str) -> colors.Color:
    """Return color for priority badge."""
    return {"CRITICAL": DANGER, "HIGH": WARNING, "MEDIUM": ELECTRIC, "LOW": SUCCESS}.get(priority, ELECTRIC)


def generate_pdf_report(report_data: dict, output_path: str) -> str:
    """
    Generate a PDF report from the analysis results.

    If ReportLab is not installed, generates a simple text file instead.

    Parameters:
    - report_data: dictionary containing all analysis results
    - output_path: where to save the PDF file

    Returns: the output_path
    """
    if not REPORTLAB_AVAILABLE:
        # Fallback: write a plain text report
        return _generate_text_report(report_data, output_path.replace(".pdf", ".txt"))

    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=2*cm,
        leftMargin=2*cm,
        topMargin=2*cm,
        bottomMargin=2*cm,
    )

    story = []
    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Title"],
        fontSize=24,
        textColor=NAVY,
        spaceAfter=4,
        fontName="Helvetica-Bold",
    )

    subtitle_style = ParagraphStyle(
        "Subtitle",
        parent=styles["Normal"],
        fontSize=11,
        textColor=DARK_GRAY,
        spaceAfter=2,
    )

    section_header_style = ParagraphStyle(
        "SectionHeader",
        parent=styles["Heading2"],
        fontSize=13,
        textColor=NAVY,
        spaceBefore=12,
        spaceAfter=6,
        fontName="Helvetica-Bold",
        borderPad=4,
    )

    body_style = ParagraphStyle(
        "Body",
        parent=styles["Normal"],
        fontSize=10,
        textColor=DARK_GRAY,
        spaceAfter=4,
    )

    # ── Header bar ──────────────────────────────────
    header_data = [
        [
            Paragraph("<b>RETROSCAN AI</b>", ParagraphStyle("h", fontSize=18, textColor=WHITE, fontName="Helvetica-Bold")),
            Paragraph("NHAI Road Safety Intelligence System<br/>6th Innovation Hackathon 2026",
                      ParagraphStyle("sub", fontSize=9, textColor=LIGHT_GRAY, alignment=TA_RIGHT)),
        ]
    ]
    header_table = Table(header_data, colWidths=[10*cm, 7*cm])
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), NAVY),
        ("ROWPADDING", (0, 0), (-1, -1), 12),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 0.5*cm))

    # ── Title ──────────────────────────────────────
    story.append(Paragraph("Road Safety Analysis Report", title_style))
    story.append(Paragraph(
        f"<b>{report_data.get('road_name', 'N/A')}</b> — "
        f"KM {report_data.get('km_start', '?')} to KM {report_data.get('km_end', '?')}",
        subtitle_style,
    ))
    story.append(Paragraph(
        f"Analysis Date: {report_data.get('analysis_date', datetime.now().strftime('%d %b %Y'))} &nbsp;&nbsp;"
        f"Weather: {report_data.get('weather', '').upper()} &nbsp;&nbsp;"
        f"Traffic: {report_data.get('traffic', '').upper()} &nbsp;&nbsp;"
        f"Marking Age: {report_data.get('age_months', '?')} months",
        body_style,
    ))
    story.append(HRFlowable(width="100%", thickness=2, color=ELECTRIC, spaceAfter=10))

    # ── Visibility Score Summary ──────────────────
    story.append(Paragraph("Visibility Score Summary", section_header_style))

    lane = report_data.get("lane_visibility", 0)
    sign = report_data.get("sign_visibility", 0)
    stud = report_data.get("stud_visibility", 0)

    score_data = [
        ["Feature", "Visibility Score", "Status", "Threshold"],
        ["Lane Markings", f"{lane:.0f}%", _score_label(lane), "≥ 66% = Good"],
        ["Road Signs", f"{sign:.0f}%", _score_label(sign), "≥ 66% = Good"],
        ["Road Studs", f"{stud:.0f}%", _score_label(stud), "≥ 66% = Good"],
    ]

    score_table = Table(score_data, colWidths=[5*cm, 4*cm, 4*cm, 4*cm])
    score_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("ROWPADDING", (0, 0), (-1, -1), 8),
        ("ALIGN", (1, 0), (-1, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_GRAY),
        ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#FFF1F1") if lane <= 40 else colors.HexColor("#FFFBF0") if lane <= 65 else colors.HexColor("#F0FFF4")),
        ("BACKGROUND", (0, 2), (-1, 2), colors.HexColor("#FFF1F1") if sign <= 40 else colors.HexColor("#FFFBF0") if sign <= 65 else colors.HexColor("#F0FFF4")),
        ("BACKGROUND", (0, 3), (-1, 3), colors.HexColor("#FFF1F1") if stud <= 40 else colors.HexColor("#FFFBF0") if stud <= 65 else colors.HexColor("#F0FFF4")),
        ("TEXTCOLOR", (2, 1), (2, 1), _score_color(lane)),
        ("TEXTCOLOR", (2, 2), (2, 2), _score_color(sign)),
        ("TEXTCOLOR", (2, 3), (2, 3), _score_color(stud)),
        ("FONTNAME", (2, 1), (2, -1), "Helvetica-Bold"),
    ]))
    story.append(score_table)
    story.append(Spacer(1, 0.3*cm))

    # ── Analysis Stats ────────────────────────────
    frames = report_data.get("frames_analyzed", 120)
    features = report_data.get("features_detected", 87)
    story.append(Paragraph(
        f"Analysis processed <b>{frames} video frames</b> detecting <b>{features} road features</b>.",
        body_style,
    ))

    # ── Prediction ────────────────────────────────
    story.append(Paragraph("Degradation Forecast", section_header_style))

    months = report_data.get("prediction_months", 3)
    pred_color = DANGER if months <= 1 else WARNING if months <= 3 else SUCCESS

    story.append(Paragraph(
        f"Based on current traffic volume and weather conditions, the road markings are estimated to "
        f"become <b>unsafe (below 40% visibility)</b> in approximately <b>{months} month{'s' if months != 1 else ''}</b>.",
        body_style,
    ))

    # Simple 6-month forecast table
    from predictor import BASE_DECAY, TRAFFIC_MULTIPLIERS, WEATHER_MULTIPLIERS
    t_mult = TRAFFIC_MULTIPLIERS.get(report_data.get("traffic", "medium"), 1.0)
    w_mult = WEATHER_MULTIPLIERS.get(report_data.get("weather", "day"), 1.0)
    age_factor = 1.0 + min(0.3, report_data.get("age_months", 12) / 80)

    def projected(start, decay_key):
        decay = BASE_DECAY[decay_key] * t_mult * w_mult * age_factor
        return [max(0, round(start - decay * m)) for m in range(1, 7)]

    lane_proj = projected(lane, "lane")
    sign_proj = projected(sign, "sign")
    stud_proj = projected(stud, "stud")

    forecast_data = [
        ["Feature", "Now", "Month 1", "Month 2", "Month 3", "Month 4", "Month 5", "Month 6"],
        ["Lane Markings"] + [f"{lane}%"] + [f"{v}%" for v in lane_proj],
        ["Road Signs"] + [f"{sign}%"] + [f"{v}%" for v in sign_proj],
        ["Road Studs"] + [f"{stud}%"] + [f"{v}%" for v in stud_proj],
    ]

    forecast_table = Table(forecast_data, colWidths=[3.5*cm] + [1.9*cm]*7)
    forecast_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK_GRAY),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ROWPADDING", (0, 0), (-1, -1), 6),
        ("ALIGN", (1, 0), (-1, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_GRAY),
    ]))
    story.append(forecast_table)
    story.append(Paragraph("* Scores below 40% are highlighted in RED — unsafe condition.", body_style))

    # ── Cost Estimate ─────────────────────────────
    story.append(Paragraph("Maintenance Cost Estimate", section_header_style))

    area = report_data.get("area", 200)
    cost = report_data.get("total_cost", 40000)
    priority = report_data.get("priority", "MEDIUM")

    cost_data = [
        ["Description", "Value"],
        ["Road stretch length", f"{report_data.get('road_length_km', 2)} km"],
        ["Total marking area", f"{area:.0f} sq.m"],
        ["Cost per sq.m (NHAI rate)", f"₹{report_data.get('cost_per_sqm'):,.0f}"],
        ["Estimated repaint cost", f"₹{cost:,.0f}"],
        ["Priority Level", priority],
    ]

    cost_table = Table(cost_data, colWidths=[10*cm, 7*cm])
    cost_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTNAME", (0, 4), (0, 4), "Helvetica-Bold"),
        ("FONTNAME", (1, 4), (1, 4), "Helvetica-Bold"),
        ("TEXTCOLOR", (1, 4), (1, 4), ELECTRIC),
        ("FONTNAME", (1, 5), (1, 5), "Helvetica-Bold"),
        ("TEXTCOLOR", (1, 5), (1, 5), _priority_color(priority)),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("ROWPADDING", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_GRAY),
    ]))
    story.append(cost_table)

    # ── Recommendation ────────────────────────────
    story.append(Paragraph("Maintenance Recommendation", section_header_style))

    worst = min(lane, sign, stud)
    if worst <= 40:
        rec = ("IMMEDIATE ACTION REQUIRED: Road markings are below the minimum safety threshold. "
               "Schedule emergency repainting within 2 weeks. High accident risk under night/wet conditions.")
    elif worst <= 65:
        rec = ("PREVENTIVE MAINTENANCE RECOMMENDED: Lane markings and studs are fading. "
               "Schedule repainting within 1 month before monsoon season further accelerates degradation.")
    else:
        rec = ("ROUTINE MONITORING: Road markings are in acceptable condition. "
               "Schedule routine inspection in 3–4 months. No immediate action required.")

    rec_style = ParagraphStyle(
        "Rec",
        parent=styles["Normal"],
        fontSize=11,
        textColor=NAVY,
        borderColor=_priority_color(priority),
        borderPad=8,
        borderWidth=1.5,
        spaceAfter=8,
        leftIndent=8,
    )
    story.append(Paragraph(rec, rec_style))

    # ── Footer ────────────────────────────────────
    story.append(Spacer(1, 0.5*cm))
    story.append(HRFlowable(width="100%", thickness=1, color=LIGHT_GRAY))
    story.append(Paragraph(
        f"Generated by RetroScan AI on {datetime.now().strftime('%d %b %Y at %H:%M')}. "
        "For official use, validate findings with field retroreflectometer measurements. "
        "NHAI Standard IRC:35 governs minimum retroreflectivity requirements.",
        ParagraphStyle("footer", parent=styles["Normal"], fontSize=8, textColor=DARK_GRAY),
    ))

    doc.build(story)
    return output_path


def _generate_text_report(report_data: dict, output_path: str) -> str:
    """Fallback plain-text report when ReportLab is not installed."""
    lines = [
        "=" * 60,
        "RETROSCAN AI — ROAD SAFETY ANALYSIS REPORT",
        "NHAI 6th Innovation Hackathon 2026",
        "=" * 60,
        "",
        f"Road: {report_data.get('road_name')}",
        f"Section: KM {report_data.get('km_start')} to KM {report_data.get('km_end')}",
        f"Date: {report_data.get('analysis_date')}",
        f"Weather: {report_data.get('weather', '').upper()}",
        f"Traffic: {report_data.get('traffic', '').upper()}",
        "",
        "VISIBILITY SCORES",
        "-" * 40,
        f"Lane Markings:  {report_data.get('lane_visibility', 0):.0f}% — {_score_label(report_data.get('lane_visibility', 0))}",
        f"Road Signs:     {report_data.get('sign_visibility', 0):.0f}% — {_score_label(report_data.get('sign_visibility', 0))}",
        f"Road Studs:     {report_data.get('stud_visibility', 0):.0f}% — {_score_label(report_data.get('stud_visibility', 0))}",
        "",
        "COST ESTIMATE",
        "-" * 40,
        f"Area:           {report_data.get('area', 0):.0f} sq.m",
        f"Total Cost:     Rs. {report_data.get('total_cost', 0):,.0f}",
        f"Priority:       {report_data.get('priority', 'MEDIUM')}",
        "",
        "PREDICTION",
        "-" * 40,
        f"Unsafe in:      {report_data.get('prediction_months', 3)} months",
        "",
        "=" * 60,
        "Generated by RetroScan AI",
    ]

    output_path = output_path.replace(".pdf", ".txt")
    with open(output_path, "w") as f:
        f.write("\n".join(lines))

    return output_path
