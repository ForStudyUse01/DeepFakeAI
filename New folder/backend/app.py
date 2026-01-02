import os, io, datetime, base64, math, re
from urllib.parse import urlparse
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from pymongo import MongoClient, ASCENDING, DESCENDING
from passlib.hash import bcrypt
import jwt
from jwt import ExpiredSignatureError, InvalidTokenError
from dotenv import load_dotenv
import qrcode

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
JWT_SECRET = os.getenv("JWT_SECRET", "dev_secret")
BASE_URL = os.getenv("BASE_URL", "http://localhost:5000")

app = Flask(__name__)
CORS(app)

client = None
db = None
if MONGO_URI:
    client = MongoClient(MONGO_URI)
    db = client["safereturn"]
else:
    # fallback for local demo without MongoDB
    import mongomock
    client = mongomock.MongoClient()
    db = client["safereturn"]
users = db["users"]
items = db["items"]
claims = db["claims"]

# indexes
items.create_index([("status", ASCENDING), ("created_at", DESCENDING)])
items.create_index([("zone", ASCENDING), ("category", ASCENDING)])
claims.create_index([("status", ASCENDING), ("created_at", DESCENDING)])

ROLES = ("citizen", "police", "admin")

def create_token(uid, role):
    payload = {
        "uid": str(uid),
        "role": role,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=3)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def auth_required(roles=None):
    def wrapper(fn):
        def inner(*args, **kwargs):
            token = request.headers.get("Authorization", "").replace("Bearer ", "")
            if not token:
                return jsonify({"error":"missing token"}), 401
            try:
                data = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
            except (ExpiredSignatureError, InvalidTokenError):
                return jsonify({"error":"invalid or expired token"}), 401
            if roles and data.get("role") not in roles:
                return jsonify({"error":"forbidden"}), 403
            request.user = data
            return fn(*args, **kwargs)
        inner.__name__ = fn.__name__
        return inner
    return wrapper

def normalize(s):
    return "".join(ch.lower() if ch.isalnum() or ch.isspace() else " " for ch in (s or "")).split()

def simple_similarity(a, b):
    sa, sb = set(normalize(a)), set(normalize(b))
    if not sa or not sb: return 0.0
    inter = len(sa & sb)
    return inter / math.sqrt(len(sa) * len(sb))

@app.get("/")
def root():
    return jsonify({
        "service": "safereturn-backend",
        "ok": True,
        "docs": [
            "/api/health",
            "/api/items",
            "/api/claims",
            "/api/analytics/summary",
            "/api/alerts",
        ]
    })

@app.get("/api/health")
def health():
    return jsonify({
        "ok": True,
        "time": datetime.datetime.utcnow().isoformat() + "Z"
    })

def obj_id(val):
    return __import__("bson").ObjectId(val)

@app.post("/api/auth/register")
def register():
    data = request.json or {}
    name = data.get("name")
    email = (data.get("email") or "").lower().strip()
    password = data.get("password")
    role = data.get("role","citizen")
    if role not in ROLES: role = "citizen"
    if not (name and email and password):
        return jsonify({"error":"name, email, password required"}), 400
    if users.find_one({"email": email}):
        return jsonify({"error":"email already registered"}), 409
    uid = users.insert_one({
        "name": name,
        "email": email,
        "password": bcrypt.hash(password),
        "role": role,
        "points": 0,
        "created_at": datetime.datetime.utcnow()
    }).inserted_id
    return jsonify({"token": create_token(uid, role), "role": role})

@app.post("/api/auth/login")
def login():
    data = request.json or {}
    email = (data.get("email") or "").lower().strip()
    password = data.get("password") or ""
    u = users.find_one({"email": email})
    if not u or not bcrypt.verify(password, u["password"]):
        return jsonify({"error":"invalid credentials"}), 401
    return jsonify({"token": create_token(u["_id"], u["role"]), "role": u["role"], "name": u["name"]})

