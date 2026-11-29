from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import User, AdminUser, OtpRecord, Order
from .. import settings_store as S
import hmac
from ..security import *
from ..util import clean_text, phone_ok, send_mail, smtp_ready, row_dict

router = APIRouter(prefix="/api")

class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str
    password: str = Field(min_length=8, max_length=72)

class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=72)

class VerifyIn(BaseModel):
    email: EmailStr
    code: str = Field(min_length=6, max_length=6)

class ResendIn(BaseModel):
    email: EmailStr

def _issue_otp(db: Session, user: User):
    db.query(OtpRecord).filter(OtpRecord.user_id == user.id).delete()
    code = new_otp()
    db.add(OtpRecord(user_id=user.id, code_hash=otp_hash(code), expires_at=datetime.utcnow() + timedelta(minutes=10)))
    db.flush()
    send_mail(user.email, "Your Vaanavil Paints verification code", f"Your verification code is {code}. It expires in 10 minutes. If you did not request it, ignore this email.")

@router.post("/auth/register")
def register(body: RegisterIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "register", 8, 3600)
    email = body.email.lower()
    phone = phone_ok(body.phone)
    need_otp = S.otp_enabled(db)
    if need_otp and not smtp_ready():
        raise HTTPException(503, "Email delivery is not configured on the server, so an OTP cannot be sent right now.")
    u = db.query(User).filter(User.email == email).first()
    if u and u.is_verified:
        raise HTTPException(409, "An account with this email already exists. Please log in.")
    if not u:
        u = User(email=email, name=clean_text(body.name, 120), phone=phone, password_hash=hash_password(body.password), is_verified=not need_otp)
        db.add(u); db.flush()
    else:
        u.name, u.phone, u.password_hash = clean_text(body.name, 120), phone, hash_password(body.password)
    if need_otp:
        u.is_verified = False
        try:
            _issue_otp(db, u)
        except HTTPException:
            db.rollback(); raise
        db.commit()
        return {"otp_required": True, "email": email}
    u.is_verified = True
    db.commit()
    return {"otp_required": False, "token": make_token(str(u.id), "user"), "name": u.name}

@router.post("/auth/verify-otp")
def verify(body: VerifyIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "otp", 20, 3600)
    u = db.query(User).filter(User.email == body.email.lower()).first()
    rec = db.query(OtpRecord).filter(OtpRecord.user_id == u.id).first() if u else None
    if not u or not rec:
        raise HTTPException(400, "Invalid or expired code")
    if rec.attempts >= 5 or rec.expires_at < datetime.utcnow():
        db.delete(rec); db.commit()
        raise HTTPException(400, "Code expired or too many attempts. Please request a new code.")
    rec.attempts += 1
    if not hmac.compare_digest(rec.code_hash, otp_hash(body.code)):
        db.commit()
        raise HTTPException(400, "Incorrect code")
    u.is_verified = True
    db.delete(rec); db.commit()
    return {"token": make_token(str(u.id), "user"), "name": u.name}

@router.post("/auth/resend-otp")
def resend(body: ResendIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "resend", 5, 3600)
    u = db.query(User).filter(User.email == body.email.lower(), User.is_verified == False).first()
    if u:
        rec = db.query(OtpRecord).filter(OtpRecord.user_id == u.id).first()
        if rec and (datetime.utcnow() - rec.created_at).total_seconds() < 60:
            raise HTTPException(429, "Please wait a minute before requesting another code.")
        _issue_otp(db, u); db.commit()
    return {"ok": True}

@router.post("/auth/login")
def login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "login", 10, 600)
    u = db.query(User).filter(User.email == body.email.lower()).first()
    if not u or not verify_password(body.password, u.password_hash):
        raise HTTPException(401, "Incorrect email or password")
    if not u.is_verified:
        raise HTTPException(403, "Please verify your email first.")
    return {"token": make_token(str(u.id), "user"), "name": u.name}

@router.get("/account/orders")
def my_orders(user=Depends(require_user), db: Session = Depends(get_db)):
    q = db.query(Order).filter(Order.user_id == int(user["sub"])).order_by(Order.created_at.desc()).limit(50)
    return [row_dict(o, {"items": [row_dict(i) for i in o.items]}) for o in q]

@router.post("/admin/login")
def admin_login(body: LoginIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "adminlogin", 8, 600)
    a = db.query(AdminUser).filter(AdminUser.email == body.email.lower()).first()
    if not a or not verify_password(body.password, a.password_hash):
        raise HTTPException(401, "Incorrect email or password")
    return {"token": make_token(str(a.id), "admin", 8)}
