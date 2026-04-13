from models import DeviceDetectionResult, PricingAnalysisResult, PricingOption
import random

def analyze_market_prices(detection_result: DeviceDetectionResult) -> PricingAnalysisResult:
    # Expanded deterministic base mapping
    base_prices = {
        "iPhone 11": 300.0, "iPhone 12": 450.0, "iPhone 13": 600.0, "iPhone 14": 750.0,
        "Galaxy S21": 350.0, "Galaxy S22": 500.0, "Galaxy S23": 650.0,
        "Pavilion": 400.0, "Envy": 700.0, "Inspiron": 350.0, "XPS": 1100.0,
        "iPad 9": 250.0, "iPad Air": 450.0, "Tab S7": 300.0, "Tab S8": 500.0
    }
    base = base_prices.get(detection_result.model, 400.0)
    
    # Condition impact is strictly proportional to score
    multiplier = max(0.1, detection_result.condition_score / 100.0)
    
    resale_price = round(base * multiplier, 2)
    exchange_price = round(resale_price * 0.85, 2)  # Exchange slightly lower
    refurbished_value = round(base * min(0.95, multiplier + 0.3), 2)
    
    base_repair_cost = 0
    if "Screen Damage" in detection_result.damage_identified: base_repair_cost += 150
    if "Battery Degradation" in detection_result.damage_identified or "Battery < 85%" in detection_result.damage_identified: base_repair_cost += 80
    if "Minor Scratches" in detection_result.damage_identified: base_repair_cost += 30
    if "Body Dents" in detection_result.damage_identified: base_repair_cost += 100
    
    repair_cost = float(base_repair_cost)
    
    options = []
    
    options.append(PricingOption(
        option_type="Resell As-Is",
        estimated_value=resale_price,
        profit_loss=resale_price,
        confidence="High"
    ))
    
    repair_profit = refurbished_value - repair_cost
    options.append(PricingOption(
        option_type="Repair & Resell",
        estimated_value=refurbished_value,
        profit_loss=repair_profit,
        confidence="Medium"
    ))
    
    options.append(PricingOption(
        option_type="Exchange",
        estimated_value=exchange_price,
        profit_loss=exchange_price,
        confidence="High"
    ))
    
    options.sort(key=lambda x: x.profit_loss, reverse=True)
    best_recommendation = options[0].option_type
    
    # Explainable AI Text
    if best_recommendation == "Repair & Resell":
        exp = f"Repair is recommended because the ${repair_cost} cost yields a total profit of ${round(repair_profit, 2)}, vastly outperforming an As-Is resale."
    elif best_recommendation == "Resell As-Is":
        exp = f"Reselling As-Is is optimal. Repairing it costs ${repair_cost} which destroys your profit margin compared to a direct sale."
    else:
        exp = f"Exchanging immediately provides the safest guaranteed premium based on current low demand for {detection_result.model}s."
        
    return PricingAnalysisResult(
        resale_price=resale_price,
        exchange_price=exchange_price,
        refurbished_value=refurbished_value,
        repair_cost=repair_cost,
        options=options,
        best_recommendation=best_recommendation,
        explanation=exp
    )