@app.post("/api/items")
@auth_required()
def add_item():
    data = request.json or {}
    required = ["title","description","category","zone","status","urgency"]
    if not all(data.get(k) for k in required):
        return jsonify({"error":"missing fields"}), 400
    doc = {
        "user_id": request.user["uid"],
        "title": data["title"],
        "description": data["description"],
        "category": data["category"],      # Electronics, IDs, Books, Keys, Others
        "zone": data["zone"],              # City zone/area
        "status": data["status"],          # "lost" or "found"
        "urgency": data["urgency"],        # "normal" | "urgent" | "critical"
        "image_url": data.get("image_url"),# store URL for simplicity
        "created_at": datetime.datetime.utcnow(),
        "verified_by_police": False,
        "claimed": False
    }
    iid = items.insert_one(doc).inserted_id

    # naive "AI" suggestions: find potential matches opposite status
    opposite = "found" if doc["status"] == "lost" else "lost"
    candidates = list(items.find({"status": opposite, "zone": doc["zone"]}).limit(50))
    scored = []
    for c in candidates:
        score = max(
            simple_similarity(doc["title"], c.get("title","")),
            simple_similarity(doc["description"], c.get("description",""))
        )
        if score >= 0.35:  # threshold tweakable
            scored.append({"id": str(c["_id"]), "title": c["title"], "zone": c["zone"], "score": round(score,2), "image_url": c.get("image_url")})
    return jsonify({"id": str(iid), "suggested_matches": scored})

@app.get("/api/items")
def list_items():
    params = request.args
    filt = {}
    # Case-insensitive exact match for structured filters
    status = params.get("status")
    category = params.get("category")
    zone = params.get("zone")
    urgency = params.get("urgency")
    if status:
        filt["status"] = {"$regex": f"^{re.escape(status)}$", "$options": "i"}
    if category:
        filt["category"] = {"$regex": f"^{re.escape(category)}$", "$options": "i"}
    if zone:
        filt["zone"] = {"$regex": f"^{re.escape(zone)}$", "$options": "i"}
    if urgency:
        filt["urgency"] = {"$regex": f"^{re.escape(urgency)}$", "$options": "i"}

    # Keyword search across title/description (case-insensitive contains)
    qtext = params.get("q")
    if qtext:
        filt["$or"] = [
            {"title": {"$regex": re.escape(qtext), "$options": "i"}},
            {"description": {"$regex": re.escape(qtext), "$options": "i"}},
        ]

    cursor = items.find(filt).sort("created_at", DESCENDING).limit(200)
    out = []
    for d in cursor:
        d["id"] = str(d.pop("_id"))
        out.append(d)
    return jsonify(out)

@app.post("/api/claims")
@auth_required()
def create_claim():
    data = request.json or {}
    item_id = data.get("item_id")
    message = data.get("message","")
    if not item_id:
        return jsonify({"error":"item_id required"}), 400
    it = items.find_one({"_id": obj_id(item_id)})
    if not it:
        return jsonify({"error":"item not found"}), 404
    cid = claims.insert_one({
        "item_id": item_id,
        "claimant": request.user["uid"],
        "message": message,
        "status": "pending",
        "created_at": datetime.datetime.utcnow()
    }).inserted_id
    return jsonify({"id": str(cid)})

@app.get("/api/claims")
@auth_required()
def list_claims():
    q = request.args
    status = q.get("status")
    filt = {}
    if status:
        filt["status"] = status
    # Citizens see only their claims; police/admin can see all
    if request.user.get("role") not in ("police", "admin"):
        filt["claimant"] = request.user["uid"]
    cursor = claims.find(filt).sort("created_at", DESCENDING).limit(200)
    out = []
    for c in cursor:
        c["id"] = str(c.pop("_id"))
        it = items.find_one({"_id": obj_id(c["item_id"])})
        c["item"] = {
            "title": it["title"],
            "zone": it["zone"],
            "status": it["status"],
            "image_url": it.get("image_url"),
            "category": it["category"],
        } if it else None
        out.append(c)
    return jsonify(out)

