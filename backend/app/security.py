import hashlib, hmac, secrets, time, jwt, bcrypt
from collections import defaultdict, deque
from datetime import datetime, timedelta
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from . import config

bearer = HTTPBearer(auto_error=False)

def _secret():
    if len(config.JWT_SECRET) < 16:
        raise HTTPException(500, "Server is not configured (JWT_SECRET).")
    return config.JWT_SECRET

def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode()[:72], bcrypt.gensalt()).decode()

def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode()[:72], h.encode())
    except ValueError:
        return False

def make_token(sub: str, role: str, hours: int = 12) -> str:
    return jwt.encode({"sub": sub, "role": role, "exp": datetime.utcnow() + timedelta(hours=hours)}, _secret(), algorithm="HS256")

def decode(creds):
    if not creds:
        raise HTTPException(401, "Not authenticated")
    try:
        return jwt.decode(creds.credentials, _secret(), algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token")

def require_admin(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    d = decode(creds)
    if d.get("role") != "admin":
        raise HTTPException(403, "Admin only")
    return d

def require_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    d = decode(creds)
    if d.get("role") != "user":
        raise HTTPException(403, "Customer login required")
    return d

def optional_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    try:
        d = decode(creds)
        return d if d.get("role") == "user" else None
    except HTTPException:
        return None

def otp_hash(code: str) -> str:
    return hmac.new(_secret().encode(), code.encode(), hashlib.sha256).hexdigest()

def new_otp() -> str:
    return f"{secrets.randbelow(1000000):06d}"

# Simple in-memory rate limiter (per process). Good enough for the free-tier MVP.
_hits = defaultdict(deque)

def rate_limit(request: Request, bucket: str, limit: int, window: int):
    ip = (request.headers.get("x-forwarded-for") or request.client.host or "?").split(",")[0].strip()
    q = _hits[(bucket, ip)]
    t = time.time()
    while q and q[0] < t - window:
        q.popleft()
    if len(q) >= limit:
        raise HTTPException(429, "Too many requests. Please try again later.")
    q.append(t)
