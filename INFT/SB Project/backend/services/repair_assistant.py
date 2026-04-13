from models import DeviceDetectionResult, RepairAssistantResult, RepairStep, RecommendedPart

def get_repair_suggestions(detection_result: DeviceDetectionResult) -> RepairAssistantResult:
    issues = detection_result.damage_identified
    
    steps = []
    parts = []
    difficulty = "Low"
    time_minutes = 0
    cost = 0.0
    
    has_screen = False
    has_battery = False
    
    for damage in issues:
        if "Screen" in damage:
            has_screen = True
            difficulty = "High"
            time_minutes += 60
            cost += 150.0
            steps.append(RepairStep(step_number=len(steps)+1, instruction="Heat edges to soften display adhesive."))
            steps.append(RepairStep(step_number=len(steps)+1, instruction="Carefully pry open the display with a spudger."))
            steps.append(RepairStep(step_number=len(steps)+1, instruction="Disconnect old display ribbon cables."))
            steps.append(RepairStep(step_number=len(steps)+1, instruction="Connect new display and test before sealing."))
            
            parts.append(RecommendedPart(
                name=f"OEM Display Replacement for {detection_result.model}",
                estimated_price=135.0,
                mock_link="https://mock-shop.com/buy/display"
            ))
            
        if "Battery" in damage:
            has_battery = True
            if difficulty != "High":
                difficulty = "Medium"
            time_minutes += 30
            cost += 80.0
            steps.append(RepairStep(step_number=len(steps)+1, instruction="Remove display to access battery."))
            steps.append(RepairStep(step_number=len(steps)+1, instruction="Pull battery adhesive tabs carefully."))
            steps.append(RepairStep(step_number=len(steps)+1, instruction="Install new battery and reassemble."))
            
            parts.append(RecommendedPart(
                name=f"High Capacity Battery for {detection_result.model}",
                estimated_price=45.0,
                mock_link="https://mock-shop.com/buy/battery"
            ))
            
    if not issues:
        steps.append(RepairStep(step_number=1, instruction="No repairs needed!"))
        
    if not difficulty:
        difficulty = "None"
        
    return RepairAssistantResult(
        identified_issues=issues if issues else ["None identified"],
        difficulty_level=difficulty,
        estimated_time_minutes=time_minutes,
        estimated_cost=cost,
        steps=steps,
        recommended_parts=parts
    )
