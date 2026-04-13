import requests
from bs4 import BeautifulSoup
from models import ChatRequest, ChatResponse
import re

def fetch_web_repair_steps(device_model: str, issue: str) -> str:
    query = f"{device_model} {issue} repair steps instructions"
    url = 'https://html.duckduckgo.com/html/'
    headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    try:
        res = requests.post(url, headers=headers, data={'q': query}, timeout=5)
        res.raise_for_status()
        soup = BeautifulSoup(res.text, 'html.parser')
        
        snippets = []
        for a in soup.find_all('a', class_='result__snippet'):
            text = a.text.strip()
            if text:
                snippets.append(text)
        
        if not snippets:
            return ""
            
        steps = []
        for snippet in snippets[:4]:
            clean_text = re.sub(r'\s+', ' ', snippet)
            steps.append(f"<li>{clean_text}</li>")
            
        if steps:
            return "<strong>🔧 Repair Steps (from web)</strong><ul style='margin-top: 0.5rem; padding-left: 1.25rem;'>" + "".join(steps) + "</ul>"
        return ""
    except Exception as e:
        print(f"Search error: {e}")
        return ""

def get_chat_response(request: ChatRequest) -> ChatResponse:
    query = request.query.lower()
    device_context = f"{request.brand} {request.model}"
    
    fallback_reply = ""
    issue_type = ""
    
    if "screen" in query or "display" in query or "glass" in query:
        issue_type = "screen replacement"
        if "Screen Damage" in request.damage_identified:
            fallback_reply = f"I see your {device_context} has confirmed screen damage. Estimated cost: ₹12,450. Difficulty: High."
        else:
            fallback_reply = f"An OEM screen replacement for {device_context} costs roughly ₹12,450. It's a high-difficulty repair."
            
    elif "battery" in query or "power" in query or "charge" in query:
        issue_type = "battery replacement"
        if "Battery Degradation" in request.damage_identified or "Battery < 85%" in request.damage_identified:
            fallback_reply = f"Your {device_context} shows battery degradation. Replacement kit: ₹6,640. Moderate repair."
        else:
            fallback_reply = f"A battery replacement typically costs ₹6,640. Avoid puncturing the cell."
            
    elif "cost" in query or "price" in query or "expensive" in query:
        fallback_reply = f"Base costs for {device_context}: Battery ₹6,640, Screen ₹12,450, Back Glass ₹8,300."
    elif "water" in query or "liquid" in query:
        issue_type = "water damage cleaning"
        fallback_reply = f"For {device_context} liquid damage, power off immediately. Ultrasonic cleaning costs ~₹8,000+."
    elif "hello" in query or "hi" in query or "help" in query:
        return ChatResponse(reply=f"Hello! I am your AI Repair Assistant for your {request.condition} {device_context}. Ask me about repairing specific parts.")
    else:
        issue_type = query
        fallback_reply = f"Let me look up generic steps for {device_context} {query}."

    if issue_type:
        web_steps = fetch_web_repair_steps(device_context, issue_type)
        if web_steps:
             reply = f"{fallback_reply}<br><br>{web_steps}"
             return ChatResponse(reply=reply)
             
    if fallback_reply:
         return ChatResponse(reply=fallback_reply)
         
    return ChatResponse(reply=f"Could you clarify if you need help with the screen, battery, or general repair for your {device_context}?")
