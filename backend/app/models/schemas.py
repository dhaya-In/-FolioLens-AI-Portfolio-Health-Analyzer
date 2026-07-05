from pydantic import BaseModel
from typing import Optional


class Holding(BaseModel):
    ticker: str
    company_name: Optional[str] = None
    quantity: float
    avg_buy_price: float
    current_price: Optional[float] = None
    sector: Optional[str] = None

    @property
    def current_value(self) -> float:
        return self.quantity * (self.current_price or self.avg_buy_price)

    @property
    def cost_basis(self) -> float:
        return self.quantity * self.avg_buy_price

    @property
    def gain_loss_pct(self) -> float:
        if self.cost_basis == 0:
            return 0.0
        return ((self.current_value - self.cost_basis) / self.cost_basis) * 100


class ColumnMapping(BaseModel):
    ticker: Optional[str] = None
    quantity: Optional[str] = None
    avg_price: Optional[str] = None
    confidence: str
    raw_columns: list[str] = []


class PortfolioMetrics(BaseModel):
    diversification_score: float
    concentration_top_holding_pct: float
    concentration_top_sector_pct: float
    top_holding_ticker: str
    top_sector: str
    portfolio_beta: float
    health_score: float
    total_value: float
    total_gain_loss_pct: float


class AIInsight(BaseModel):
    insight_type: str
    content: str


class AnalyzeResponse(BaseModel):
    holdings: list[Holding]
    sector_breakdown: dict[str, float]
    metrics: PortfolioMetrics
    insights: list[AIInsight]
