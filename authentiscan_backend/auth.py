"""Password hashing + JWT helpers."""
import hashlib, hmac, os, time
import jwt
from fastapi import Header, HTTPException

SECRET = os.getenv("JWT_SECRET", "dev-secret-change-me")
ADMIN_EMAILS = [e.strip().lower() for e in os.getenv("ADMIN_EMAILS", "").split(",") if e.strip()]


def hash_password(pw):
    salt = os.urandom(16)
    return salt.hex() + "$" + hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, 200_000).hex()


def check_password(pw, stored):
    salt, h = stored.split("$")
    return hmac.compare_digest(hashlib.pbkdf2_hmac("sha256", pw.encode(), bytes.fromhex(salt), 200_000).hex(), h)


def make_token(user):
    return jwt.encode({"sub": str(user["id"]), "email": user["email"], "role": user["role"],
                       "exp": int(time.time()) + 7 * 86400}, SECRET, algorithm="HS256")


def optional_user(authorization: str | None = Header(None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    try:
        return jwt.decode(authorization[7:], SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


def require_user(authorization: str | None = Header(None)):
    u = optional_user(authorization)
    if not u:
        raise HTTPException(401, "Please log in.")
    return u


def require_admin(authorization: str | None = Header(None)):
    u = require_user(authorization)
    if u.get("role") != "admin":
        raise HTTPException(403, "Admin access required.")
    return u
