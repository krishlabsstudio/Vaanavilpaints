from sqlalchemy.orm import Session
from . import config
from .models import SiteSetting

DEFAULTS = {
    "business_name": "Vaanavil Paints",
    "address": "Vaanavil Paints, Main Rd, Muthumalaipuram Road, Packialakshmipuram, Poolangulam, Tamil Nadu 627851, India",
    "phone_primary": "9655846582",
    "phone_company": "9566311481",
    "email": "info.vaanavil@gmail.com",
    "email_extra": "2000s.krishnan@gmail.com",
    "whatsapp_number": config.OFFICIAL_WHATSAPP_DEFAULT,
    "maps_url": "https://maps.app.goo.gl/GzAjSxBU96JJVmC79",
    "business_hours": "",
    "instagram": "https://www.instagram.com/vaanavil_paints?gwpx=ampnMG41ZXh3ODBh",
    "youtube": "https://youtube.com/@vaanavilpaints?si=PWgbmyxjnYiT_cXz",
    "telegram": "https://t.me/vaanavil_paint",
    "hero_title": "Colour Your Dreams",
    "hero_subtitle": "Paint products and home painting services from Poolangulam, Tenkasi District.",
    "about_text": "Vaanavil Paints sells its own brand of paints and offers home painting services from Poolangulam, Alangulam Taluk, Tenkasi District, Tamil Nadu.",
    "privacy_text": "",
    "terms_text": "",
    "otp_override": "",
    "popup_enabled": "false",
    "popup_android_url": "",
    "popup_icon": "/images/vaanavil-paints-brand-circle.webp",
    "popup_title": "Get the Vaanavil Paints app",
    "popup_description": "Browse paints and colour ideas faster on your phone.",
    "favicon_url": "/favicon.ico",
    "favicon_version": "1",
    "seo_site_title": "Vaanavil Paints | Paint Shop & Home Painting in Poolangulam, Tenkasi",
    "seo_default_description": "Vaanavil Paints in Poolangulam, Tenkasi District: interior and exterior paints, colour ideas and home painting enquiries.",
    "seo_og_image": "/images/vaanavil-paints-brand-circle.webp",
    "seo_canonical_base": "",
    "seo_noindex_all": "false",
    "gsc_verification": "",
    "bing_verification": "",
    "ga4_id": "",
    "calc_coverage_sqft_per_litre": "",
    "calc_opening_deduction_pct": "",
}
PRIVATE = {"otp_override"}

def all_settings(db: Session) -> dict:
    out = dict(DEFAULTS)
    for r in db.query(SiteSetting).all():
        if r.key in DEFAULTS and r.value is not None:
            out[r.key] = r.value
    return out

def get(db: Session, key: str) -> str:
    r = db.get(SiteSetting, key)
    return r.value if r and r.value is not None else DEFAULTS.get(key, "")

def put(db: Session, key: str, value: str):
    if key not in DEFAULTS:
        return
    r = db.get(SiteSetting, key)
    if r:
        r.value = value
    else:
        db.add(SiteSetting(key=key, value=value))

def otp_enabled(db: Session) -> bool:
    ov = get(db, "otp_override").strip().lower()
    if ov in ("true", "false"):
        return ov == "true"
    return config.OTP_ENABLED

def site_base(db: Session) -> str:
    return (get(db, "seo_canonical_base") or config.SITE_URL).rstrip("/")
