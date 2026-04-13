from pydantic import BaseModel
from typing import List, Optional

class DeviceAnalysisRequest(BaseModel):
    image_url: Optional[str] = None
    device_type: Optional[str] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    condition: Optional[str] = None
    screen_damage: Optional[str] = None
    other_damage: Optional[str] = None

class DeviceDetectionResult(BaseModel):
    device_type: str
    brand: str
    model: str
    condition: str
    condition_score: int
    damage_identified: List[str]
    confidence: float

class PricingOption(BaseModel):
    option_type: str  # "Repair", "Resell", "Exchange", "Refurbish"
    estimated_value: float
    profit_loss: float
    confidence: str

class PricingAnalysisResult(BaseModel):
    resale_price: float
    exchange_price: float
    refurbished_value: float
    repair_cost: float
    options: List[PricingOption]
    best_recommendation: str
    explanation: str

class RepairStep(BaseModel):
    step_number: int
    instruction: str

class RecommendedPart(BaseModel):
    name: str
    estimated_price: float
    mock_link: str

class RepairAssistantResult(BaseModel):
    identified_issues: List[str]
    difficulty_level: str
    estimated_time_minutes: int
    estimated_cost: float
    steps: List[RepairStep]
    recommended_parts: List[RecommendedPart]

class SustainabilityResult(BaseModel):
    gold_content_mg: float
    silver_content_mg: float
    copper_content_g: float
    total_scrap_value: float
    co2_saved_kg: float
    electronic_waste_saved_g: float

class PricesResult(BaseModel):
    resale: float
    exchange: float
    refurbish: float

class DeviceAnalysisResponse(BaseModel):
    device: DeviceDetectionResult
    condition_score: int
    prices: PricesResult
    options: List[PricingOption]
    decision: str
    explanation: str
    repair: RepairAssistantResult
    metals: dict
    co2_saved: float

class ChatRequest(BaseModel):
    query: str
    device_type: str
    brand: str
    model: str
    condition: str
    damage_identified: List[str]

class ChatResponse(BaseModel):
    reply: str


class AuthRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    user_id: str
    email: str
    token: str


class ScanResponse(BaseModel):
    component: str
    gold: str
    value: int
