from datetime import datetime
from xml.sax.saxutils import escape
from fastapi import APIRouter, Depends, Request
from fastapi.responses import Response
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import *
from .. import settings_store as S

router = APIRouter()

STATIC = ["", "/about", "/products", "/services", "/services/interior-painting", "/services/exterior-painting",
          "/colour-combinations", "/gallery", "/paint-calculator", "/contact", "/blog"]
# Tamil UI versions exist for these core pages only (see frontend i18n).
TA_STATIC = {"", "/products", "/services", "/colour-combinations", "/paint-calculator", "/contact"}

def _base(db, request):
    return S.site_base(db) or str(request.base_url).rstrip("/")

@router.get("/sitemap.xml")
def sitemap(request: Request, db: Session = Depends(get_db)):
    base = _base(db, request)
    entries = []  # (path_without_lang, langs, lastmod)
    for p in STATIC:
        entries.append((p, ["en", "ta"] if p in TA_STATIC else ["en"], None))
    for pr in db.query(Product).filter(Product.active == True): entries.append((f"/products/{pr.slug}", ["en"], None))
    for c in db.query(ColourCombination).filter(ColourCombination.active == True): entries.append((f"/colour-combinations/{c.slug}", ["en"], None))
    noidx = {r.path for r in db.query(PageSEO).filter(PageSEO.noindex == True)}
    for b in db.query(BlogPost).filter(BlogPost.published == True): entries.append((f"/blog/{b.slug}", [b.lang], b.publish_date))
    for l in db.query(LocationPage).filter(LocationPage.published == True): entries.append((f"/locations/{l.slug}", [l.lang], None))
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for path, langs, lm in entries:
        if path in noidx or S.get(db, "seo_noindex_all") == "true": continue
        for lg in langs:
            out.append(f"<url><loc>{escape(base + '/' + lg + path)}</loc>")
            if lm: out.append(f"<lastmod>{lm.date().isoformat()}</lastmod>")
            if len(langs) > 1:
                for l2 in langs: out.append(f'<xhtml:link rel="alternate" hreflang="{l2}" href="{escape(base + "/" + l2 + path)}"/>')
                out.append(f'<xhtml:link rel="alternate" hreflang="x-default" href="{escape(base + "/en" + path)}"/>')
            out.append("</url>")
    out.append("</urlset>")
    return Response("\n".join(out), media_type="application/xml")

@router.get("/robots.txt")
def robots(request: Request, db: Session = Depends(get_db)):
    base = _base(db, request)
    if S.get(db, "seo_noindex_all") == "true":
        body = "User-agent: *\nDisallow: /\n"
    else:
        body = ("User-agent: *\nAllow: /\n" + "".join(f"Disallow: /{lg}{p}\n" for lg in ("en", "ta") for p in ("/cart", "/checkout", "/login", "/register", "/verify-otp", "/account"))
                + "Disallow: /admin\n" + f"\nSitemap: {base}/sitemap.xml\n")
    return Response(body, media_type="text/plain")
