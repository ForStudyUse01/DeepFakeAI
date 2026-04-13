import logging
import os
from fastapi import FastAPI, File, Request, UploadFile
from fastapi import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from models import DeviceAnalysisRequest, DeviceAnalysisResponse, PricesResult, ChatRequest, ChatResponse, AuthRequest, AuthResponse, ScanResponse
from services.ai_detector import analyze_device
from services.auth_store import AuthStore
from services.pricing_engine import analyze_market_prices
from services.repair_assistant import get_repair_suggestions
from services.sustainability import get_sustainability_metrics
from services.chatbot import get_chat_response

# Setup basic logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Smart Device Lifecycle AI System")
auth_store = AuthStore()

allowed_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/metal-prices")
async def get_metal_prices():
    # Mock real-time metal prices (INR per param)
    return {
        "gold_per_g": 6680.0,
        "silver_per_g": 85.50,
        "copper_per_kg": 765.0
    }

@app.post("/api/analyze", response_model=DeviceAnalysisResponse)
async def analyze_device_endpoint(request: DeviceAnalysisRequest, req: Request):
    logger.info(f"Received request from {req.client.host}: {request.dict()}")
    # 1. Device Detection & Condition Scoring
    detection_result = analyze_device(request)
    
    # 2. Market Price Analyzer & Decision Engine
    pricing_result = analyze_market_prices(detection_result)
    
    # 3. AI Repair Assistant
    repair_result = get_repair_suggestions(detection_result)
    
    # 4. E-Waste & Sustainability Insights
    sustainability_result = get_sustainability_metrics(detection_result)
    
    # Apply USD->INR 83x Scaling manually on required entities
    repair_result.estimated_cost *= 83.0
    for p in repair_result.recommended_parts:
        p.estimated_price *= 83.0

    # Scale Options array
    for opt in pricing_result.options:
        opt.estimated_value *= 83.0
        opt.profit_loss *= 83.0

    return DeviceAnalysisResponse(
        device=detection_result,
        condition_score=detection_result.condition_score,
        prices=PricesResult(
            resale=pricing_result.resale_price * 83.0,
            exchange=pricing_result.exchange_price * 83.0,
            refurbish=pricing_result.refurbished_value * 83.0
        ),
        options=pricing_result.options,
        decision=pricing_result.best_recommendation,
        explanation=pricing_result.explanation,
        repair=repair_result,
        metals={
            "gold_mg": sustainability_result.gold_content_mg,
            "silver_mg": sustainability_result.silver_content_mg,
            "copper_g": sustainability_result.copper_content_g,
            "base_scrap_value": sustainability_result.total_scrap_value * 83.0
        },
        co2_saved=sustainability_result.co2_saved_kg
    )

@app.post("/api/chat-repair", response_model=ChatResponse)
async def chat_repair_endpoint(request: ChatRequest):
    return get_chat_response(request)


@app.post("/scan", response_model=ScanResponse)
async def scan_device(file: UploadFile = File(...)):
    logger.info("Received scan file: %s", file.filename)
    return ScanResponse(component="Smartphone PCB", gold="0.03g", value=250)


@app.post("/signup", response_model=AuthResponse)
async def signup(request: AuthRequest):
    try:
        return auth_store.create_user(request.email, request.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/login", response_model=AuthResponse)
async def login(request: AuthRequest):
    try:
        return auth_store.authenticate_user(request.email, request.password)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
