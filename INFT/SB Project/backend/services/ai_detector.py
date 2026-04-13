from models import DeviceAnalysisRequest, DeviceDetectionResult
import random

DEVICE_MAP = {
  "Smartphone": {
    "Apple": ["iPhone 11","iPhone 12","iPhone 13","iPhone 14"],
    "Samsung": ["Galaxy S21","Galaxy S22","Galaxy S23"]
  },
  "Laptop": {
    "HP": ["Pavilion","Envy"],
    "Dell": ["Inspiron","XPS"]
  },
  "Tablet": {
    "Apple": ["iPad 9","iPad Air"],
    "Samsung": ["Tab S7","Tab S8"]
  }
}

def analyze_device(request: DeviceAnalysisRequest) -> DeviceDetectionResult:
    # In a real scenario, we'd pass `request.image_url` to a YOLO model or a vision model.
    # Here we mock it strictly enforcing structural validity:
    
    device_type = request.device_type if request.device_type in DEVICE_MAP else "Smartphone"
    
    brands = list(DEVICE_MAP[device_type].keys())
    brand = request.brand if request.brand in brands else brands[0]
    
    models = DEVICE_MAP[device_type][brand]
    model = request.model if request.model in models else models[0]
    
    conditions = ["Good", "Average", "Poor"]
    condition = request.condition if request.condition else "Average"
    
    # Deterministic Scoring (Replacing Random)
    base_scores = { "Premium": 95, "Good": 85, "Average": 65, "Poor": 40 }
    base_score = base_scores.get(condition, 60)
    
    damages = []
    modifiers = 0
    
    if condition == "Poor":
        damages = ["Battery Degradation", "Body Dents"]
        modifiers -= 15
    elif condition == "Average":
        damages = ["Minor Scratches", "Battery < 85%"]
        modifiers -= 5
        
    if request.screen_damage == "Yes":
        damages.append("Screen Damage")
        modifiers -= 20
        
    if request.other_damage and request.other_damage != "None":
        damages.append(request.other_damage)
        modifiers -= 10
        
    condition_score = max(0, min(100, base_score + modifiers))
    
    # Confidence Factor
    confidence = 0.95
    if condition == "Poor": confidence -= 0.10
    if request.screen_damage == "Yes": confidence -= 0.15
    if request.other_damage and request.other_damage != "None": confidence -= 0.05
    confidence = max(0.40, confidence)
    
    return DeviceDetectionResult(
        device_type=device_type,
        brand=brand,
        model=model,
        condition=condition,
        condition_score=condition_score,
        damage_identified=damages,
        confidence=round(confidence, 2)
    )
