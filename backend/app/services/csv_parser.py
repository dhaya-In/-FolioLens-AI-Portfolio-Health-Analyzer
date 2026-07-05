import pandas as pd
import io
from app.models.schemas import ColumnMapping

COLUMN_ALIASES = {
    "ticker": ["symbol", "scrip", "ticker", "instrument", "stock symbol", "trading symbol", "stock", "isin"],
    "quantity": ["qty", "quantity", "shares", "units", "qty.", "net qty", "holding quantity"],
    "avg_price": ["avg cost", "avg_price", "avg. cost price", "buy price", "average price",
                  "avg cost price", "purchase price", "buy avg"],
}


def _normalize(col: str) -> str:
    return col.strip().lower().replace(".", "").replace("_", " ")


def detect_columns(df_columns: list[str]) -> ColumnMapping:
    normalized_map = {_normalize(c): c for c in df_columns}
    result = {}
    for field, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in normalized_map:
                result[field] = normalized_map[alias]
                break

    matched_count = sum(1 for v in result.values() if v)
    if matched_count == 3:
        confidence = "high"
    elif matched_count > 0:
        confidence = "low"
    else:
        confidence = "manual_review_needed"

    return ColumnMapping(
        ticker=result.get("ticker"),
        quantity=result.get("quantity"),
        avg_price=result.get("avg_price"),
        confidence=confidence,
        raw_columns=df_columns,
    )


def _looks_like_real_header(columns: list[str]) -> bool:
    if len(columns) <= 1:
        return False
    unnamed_ratio = sum(1 for c in columns if str(c).startswith("Unnamed")) / max(len(columns), 1)
    if unnamed_ratio >= 0.5:
        return False
    mapping = detect_columns(columns)
    matched = sum([mapping.ticker is not None, mapping.quantity is not None, mapping.avg_price is not None])
    return matched >= 1


def parse_csv_bytes(file_bytes: bytes) -> pd.DataFrame:
    last_df = None
    for skip in range(0, 5):
        try:
            df = pd.read_csv(io.BytesIO(file_bytes), skiprows=skip)
            last_df = df
            if _looks_like_real_header(list(df.columns)):
                return df
        except Exception:
            continue
    if last_df is not None:
        return last_df
    raise ValueError("Could not detect a valid header row in this CSV.")


def build_holdings_dataframe(df: pd.DataFrame, mapping: ColumnMapping) -> pd.DataFrame:
    if not (mapping.ticker and mapping.quantity and mapping.avg_price):
        raise ValueError("Column mapping is incomplete.")

    clean = df[[mapping.ticker, mapping.quantity, mapping.avg_price]].copy()
    clean.columns = ["ticker", "quantity", "avg_buy_price"]
    clean["quantity"] = pd.to_numeric(clean["quantity"], errors="coerce")
    clean["avg_buy_price"] = pd.to_numeric(clean["avg_buy_price"], errors="coerce")
    clean = clean.dropna(subset=["ticker", "quantity", "avg_buy_price"])
    clean = clean[clean["quantity"] > 0]
    clean["ticker"] = clean["ticker"].astype(str).str.strip().str.upper()
    return clean.reset_index(drop=True)
