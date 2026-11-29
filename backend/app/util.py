import re, smtplib
from datetime import datetime
from decimal import Decimal
from email.message import EmailMessage
from fastapi import HTTPException
from . import config

TAG = re.compile(r"<[^>]*>")
CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")

def clean_text(v, maxlen=None):
    if v is None:
        return ""
    s = CTRL.sub("", TAG.sub("", str(v))).strip()
    return s[:maxlen] if maxlen else s

def safe_url(v: str) -> str:
    v = (v or "").strip()
    if not v:
        return ""
    if v.startswith("/") and not v.startswith("//"):
        return v
    if re.match(r"^https?://", v, re.I):
        return v
    raise HTTPException(422, "URLs must start with https:// or /")

def phone_ok(p: str) -> str:
    d = re.sub(r"[\s\-+()]", "", p or "")
    if not re.fullmatch(r"\d{10,13}", d):
        raise HTTPException(422, "Enter a valid phone number")
    return d

def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-")[:150]

def row_dict(o, extra=None):
    d = {}
    for c in o.__table__.columns:
        v = getattr(o, c.name)
        if isinstance(v, Decimal):
            v = float(v)
        elif isinstance(v, datetime):
            v = v.isoformat()
        if c.name in ("password_hash", "code_hash"):
            continue
        d[c.name] = v
    if extra:
        d.update(extra)
    return d

def smtp_ready() -> bool:
    return bool(config.SMTP_HOST and config.SMTP_USERNAME and config.SMTP_PASSWORD and config.EMAIL_FROM)

def send_mail(to: str, subject: str, body: str):
    if not smtp_ready():
        raise HTTPException(503, "Email delivery is not configured on the server, so an OTP cannot be sent right now.")
    m = EmailMessage()
    m["From"], m["To"], m["Subject"] = config.EMAIL_FROM, to, subject
    m.set_content(body)
    try:
        with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=15) as s:
            s.starttls()
            s.login(config.SMTP_USERNAME, config.SMTP_PASSWORD)
            s.send_message(m)
    except Exception:
        raise HTTPException(503, "Could not send the email. Please try again later.")
