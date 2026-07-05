import os
import json
from anthropic import Anthropic
from app.models.schemas import Holding, PortfolioMetrics, AIInsight

client = Anthropic(api_key=os.environ.get("ANTHROPIC_API_KEY", ""))

SYSTEM_PROMPT = """You are a portfolio analyst writing for a beginner investor.
You will be given pre-calculated portfolio metrics. Write exactly 3 insights:
one "risk", one "positive", one "suggestion".

Rules:
- Each insight MUST cite at least one specific number from the data given.
- Do NOT give generic advice that could apply to any portfolio.
- Do NOT invent numbers not provided.
- Each insight under 40 words, plain language, no unexplained jargon.
- Respond ONLY with valid JSON, no markdown, no preamble.

Output format:
[
  {"insight_type": "risk", "content": "..."},
  {"insight_type": "positive", "content": "..."},
  {"insight_type": "suggestion", "content": "..."}
]"""


def _build_summary(holdings: list[Holding], metrics: PortfolioMetrics) -> str:
    sorted_h = sorted(holdings, key=lambda h: h.gain_loss_pct, reverse=True)
    best = sorted_h[0] if sorted_h else None
    worst = sorted_h[-1] if sorted_h else None
    lines = [
        f"Total portfolio value: {metrics.total_value}",
        f"Total gain/loss: {metrics.total_gain_loss_pct}%",
        f"Diversification score: {metrics.diversification_score}/100",
        f"Top holding: {metrics.top_holding_ticker} at {metrics.concentration_top_holding_pct}%",
        f"Top sector: {metrics.top_sector} at {metrics.concentration_top_sector_pct}%",
        f"Portfolio beta: {metrics.portfolio_beta} (market = 1.0)",
        f"Health score: {metrics.health_score}/100",
    ]
    if best:
        lines.append(f"Best performer: {best.ticker} ({best.gain_loss_pct:.1f}%)")
    if worst:
        lines.append(f"Worst performer: {worst.ticker} ({worst.gain_loss_pct:.1f}%)")
    return "\n".join(lines)


def _fallback(metrics: PortfolioMetrics) -> list[AIInsight]:
    return [
        AIInsight(insight_type="risk", content=(
            f"{metrics.top_sector} makes up {metrics.concentration_top_sector_pct}% of your portfolio. "
            f"A sector downturn would impact you significantly."
        )),
        AIInsight(insight_type="positive", content=(
            f"Your diversification score is {metrics.diversification_score}/100. "
            f"{'Good spread across holdings.' if metrics.diversification_score > 60 else 'Room to spread risk further.'}"
        )),
        AIInsight(insight_type="suggestion", content=(
            f"Portfolio beta is {metrics.portfolio_beta} — it moves "
            f"{'more' if metrics.portfolio_beta > 1 else 'less'} than the market. "
            f"Consider if this matches your risk appetite."
        )),
    ]


def generate_insights(holdings: list[Holding], metrics: PortfolioMetrics) -> list[AIInsight]:
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return _fallback(metrics)
    try:
        response = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=500,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": _build_summary(holdings, metrics)}],
        )
        raw = response.content[0].text.strip()
        raw = raw.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        return [AIInsight(**item) for item in json.loads(raw)]
    except Exception:
        return _fallback(metrics)
