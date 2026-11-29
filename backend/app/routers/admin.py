import io, os, secrets
from datetime import datetime, timedelta
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, Body
from fastapi.responses import Response
from sqlalchemy import or_, func, desc, case
from sqlalchemy.orm import Session, joinedload, selectinload
from PIL import Image
from ..db import get_db
from ..models import *
from .. import settings_store as S, config
from ..security import require_admin, verify_password, hash_password
from ..util import row_dict, clean_text, safe_url, slugify
from ..invoice_pdf import build_invoice_pdf

router = APIRouter(prefix="/api/admin", dependencies=[Depends(require_admin)])

# ---- order workflow -------------------------------------------------------------------------
ORDER_FLOW = ["Pending", "Confirmed", "Processing", "Packed", "Shipped", "Delivered"]
ORDER_STATUSES = ORDER_FLOW + ["Cancelled"]
LEGACY_STATUS = {"New": "Pending", "Completed": "Delivered"}   # rows created by the public checkout / old admin
PAYMENT_STATUSES = ["Unpaid", "Partially Paid", "Paid", "Refunded"]
PAYMENT_METHODS = ["Cash", "UPI", "Bank Transfer", "Card", "Cash on Delivery", "Other"]
ENQUIRY_STATUSES = ["New", "Contacted", "Resolved", "Closed"]
PAINTING_STATUSES = ["New", "Contacted", "Quoted", "Completed", "Closed"]
URL_FIELDS = {"image_url", "after_image_url", "featured_image", "og_image", "canonical_url", "to_path"}

def norm_status(s):
    return LEGACY_STATUS.get(s, s) if s else "Pending"

def db_statuses(norm):
    """All stored values that normalise to `norm` (so filters/counts include legacy rows)."""
    return [norm] + [k for k, v in LEGACY_STATUS.items() if v == norm]

def current_admin(d=Depends(require_admin), db: Session = Depends(get_db)):
    try:
        a = db.get(AdminUser, int(d.get("sub")))
    except (TypeError, ValueError):
        a = None
    return a.email if a else "admin"

def _log(db, who, action, entity, entity_id, summary):
    db.add(AdminActivity(admin_email=who, action=action, entity=entity, entity_id=entity_id, summary=clean_text(summary, 300)))

def _label(o):
    for k in ("title", "name", "path", "from_path", "slug"):
        v = getattr(o, k, None)
        if v: return str(v)
    return f"#{getattr(o, 'id', '')}"

def _ist(dt):
    return dt + timedelta(hours=5, minutes=30)

def coerce(model, data: dict) -> dict:
    out = {}
    for c in model.__table__.columns:
        n = c.name
        if n == "id" or n not in data or n in ("created_at",):
            continue
        v, t = data[n], str(c.type)
        if t.startswith("BOOLEAN"):
            out[n] = bool(v)
        elif t.startswith("INTEGER"):
            out[n] = int(v) if v not in (None, "") else (None if c.nullable else 0)
        elif t.startswith("DATETIME"):
            out[n] = datetime.fromisoformat(str(v).replace("Z", "")) if v else datetime.utcnow()
        elif n in URL_FIELDS:
            out[n] = safe_url(v)
        elif n == "slug":
            out[n] = slugify(v)
        elif n == "path":
            p = clean_text(v, 250)
            out[n] = p if p.startswith("/") else "/" + p
        else:
            out[n] = clean_text(v, getattr(c.type, "length", None))
    return out

# ---- generic CRUD (categories, colours, gallery, blog, locations, page-seo, redirects) ------------
CRUD = {"categories": Category, "colour-combinations": ColourCombination, "gallery": GalleryItem, "blog": BlogPost,
        "locations": LocationPage, "page-seo": PageSEO, "redirects": Redirect}

