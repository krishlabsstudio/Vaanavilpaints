import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from . import config
from .db import Base, engine, SessionLocal
from .models import AdminUser
from .security import hash_password
from .seed import seed
from .admin_migrate import ensure_columns
from .routers import public, auth, admin, seo

app = FastAPI(title="Vaanavil Paints API", docs_url=None, redoc_url=None, openapi_url=None)

@app.get("/health")
def health_check():
    return {"status": "ok"}

app.add_middleware(CORSMiddleware, allow_origins=config.FRONTEND_ORIGINS, allow_methods=["*"], allow_headers=["*"])

if config.CLOUDINARY_READY:
    import cloudinary
    cloudinary.config(cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"), api_key=os.getenv("CLOUDINARY_API_KEY"),
                      api_secret=os.getenv("CLOUDINARY_API_SECRET"), secure=True)

@app.on_event("startup")
def startup():
    # Schema is created with SQLAlchemy create_all (no migration tool in this MVP; see README for future Alembic upgrade).
    Base.metadata.create_all(engine)
    ensure_columns(engine)  # adds the few new nullable admin columns to existing tables (idempotent)
    db = SessionLocal()
    try:
        seed(db)
        if config.ADMIN_EMAIL and config.ADMIN_PASSWORD and not db.query(AdminUser).first():
            db.add(AdminUser(email=config.ADMIN_EMAIL.lower(), password_hash=hash_password(config.ADMIN_PASSWORD)))
            db.commit()
    finally:
        db.close()

os.makedirs(config.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")
for r in (public.router, auth.router, admin.router, seo.router):
    app.include_router(r)
