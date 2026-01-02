import os

class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "supersecret-key-change-me")
    TIMEZONE = "Asia/Kolkata"
    # Path to our "JS"-style JSON database file (lowdb-like schema)
    DB_PATH = os.path.join(os.path.dirname(__file__), "database", "db.json")
    UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")

os.makedirs(os.path.join(os.path.dirname(__file__), "database"), exist_ok=True)
os.makedirs(os.path.join(os.path.dirname(__file__), "uploads"), exist_ok=True) 