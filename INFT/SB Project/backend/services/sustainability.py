from models import DeviceDetectionResult, SustainabilityResult

def get_sustainability_metrics(detection_result: DeviceDetectionResult) -> SustainabilityResult:
    # Typical smartphone has about 0.034g gold, 0.35g silver, 15g copper
    # Tablet/Laptop has more
    
    multiplier = 1.0
    if "MacBook" in detection_result.model or detection_result.device_type == "laptop":
        multiplier = 10.0
    elif "Tablet" in detection_result.model or detection_result.device_type == "tablet":
        multiplier = 3.0
        
    gold = round(34.0 * multiplier, 2) # mg
    silver = round(350.0 * multiplier, 2) # mg
    copper = round(15.0 * multiplier, 2) # g
    
    # Mocking metal prices logic
    gold_val = (gold / 1000) * 65.0  # mock price $65/g
    silver_val = (silver / 1000) * 0.8 # mock price $0.8/g
    copper_val = copper * 0.008 # mock price $8/kg -> $0.008/g
    
    total_val = round(gold_val + silver_val + copper_val, 2)
    
    # CO2 savings
    # A standard smartphone is ~80kg CO2e. Reusing saves ~70kg.
    co2_saved = round(70.0 * multiplier, 2)
    e_waste_saved = round(170.0 * multiplier, 2) # g
    
    return SustainabilityResult(
        gold_content_mg=gold,
        silver_content_mg=silver,
        copper_content_g=copper,
        total_scrap_value=total_val,
        co2_saved_kg=co2_saved,
        electronic_waste_saved_g=e_waste_saved
    )
