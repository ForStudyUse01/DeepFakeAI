import base64
import hashlib
import hmac
import json
import os
import secrets
from datetime import datetime, timezone

from pymongo import MongoClient
from pymongo.errors import DuplicateKeyError


class AuthStore:
    def __init__(self):
        mongo_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
        db_name = os.getenv("MONGODB_DB_NAME", "smartlife_ai")
        self.secret = os.getenv("AUTH_SECRET_KEY", "change-me-in-production")
        self.client = MongoClient(mongo_uri)
        self.db = self.client[db_name]
        self.users = self.db["users"]
        self.users.create_index("email", unique=True)

    @staticmethod
    def _normalize_email(email: str) -> str:
        return email.strip().lower()

    @staticmethod
    def _hash_password(password: str, salt: str) -> str:
        digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000)
        return base64.b64encode(digest).decode("utf-8")

    def _sign_token(self, payload: dict) -> str:
        encoded_payload = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("utf-8")
        signature = hmac.new(self.secret.encode("utf-8"), encoded_payload.encode("utf-8"), hashlib.sha256).hexdigest()
        return f"{encoded_payload}.{signature}"

    def create_user(self, email: str, password: str) -> dict:
        normalized_email = self._normalize_email(email)
        salt = secrets.token_hex(16)
        password_hash = self._hash_password(password, salt)
        now = datetime.now(timezone.utc)

        try:
            result = self.users.insert_one(
                {
                    "email": normalized_email,
                    "password_hash": password_hash,
                    "password_salt": salt,
                    "created_at": now,
                }
            )
        except DuplicateKeyError as exc:
            raise ValueError("Email already exists") from exc

        token = self._sign_token(
            {
                "sub": normalized_email,
                "user_id": str(result.inserted_id),
                "iat": int(now.timestamp()),
            }
        )
        return {
            "user_id": str(result.inserted_id),
            "email": normalized_email,
            "token": token,
        }

    def authenticate_user(self, email: str, password: str) -> dict:
        normalized_email = self._normalize_email(email)
        user = self.users.find_one({"email": normalized_email})
        if not user:
            raise ValueError("Invalid email or password")

        password_hash = self._hash_password(password, user["password_salt"])
        if password_hash != user["password_hash"]:
            raise ValueError("Invalid email or password")

        token = self._sign_token(
            {
                "sub": normalized_email,
                "user_id": str(user["_id"]),
                "iat": int(datetime.now(timezone.utc).timestamp()),
            }
        )
        return {
            "user_id": str(user["_id"]),
            "email": normalized_email,
            "token": token,
        }