@app.post("/api/claims/verify")
@auth_required(roles=["police","admin"])
def verify_claim():
    data = request.json or {}
    cid = data.get("claim_id"); approve = data.get("approve", False)
    if not cid:
        return jsonify({"error":"claim_id required"}), 400
    cl = claims.find_one({"_id": obj_id(cid)})
    if not cl: return jsonify({"error":"claim not found"}), 404
    claims.update_one({"_id": cl["_id"]}, {"$set": {"status": "approved" if approve else "rejected", "verified_by": request.user["uid"], "verified_at": datetime.datetime.utcnow()}})
    if approve:
        items.update_one({"_id": obj_id(cl["item_id"])}, {"$set": {"claimed": True, "verified_by_police": True}})
        # reward helper points if item was "found" by someone
        it = items.find_one({"_id": obj_id(cl["item_id"])})
        if it and it["status"] == "found":
            users.update_one({"_id": obj_id(it["user_id"])}, {"$inc": {"points": 10}})
    return jsonify({"ok": True})

@app.get("/api/analytics/summary")
def analytics_summary():
    # counts by zone+status and category+status
    zone_counts = {}
    for d in items.aggregate([
        {"$group": {"_id": {"zone": "$zone", "status": "$status"}, "count": {"$sum": 1}}}
    ]):
        z = d["_id"]["zone"] or "Unknown"
        s = d["_id"]["status"]
        zone_counts.setdefault(z, {})[s] = d["count"]
    category_counts = {}
    for d in items.aggregate([
        {"$group": {"_id": {"category": "$category", "status": "$status"}, "count": {"$sum": 1}}}
    ]):
        c = d["_id"]["category"] or "Others"
        s = d["_id"]["status"]
        category_counts.setdefault(c, {})[s] = d["count"]
    return jsonify({
        "by_zone": zone_counts,
        "by_category": category_counts
    })

@app.get("/api/alerts")
@auth_required()
def alerts():
    # For each of the user's items, suggest opposite-status potential matches
    my_items = list(items.find({"user_id": request.user["uid"]}).sort("created_at", DESCENDING).limit(50))
    suggestions = []
    for it in my_items:
        opposite = "found" if it["status"] == "lost" else "lost"
        candidates = list(items.find({"status": opposite, "zone": it["zone"]}).limit(50))
        for c in candidates:
            score = max(
                simple_similarity(it.get("title", ""), c.get("title", "")),
                simple_similarity(it.get("description", ""), c.get("description", ""))
            )
            if score >= 0.4:
                suggestions.append({
                    "source_item_id": str(it["_id"]),
                    "match_item_id": str(c["_id"]),
                    "score": round(score, 2),
                    "title": c.get("title"),
                    "zone": c.get("zone"),
                    "status": c.get("status"),
                    "image_url": c.get("image_url")
                })
    # return top 20 by score
    suggestions.sort(key=lambda x: x["score"], reverse=True)
    return jsonify(suggestions[:20])

@app.get("/api/qr/<item_id>")
def make_qr(item_id):
    # Generates QR that links to a minimal, privacy-safe item view URL
    url = f"{BASE_URL}/public/item/{item_id}"
    img = qrcode.make(url)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return send_file(buf, mimetype="image/png")

@app.get("/public/item/<item_id>")
def public_item(item_id):
    it = items.find_one({"_id": obj_id(item_id)})
    if not it: return "Item not found", 404
    safe = {
        "title": it["title"],
        "description": it["description"],
        "zone": it["zone"],
        "category": it["category"],
        "status": it["status"],
        "image_url": it.get("image_url"),
        "urgency": it["urgency"],
        "claimed": it.get("claimed", False)
    }
    # very simple HTML
    html = f"""
    <html><head><meta name='viewport' content='width=device-width,initial-scale=1'><title>SafeReturn Item</title></head>
    <body style="font-family:Arial;padding:16px">
      <h2>SafeReturn — Item</h2>
      <p><b>Title:</b> {safe['title']}</p>
      <p><b>Status:</b> {safe['status'].title()} | <b>Urgency:</b> {safe['urgency'].title()}</p>
      <p><b>Zone:</b> {safe['zone']} | <b>Category:</b> {safe['category']}</p>
      <p><b>Description:</b> {safe['description']}</p>
      {"<img style='max-width:100%;height:auto' src='"+safe['image_url']+"'>" if safe.get('image_url') else ""}
      <hr>
      <p>To claim or report info, open the main website and search this title.</p>
    </body></html>
    """
    return html

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)))


