import yfinance as yf
from dataclasses import dataclass


@dataclass
class TickerInfo:
    ticker: str
    current_price: float | None
    sector: str | None
    beta: float | None
    company_name: str | None
    resolved: bool


def _try_resolve(ticker: str) -> str | None:
    candidates = [ticker, f"{ticker}.NS", f"{ticker}.BO"]
    for candidate in candidates:
        try:
            info = yf.Ticker(candidate).fast_info
            if info and info.get("lastPrice") is not None:
                return candidate
        except Exception:
            continue
    return None


def fetch_ticker_info(ticker: str) -> TickerInfo:
    resolved_symbol = _try_resolve(ticker)
    if not resolved_symbol:
        return TickerInfo(ticker=ticker, current_price=None, sector=None,
                          beta=None, company_name=ticker, resolved=False)
    try:
        yf_ticker = yf.Ticker(resolved_symbol)
        fast = yf_ticker.fast_info
        full_info = yf_ticker.info
        return TickerInfo(
            ticker=ticker,
            current_price=fast.get("lastPrice"),
            sector=full_info.get("sector", "Unknown"),
            beta=full_info.get("beta"),
            company_name=full_info.get("longName", ticker),
            resolved=True,
        )
    except Exception:
        return TickerInfo(ticker=ticker, current_price=None, sector="Unknown",
                          beta=None, company_name=ticker, resolved=False)


def fetch_all(tickers: list[str]) -> dict[str, TickerInfo]:
    return {t: fetch_ticker_info(t) for t in tickers}