def _make(name, model):
    @router.get(f"/{name}", name=f"list_{name}")
    def lst(db: Session = Depends(get_db)):
        return [row_dict(r) for r in db.query(model).order_by(model.id.desc() if name in ("blog",) else model.id).all()]

    @router.post(f"/{name}", name=f"create_{name}")
    def create(data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
        d = coerce(model, data)
        if "slug" in model.__table__.columns and not d.get("slug"):
            d["slug"] = slugify(data.get("title") or data.get("name") or "")
        o = model(**d); db.add(o)
        try:
            db.flush(); _log(db, who, "create", name, o.id, f"Created {name}: {_label(o)}"); db.commit()
        except Exception:
            db.rollback(); raise HTTPException(409, "Could not save (duplicate slug/path?)")
        return row_dict(o)

    @router.put(f"/{name}/{{rid}}", name=f"update_{name}")
    def update(rid: int, data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
        o = db.get(model, rid)
        if not o: raise HTTPException(404, "Not found")
        for k, v in coerce(model, data).items(): setattr(o, k, v)
        try:
            _log(db, who, "update", name, o.id, f"Updated {name}: {_label(o)}"); db.commit()
        except Exception:
            db.rollback(); raise HTTPException(409, "Could not save (duplicate slug/path?)")
        return row_dict(o)

    @router.delete(f"/{name}/{{rid}}", name=f"delete_{name}")
    def delete(rid: int, db: Session = Depends(get_db), who: str = Depends(current_admin)):
        o = db.get(model, rid)
        if not o: raise HTTPException(404, "Not found")
        lbl = _label(o); db.delete(o); _log(db, who, "delete", name, rid, f"Deleted {name}: {lbl}"); db.commit(); return {"ok": True}

for _n, _m in CRUD.items():
    _make(_n, _m)

# ---- products with variants ------------------------------------------------------------------
def _variants(p: Product, rows):
    keep = []
    for r in rows or []:
        label = clean_text(r.get("label"), 40)
        if not label: continue
        price = Decimal(str(r.get("price") or 0))
        if price < 0: raise HTTPException(422, "Price cannot be negative")
        v = next((x for x in p.variants if r.get("id") and x.id == r["id"]), None) or ProductVariant()
        v.label, v.litres, v.price = label, Decimal(str(r.get("litres") or 0)), price
        v.stock_qty = int(r["stock_qty"]) if r.get("stock_qty") not in (None, "") else None
        v.active = bool(r.get("active", True))
        keep.append(v)
    p.variants[:] = keep

def _pout(p): return row_dict(p, {"category": p.category.name if p.category else "", "variants": [row_dict(v) for v in p.variants]})

@router.get("/products")
def products(db: Session = Depends(get_db)):
    return [_pout(p) for p in db.query(Product).options(joinedload(Product.variants), joinedload(Product.category)).order_by(Product.display_order, Product.id)]

@router.post("/products")
def product_create(data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
    d = coerce(Product, data)
    if not d.get("slug"): d["slug"] = slugify(d.get("name", ""))
    p = Product(**d); _variants(p, data.get("variants")); db.add(p)
    try:
        db.flush(); _log(db, who, "create", "products", p.id, f"Created product: {p.name}"); db.commit()
    except Exception:
        db.rollback(); raise HTTPException(409, "Could not save (duplicate slug?)")
    return _pout(p)

@router.put("/products/{pid}")
def product_update(pid: int, data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
    p = db.get(Product, pid)
    if not p: raise HTTPException(404, "Not found")
    old_slug = p.slug
    for k, v in coerce(Product, data).items(): setattr(p, k, v)
    if "variants" in data: _variants(p, data["variants"])
    if p.slug != old_slug and not db.query(Redirect).filter(Redirect.from_path == f"/products/{old_slug}").first():
        db.add(Redirect(from_path=f"/products/{old_slug}", to_path=f"/products/{p.slug}"))
    try:
        _log(db, who, "update", "products", p.id, f"Updated product: {p.name}"); db.commit()
    except Exception:
        db.rollback(); raise HTTPException(409, "Could not save (duplicate slug?)")
    return _pout(p)

@router.delete("/products/{pid}")
def product_delete(pid: int, db: Session = Depends(get_db), who: str = Depends(current_admin)):
    p = db.get(Product, pid)
    if not p: raise HTTPException(404, "Not found")
    name = p.name; db.delete(p); _log(db, who, "delete", "products", pid, f"Deleted product: {name}"); db.commit(); return {"ok": True}

# ---- orders --------------------------------------------------------------------------------------
def _dec(x): return Decimal(str(x or 0))

def _parse_day(s):
    try: return datetime.strptime(s, "%Y-%m-%d")
    except (TypeError, ValueError): return None

def _order_summary(o, email, pay_status):
    return row_dict(o, {"status": norm_status(o.status), "email": email or "", "payment_status": pay_status or "",
                        "item_count": sum(i.quantity or 0 for i in o.items), "items": [row_dict(i) for i in o.items]})

@router.get("/orders")
def orders(status: str = "", q: str = "", date_from: str = "", date_to: str = "",
           page: int = Query(1, ge=1), limit: int = Query(25, ge=1, le=100), db: Session = Depends(get_db)):
    qq = (db.query(Order, User.email, OrderMeta.payment_status)
          .outerjoin(User, Order.user_id == User.id).outerjoin(OrderMeta, OrderMeta.order_id == Order.id)
          .options(selectinload(Order.items)))
    if status:
        ns = norm_status(status)
        if ns not in ORDER_STATUSES: raise HTTPException(422, "Invalid status filter")
        qq = qq.filter(Order.status.in_(db_statuses(ns)))
    if q:
        like = f"%{q.strip()}%"
        qq = qq.filter(or_(Order.order_number.like(like), Order.customer_name.like(like), Order.phone.like(like), User.email.like(like)))
    df, dt = _parse_day(date_from), _parse_day(date_to)
    if df: qq = qq.filter(Order.created_at >= df - timedelta(hours=5, minutes=30))          # IST day boundaries
    if dt: qq = qq.filter(Order.created_at < dt + timedelta(days=1) - timedelta(hours=5, minutes=30))
    rows = qq.order_by(Order.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return [_order_summary(o, e, ps) for o, e, ps in rows]

def _order_full(db: Session, o: Order):
    user = db.get(User, o.user_id) if o.user_id else None
    meta = db.get(OrderMeta, o.id)
    events = db.query(OrderEvent).filter(OrderEvent.order_id == o.id).order_by(OrderEvent.created_at, OrderEvent.id).all()
    vids = [i.variant_id for i in o.items if i.variant_id]
    vmap = {}
    if vids:   # one query for every item's product/category (no N+1)
        for v in db.query(ProductVariant).options(joinedload(ProductVariant.product).joinedload(Product.category)).filter(ProductVariant.id.in_(vids)):
            vmap[v.id] = v
    items, subtotal = [], Decimal(0)
    for i in o.items:
        v = vmap.get(i.variant_id); p = v.product if v else None
        sub = _dec(i.unit_price) * (i.quantity or 0); subtotal += sub
        items.append(row_dict(i, {"image_url": (p.image_url if p else "") or "", "category": (p.category.name if p and p.category else ""),
                                  "product_slug": p.slug if p else "", "subtotal": float(sub)}))
    total = _dec(o.total); other = total - subtotal
    m = meta
    s = S.all_settings(db)
    history = [{"kind": "created", "from_status": None, "to_status": "Pending", "note": "Order placed", "admin_email": None,
                "created_at": o.created_at.isoformat() if o.created_at else None}]
    history += [row_dict(e) for e in events]
    return {
        "order": {"id": o.id, "order_number": o.order_number, "created_at": o.created_at.isoformat() if o.created_at else None,
                  "status": norm_status(o.status), "notes": o.notes or "", "admin_notes": (m.admin_notes if m else "") or ""},
        "customer": {"user_id": o.user_id, "name": o.customer_name, "phone": o.phone, "email": user.email if user else "",
                     "address": o.address or "", "city": (m.ship_city if m else "") or "", "district": (m.ship_district if m else "") or "",
                     "state": (m.ship_state if m else "") or "", "pincode": (m.ship_pincode if m else "") or ""},
        "payment": {"status": (m.payment_status if m else "") or "", "method": (m.payment_method if m else "") or "",
                    "reference": (m.payment_reference if m else "") or ""},
        "items": items, "subtotal": float(subtotal), "other_charges": float(other), "total": float(total),
        "history": history, "flow": ORDER_FLOW,
        "company": {k: s.get(k, "") for k in ("business_name", "address", "phone_primary", "phone_company", "email", "whatsapp_number")},
        "generated_at": datetime.utcnow(),
    }

def _get_order(db, oid):
    o = db.query(Order).options(selectinload(Order.items)).filter(Order.id == oid).first()
    if not o: raise HTTPException(404, "Order not found")
    return o

@router.get("/orders/{oid}")
def order_detail(oid: int, db: Session = Depends(get_db)):
    d = _order_full(db, _get_order(db, oid)); d["generated_at"] = d["generated_at"].isoformat(); return d

@router.patch("/orders/{oid}")
def order_update(oid: int, data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
    o = _get_order(db, oid)
    m = db.get(OrderMeta, oid)
    if not m:
        m = OrderMeta(order_id=oid); db.add(m)
    note = clean_text(data.get("note"), 500)
    if "status" in data:
        new = norm_status(str(data["status"]).strip())
        if new not in ORDER_STATUSES: raise HTTPException(422, "Invalid status")
        cur = norm_status(o.status)
        if new != cur:
            o.status = new
            db.add(OrderEvent(order_id=oid, kind="status", from_status=cur, to_status=new, note=note or None, admin_email=who))
            _log(db, who, "update", "orders", oid, f"Order {o.order_number}: {cur} → {new}")
        elif o.status != new:
            o.status = new      # silently upgrade a legacy value ("New"/"Completed"), no history entry
    if "admin_notes" in data:
        v = clean_text(data["admin_notes"], 4000)
        if v != (m.admin_notes or ""):
            m.admin_notes = v
            db.add(OrderEvent(order_id=oid, kind="note", note="Admin notes updated", admin_email=who))
    pay_changed = []
    for k, allowed, label in (("payment_status", PAYMENT_STATUSES, "status"), ("payment_method", PAYMENT_METHODS, "method")):
        if k in data:
            v = clean_text(data[k], 40)
            if v and v not in allowed: raise HTTPException(422, f"Invalid payment {label}")
            if v != (getattr(m, k) or ""): setattr(m, k, v); pay_changed.append(f"{label}: {v or 'cleared'}")
    if "payment_reference" in data:
        v = clean_text(data["payment_reference"], 120)
        if v != (m.payment_reference or ""): m.payment_reference = v; pay_changed.append("reference updated")
    if pay_changed:
        db.add(OrderEvent(order_id=oid, kind="payment", note="Payment " + "; ".join(pay_changed), admin_email=who))
    ship_changed = False
    for k, ln in (("ship_city", 120), ("ship_district", 120), ("ship_state", 120), ("ship_pincode", 10)):
        if k in data:
            v = clean_text(data[k], ln)
            if k == "ship_pincode" and v and not v.isdigit(): raise HTTPException(422, "Pincode must contain digits only")
            if v != (getattr(m, k) or ""): setattr(m, k, v); ship_changed = True
    if ship_changed:
        db.add(OrderEvent(order_id=oid, kind="delivery", note="Delivery details updated", admin_email=who))
    try:
        db.commit()
    except Exception:
        db.rollback(); raise HTTPException(500, "Could not save order changes")
    d = _order_full(db, o); d["generated_at"] = d["generated_at"].isoformat(); d["ok"] = True
    return d

@router.get("/orders/{oid}/invoice.pdf")
def order_invoice_pdf(oid: int, db: Session = Depends(get_db)):
    d = _order_full(db, _get_order(db, oid))
    d["order"]["created_at"] = _parse_iso(d["order"]["created_at"])
    pdf = build_invoice_pdf(d)
    fn = "".join(ch for ch in d["order"]["order_number"] if ch.isalnum() or ch in "-_")
    return Response(pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="invoice-{fn}.pdf"', "Cache-Control": "no-store"})

def _parse_iso(s):
    try: return datetime.fromisoformat(s) if s else None
    except ValueError: return None

# ---- enquiries -------------------------------------------------------------------------------------
@router.get("/painting-enquiries")
def painting(page: int = Query(1, ge=1), db: Session = Depends(get_db)):
    return [row_dict(e) for e in db.query(PaintingEnquiry).order_by(PaintingEnquiry.created_at.desc()).offset((page - 1) * 100).limit(100)]

def _enq_update(model, kind, statuses, eid, data, db, who):
    e = db.get(model, eid)
    if not e: raise HTTPException(404, "Not found")
    if "status" in data:
        st = clean_text(data.get("status"), 20)
        if st not in statuses: raise HTTPException(422, "Invalid status")
        if st != e.status:
            _log(db, who, "update", kind, eid, f"{kind} #{eid} ({e.name}): {e.status} → {st}"); e.status = st
    if "admin_notes" in data:
        v = clean_text(data["admin_notes"], 4000)
        if v != (e.admin_notes or ""):
            e.admin_notes = v; _log(db, who, "update", kind, eid, f"{kind} #{eid} ({e.name}): notes updated")
    try: db.commit()
    except Exception:
        db.rollback(); raise HTTPException(500, "Could not save changes")
    return row_dict(e) | {"ok": True}

@router.patch("/painting-enquiries/{eid}")
def painting_status(eid: int, data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
    return _enq_update(PaintingEnquiry, "painting-enquiries", PAINTING_STATUSES, eid, data, db, who)

@router.get("/enquiries")
def enquiries(db: Session = Depends(get_db)):
    return [row_dict(e) for e in db.query(CustomerEnquiry).order_by(CustomerEnquiry.created_at.desc()).limit(200)]

@router.patch("/enquiries/{eid}")
def enquiry_update(eid: int, data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
    return _enq_update(CustomerEnquiry, "enquiries", ENQUIRY_STATUSES, eid, data, db, who)

# ---- customers ---------------------------------------------------------------------------------------
def _spent():
    return func.coalesce(func.sum(case((Order.status != "Cancelled", Order.total), else_=0)), 0)

@router.get("/customers")
def customers(q: str = "", db: Session = Depends(get_db)):
    agg = {r[0]: r for r in db.query(Order.user_id, func.count(Order.id), _spent(), func.max(Order.created_at))
           .filter(Order.user_id.isnot(None)).group_by(Order.user_id).all()}
    qq = db.query(User)
    if q:
        like = f"%{q.strip()}%"; qq = qq.filter(or_(User.name.like(like), User.email.like(like), User.phone.like(like)))
    out = []
    for u in qq.order_by(User.created_at.desc()).limit(500):
        a = agg.get(u.id)
        out.append(row_dict(u, {"order_count": a[1] if a else 0, "total_spent": float(a[2]) if a else 0.0,
                                "last_order_at": a[3].isoformat() if a and a[3] else None}))
    return out

@router.get("/customers/{uid}")
def customer_detail(uid: int, db: Session = Depends(get_db)):
    u = db.get(User, uid)
    if not u: raise HTTPException(404, "Customer not found")
    orders_ = db.query(Order).options(selectinload(Order.items)).filter(Order.user_id == uid).order_by(Order.created_at.desc()).limit(200).all()
    addrs = db.query(UserAddress).filter(UserAddress.user_id == uid).order_by(UserAddress.is_default.desc(), UserAddress.id.desc()).all()
    live = [o for o in orders_ if norm_status(o.status) != "Cancelled"]
    return {"customer": row_dict(u), "addresses": [row_dict(a) for a in addrs],
            "order_count": len(orders_), "total_spent": float(sum((_dec(o.total) for o in live), Decimal(0))),
            "orders": [{"id": o.id, "order_number": o.order_number, "total": float(_dec(o.total)), "status": norm_status(o.status),
                        "created_at": o.created_at.isoformat() if o.created_at else None, "item_count": sum(i.quantity or 0 for i in o.items)} for o in orders_]}

# ---- dashboard / notifications / profile -------------------------------------------------------------
@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):
    counts = {}
    for st, n in db.query(Order.status, func.count(Order.id)).group_by(Order.status).all():
        counts[norm_status(st)] = counts.get(norm_status(st), 0) + n
    status_counts = [{"status": s, "count": counts.get(s, 0)} for s in ORDER_STATUSES]
    orders_total = sum(counts.values())
    revenue = db.query(func.coalesce(func.sum(Order.total), 0)).filter(Order.status != "Cancelled").scalar()
    since = datetime.utcnow() - timedelta(days=30)
    days = {}
    for i in range(30):
        d = (_ist(datetime.utcnow()) - timedelta(days=29 - i)).date(); days[d] = {"date": d.isoformat(), "orders": 0, "revenue": 0.0}
    for ca, tot, st in db.query(Order.created_at, Order.total, Order.status).filter(Order.created_at >= since - timedelta(days=1)).all():
        d = _ist(ca).date()
        if d in days:
            days[d]["orders"] += 1
            if st != "Cancelled": days[d]["revenue"] += float(tot or 0)
    recent = (db.query(Order, User.email).outerjoin(User, Order.user_id == User.id).options(selectinload(Order.items))
              .order_by(Order.created_at.desc()).limit(6).all())
    best = (db.query(OrderItem.product_name, func.sum(OrderItem.quantity), func.sum(OrderItem.unit_price * OrderItem.quantity))
            .join(Order, Order.id == OrderItem.order_id).filter(Order.status != "Cancelled")
            .group_by(OrderItem.product_name).order_by(desc(func.sum(OrderItem.quantity))).limit(5).all())
    enq = [{"type": "Contact", "id": e.id, "name": e.name, "phone": e.phone, "text": e.message, "status": e.status, "created_at": e.created_at}
           for e in db.query(CustomerEnquiry).order_by(CustomerEnquiry.created_at.desc()).limit(5)]
    enq += [{"type": "Painting", "id": e.id, "name": e.name, "phone": e.phone, "text": f"{e.service_type or ''} · {e.location or ''}".strip(" ·"), "status": e.status, "created_at": e.created_at}
            for e in db.query(PaintingEnquiry).order_by(PaintingEnquiry.created_at.desc()).limit(5)]
    enq.sort(key=lambda x: x["created_at"] or datetime.min, reverse=True)
    for e in enq: e["created_at"] = e["created_at"].isoformat() if e["created_at"] else None
    activity = db.query(AdminActivity).order_by(AdminActivity.created_at.desc(), AdminActivity.id.desc()).limit(10).all()
    contact_total = db.query(CustomerEnquiry).count(); paint_total = db.query(PaintingEnquiry).count()
    return {
        "orders_total": orders_total, "orders_new": counts.get("Pending", 0), "orders_pending": counts.get("Pending", 0),
        "orders_completed": counts.get("Delivered", 0), "orders_cancelled": counts.get("Cancelled", 0),
        "revenue": float(revenue or 0), "painting_new": db.query(PaintingEnquiry).filter(PaintingEnquiry.status == "New").count(),
        "enquiries_total": contact_total, "painting_total": paint_total, "enquiries_all": contact_total + paint_total,
        "customers": db.query(User).count(), "products": db.query(Product).count(),
        "status_counts": status_counts, "sales_series": list(days.values()),
        "recent_orders": [_order_summary(o, e, None) | {"items": []} for o, e in recent],
        "recent_enquiries": enq[:6],
        "best_sellers": [{"name": n, "quantity": int(q or 0), "revenue": float(r or 0)} for n, q, r in best],
        "recent_activity": [row_dict(a) for a in activity],
    }

@router.get("/notifications")
def notifications(db: Session = Depends(get_db)):
    pend = db.query(Order).filter(Order.status.in_(db_statuses("Pending"))).count()
    ce = db.query(CustomerEnquiry).filter(CustomerEnquiry.status == "New").count()
    pe = db.query(PaintingEnquiry).filter(PaintingEnquiry.status == "New").count()
    items = [{"kind": "order", "id": o.id, "title": f"New order {o.order_number}", "sub": f"{o.customer_name} · ₹{float(o.total or 0):,.0f}", "created_at": o.created_at.isoformat()}
             for o in db.query(Order).filter(Order.status.in_(db_statuses("Pending"))).order_by(Order.created_at.desc()).limit(4)]
    items += [{"kind": "enquiry", "id": e.id, "title": "New contact enquiry", "sub": e.name or "", "created_at": e.created_at.isoformat()}
              for e in db.query(CustomerEnquiry).filter(CustomerEnquiry.status == "New").order_by(CustomerEnquiry.created_at.desc()).limit(3)]
    items += [{"kind": "enquiry", "id": e.id, "title": "New painting enquiry", "sub": e.name or "", "created_at": e.created_at.isoformat()}
              for e in db.query(PaintingEnquiry).filter(PaintingEnquiry.status == "New").order_by(PaintingEnquiry.created_at.desc()).limit(3)]
    items.sort(key=lambda x: x["created_at"], reverse=True)
    return {"pending_orders": pend, "new_enquiries": ce + pe, "count": pend + ce + pe, "items": items[:8]}

@router.get("/me")
def me(db: Session = Depends(get_db), who: str = Depends(current_admin)):
    return {"email": who}

@router.post("/change-password")
def change_password(data: dict = Body(...), db: Session = Depends(get_db), d=Depends(require_admin), who: str = Depends(current_admin)):
    a = db.get(AdminUser, int(d["sub"]))
    if not a: raise HTTPException(404, "Admin account not found")
    cur, new = str(data.get("current_password") or ""), str(data.get("new_password") or "")
    if not verify_password(cur, a.password_hash): raise HTTPException(422, "Current password is incorrect")
    if len(new) < 8: raise HTTPException(422, "New password must be at least 8 characters")
    if len(new.encode()) > 72: raise HTTPException(422, "New password is too long (max 72 bytes)")
    a.password_hash = hash_password(new); _log(db, who, "update", "admin", a.id, "Admin password changed"); db.commit()
    return {"ok": True}

# ---------- settings ----------
@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    s = S.all_settings(db); s["otp_env_default"] = config.OTP_ENABLED
    return s

URLISH = {"maps_url", "instagram", "youtube", "telegram", "popup_android_url", "popup_icon", "favicon_url", "seo_og_image", "seo_canonical_base"}

@router.patch("/settings")
def patch_settings(data: dict = Body(...), db: Session = Depends(get_db), who: str = Depends(current_admin)):
    for k, v in data.items():
        if k not in S.DEFAULTS: continue
        v = "" if v is None else str(v)
        if k == "whatsapp_number":
            v = "".join(ch for ch in v if ch.isdigit())
            if len(v) == 10: v = "91" + v
            if not (11 <= len(v) <= 14): raise HTTPException(422, "Invalid WhatsApp number")
        elif k == "otp_override":
            v = v.lower() if v.lower() in ("true", "false") else ""
        elif k in URLISH:
            v = safe_url(v)
            if k == "popup_android_url" and v and not v.startswith("https://"): raise HTTPException(422, "Android URL must be https")
        elif k in ("privacy_text", "terms_text", "about_text"):
            v = clean_text(v, 20000)
        else:
            v = clean_text(v, 600)
        S.put(db, k, v)
    _log(db, who, "update", "settings", None, "Updated settings: " + ", ".join(sorted(k for k in data if k in S.DEFAULTS and k != "otp_override"))[:250])
    db.commit(); return {"ok": True}

# ---------- uploads ----------
@router.post("/upload")
async def upload(kind: str = "image", file: UploadFile = File(...)):
    raw = await file.read()
    if len(raw) > 5 * 1024 * 1024: raise HTTPException(413, "File too large (max 5 MB)")
    try:
        im = Image.open(io.BytesIO(raw)); im.load()
    except Exception:
        raise HTTPException(422, "Not a valid image")
    name = secrets.token_hex(8)
    buf = io.BytesIO()
    if kind == "favicon":
        if im.format not in ("ICO", "PNG") or max(im.size) > 512 or len(raw) > 200 * 1024:
            raise HTTPException(422, "Favicon must be a .ico or .png under 200 KB and 512 px")
        buf.write(raw); ext, public_id = (".ico" if im.format == "ICO" else ".png"), name
    else:
        if im.format not in ("JPEG", "PNG", "WEBP"): raise HTTPException(422, "Use JPG, PNG or WebP")
        if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)))
        im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB").save(buf, "WEBP", quality=82); ext = ".webp"
    buf.seek(0)
    if config.CLOUDINARY_READY and kind != "favicon":
        import cloudinary.uploader
        r = cloudinary.uploader.upload(buf, folder="vaanavil", public_id=name, resource_type="image")
        return {"url": r["secure_url"]}
    os.makedirs(config.UPLOAD_DIR, exist_ok=True)
    with open(os.path.join(config.UPLOAD_DIR, name + ext), "wb") as f: f.write(buf.read())
    return {"url": f"/uploads/{name}{ext}"}
