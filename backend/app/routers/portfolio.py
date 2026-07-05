from fastapi import APIRouter, UploadFile, File, Form, HTTPException
import json
import pandas as pd

from app.services import csv_parser, market_data, metrics_engine, ai_insights
from app.models.schemas import Holding, AnalyzeResponse, ColumnMapping

router = APIRouter(prefix="/api/portfolio", tags=["portfolio"])


@router.post("/upload")
async def upload_csv(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file.")
    file_bytes = await file.read()
    try:
        df = csv_parser.parse_csv_bytes(file_bytes)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    mapping = csv_parser.detect_columns(list(df.columns))
    raw_preview = df.head(5).to_dict(orient="records")
    preview_rows = [
        {k: (None if isinstance(v, float) and pd.isna(v) else v) for k, v in row.items()}
        for row in raw_preview
    ]
    return {"mapping": mapping.model_dump(), "preview_rows": preview_rows, "row_count": len(df)}


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_portfolio(
    file: UploadFile = File(...),
    column_mapping: str = Form(...),
):
    file_bytes = await file.read()
    try:
        mapping = ColumnMapping(**json.loads(column_mapping))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid column_mapping: {e}")

    try:
        df = csv_parser.parse_csv_bytes(file_bytes)
        clean_df = csv_parser.build_holdings_dataframe(df, mapping)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if clean_df.empty:
        raise HTTPException(status_code=400, detail="No valid holdings rows found.")

    tickers = clean_df["ticker"].tolist()
    market_info = market_data.fetch_all(tickers)

    holdings: list[Holding] = []
    betas: dict[str, float | None] = {}

    for _, row in clean_df.iterrows():
        ticker = row["ticker"]
        info = market_info.get(ticker)
        holdings.append(Holding(
            ticker=ticker,
            company_name=info.company_name if info else ticker,
            quantity=row["quantity"],
            avg_buy_price=row["avg_buy_price"],
            current_price=info.current_price if (info and info.resolved) else row["avg_buy_price"],
            sector=info.sector if (info and info.resolved) else "Unknown",
        ))
        betas[ticker] = info.beta if info else None

    metrics = metrics_engine.compute_all_metrics(holdings, betas)
    sector_breakdown = metrics_engine.calculate_sector_breakdown(holdings)
    insights = ai_insights.generate_insights(holdings, metrics)

    return AnalyzeResponse(holdings=holdings, sector_breakdown=sector_breakdown,
                           metrics=metrics, insights=insights)
