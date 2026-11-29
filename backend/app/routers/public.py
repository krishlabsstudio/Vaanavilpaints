from fastapi import APIRouter, Depends, HTTPException, Request, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload
from datetime import datetime
import secrets
from ..db import get_db
from ..models import *
from .. import settings_store as S
from ..util import row_dict, clean_text, phone_ok
from ..security import rate_limit, require_user

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/public/settings")
def public_settings(db: Session = Depends(get_db)):
    s = {k: v for k, v in S.all_settings(db).items() if k not in S.PRIVATE}
    s["otp_enabled"] = S.otp_enabled(db)
    return s


def product_out(p: Product):
    return row_dict(p, {
        "category": p.category.name if p.category else "",
        "variants": [row_dict(v) for v in p.variants if v.active],
    })


@router.get("/products")
def products(db: Session = Depends(get_db)):
    q = db.query(Product).options(
        joinedload(Product.variants),
        joinedload(Product.category)
    ).filter(
        Product.active == True
    ).order_by(Product.display_order, Product.id)

    return [product_out(p) for p in q.all()]


@router.get("/products/{slug}")
def product(slug: str, db: Session = Depends(get_db)):
    p = db.query(Product).options(
        joinedload(Product.variants),
        joinedload(Product.category)
    ).filter(
        Product.slug == slug,
        Product.active == True
    ).first()

    if not p:
        raise HTTPException(404, "Product not found")

    return product_out(p)


@router.get("/colour-combinations")
def colours(db: Session = Depends(get_db)):
    return [
        row_dict(c)
        for c in db.query(ColourCombination)
        .filter(ColourCombination.active == True)
        .order_by(ColourCombination.display_order, ColourCombination.id)
    ]


@router.get("/gallery")
def gallery(db: Session = Depends(get_db)):
    return [
        row_dict(g)
        for g in db.query(GalleryItem)
        .filter(GalleryItem.active == True)
        .order_by(GalleryItem.display_order, GalleryItem.id)
    ]


@router.get("/blog")
def blog_list(lang: str = "en", db: Session = Depends(get_db)):
    q = db.query(BlogPost).filter(
        BlogPost.published == True,
        BlogPost.lang == lang,
        BlogPost.publish_date <= datetime.utcnow()
    ).order_by(BlogPost.publish_date.desc())

    return [row_dict(b, {"content": ""}) for b in q]


@router.get("/blog/{slug}")
def blog_one(slug: str, lang: str = "en", db: Session = Depends(get_db)):
    b = db.query(BlogPost).filter(
        BlogPost.slug == slug,
        BlogPost.lang == lang,
        BlogPost.published == True
    ).first()

    if not b:
        raise HTTPException(404, "Article not found")

    return row_dict(b)


@router.get("/locations")
def locations(lang: str = "en", db: Session = Depends(get_db)):
    return [
        row_dict(l, {"content": ""})
        for l in db.query(LocationPage)
        .filter(LocationPage.published == True, LocationPage.lang == lang)
    ]


@router.get("/locations/{slug}")
def location(slug: str, lang: str = "en", db: Session = Depends(get_db)):
    l = db.query(LocationPage).filter(
        LocationPage.slug == slug,
        LocationPage.lang == lang,
        LocationPage.published == True
    ).first()

    if not l:
        raise HTTPException(404, "Location not found")

    return row_dict(l)


@router.get("/account/addresses")
def get_addresses(
    db: Session = Depends(get_db),
    user=Depends(require_user)
):
    return [
        row_dict(a)
        for a in db.query(UserAddress)
        .filter(UserAddress.user_id == int(user["sub"]))
        .order_by(UserAddress.is_default.desc(), UserAddress.id.desc())
        .all()
    ]


class OrderItemIn(BaseModel):
    variant_id: int
    quantity: int = Field(ge=1, le=100)
    colour_name: str = Field(default="", max_length=100)
    shade_code: str = Field(default="", max_length=40)
    colour_hex: str = Field(default="", max_length=9)


class AddressIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str
    address: str = Field(min_length=5, max_length=600)
    city: str = Field(default="", max_length=120)
    pincode: str = Field(default="", max_length=10)
    is_default: bool = False


class OrderIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str
    address: str = Field(min_length=5, max_length=600)
    notes: str = ""
    items: list[OrderItemIn] = Field(min_length=1, max_length=40)


@router.post("/orders")
def create_order(
    body: OrderIn,
    request: Request,
    db: Session = Depends(get_db),
    user=Depends(require_user)
):
    rate_limit(request, "order", 10, 3600)

    phone = phone_ok(body.phone)

    order = Order(
        order_number="VP-" + datetime.utcnow().strftime("%y%m%d") + "-" + secrets.token_hex(3).upper(),
        user_id=int(user["sub"]),
        customer_name=clean_text(body.name, 120),
        phone=phone,
        address=clean_text(body.address, 600),
        notes=clean_text(body.notes, 1000),
        status="New"
    )

    total = 0

    for it in body.items:
        v = (
            db.query(ProductVariant)
            .options(joinedload(ProductVariant.product))
            .get(it.variant_id)
        )

        if not v or not v.active or not v.product.active:
            raise HTTPException(
                422,
                "An item in your cart is no longer available. Please refresh your cart."
            )

        if not v.product.in_stock or (
            v.stock_qty is not None and v.stock_qty < it.quantity
        ):
            raise HTTPException(
                422,
                f"{v.product.name} ({v.label}) is not available in that quantity."
            )

        order.items.append(
            OrderItem(
                variant_id=v.id,
                product_name=v.product.name,
                pack_label=v.label,
                unit_price=v.price,
                quantity=it.quantity,
                colour_name=clean_text(it.colour_name, 100),
                shade_code=clean_text(it.shade_code, 40),
                colour_hex=clean_text(it.colour_hex, 9)
            )
        )

        total += float(v.price) * it.quantity

    order.total = total

    db.add(order)
    db.commit()

    return {
        "order_number": order.order_number,
        "total": total,
        "status": order.status
    }


class PaintingIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str
    location: str = Field(min_length=2, max_length=200)
    service_type: str
    house_type: str = ""
    area_sqft: str = ""
    preferred_date: str = ""
    message: str = ""


@router.post("/painting-enquiries")
def painting(body: PaintingIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "enq", 10, 3600)

    e = PaintingEnquiry(
        name=clean_text(body.name, 120),
        phone=phone_ok(body.phone),
        location=clean_text(body.location, 200),
        service_type=clean_text(body.service_type, 40),
        house_type=clean_text(body.house_type, 60),
        area_sqft=clean_text(body.area_sqft, 20),
        preferred_date=clean_text(body.preferred_date, 30),
        message=clean_text(body.message, 1500)
    )

    db.add(e)
    db.commit()

    return {"ok": True, "id": e.id}


class EnquiryIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str
    email: str = ""
    message: str = Field(min_length=2, max_length=1500)


@router.post("/enquiries")
def enquiry(body: EnquiryIn, request: Request, db: Session = Depends(get_db)):
    rate_limit(request, "enq", 10, 3600)

    db.add(
        CustomerEnquiry(
            name=clean_text(body.name, 120),
            phone=phone_ok(body.phone),
            email=clean_text(body.email, 190),
            message=clean_text(body.message, 1500)
        )
    )

    db.commit()

    return {"ok": True}


@router.post("/account/addresses")
def add_address(
    body: AddressIn,
    db: Session = Depends(get_db),
    user=Depends(require_user)
):
    user_id = int(user["sub"])

    if body.is_default:
        db.query(UserAddress).filter(
            UserAddress.user_id == user_id
        ).update({"is_default": False})

    address = UserAddress(
        user_id=user_id,
        name=clean_text(body.name, 120),
        phone=phone_ok(body.phone),
        address=clean_text(body.address, 600),
        city=clean_text(body.city, 120),
        pincode=clean_text(body.pincode, 10),
        is_default=body.is_default
    )

    db.add(address)
    db.commit()
    db.refresh(address)

    return row_dict(address)


@router.put("/account/addresses/{address_id}/default")
def set_default_address(
    address_id: int,
    db: Session = Depends(get_db),
    user=Depends(require_user)
):
    user_id = int(user["sub"])

    address = db.query(UserAddress).filter(
        UserAddress.id == address_id,
        UserAddress.user_id == user_id
    ).first()

    if not address:
        raise HTTPException(404, "Address not found")

    db.query(UserAddress).filter(
        UserAddress.user_id == user_id
    ).update({"is_default": False})

    address.is_default = True
    db.commit()

    return {"ok": True}


@router.delete("/account/addresses/{address_id}")
def delete_address(
    address_id: int,
    db: Session = Depends(get_db),
    user=Depends(require_user)
):
    address = db.query(UserAddress).filter(
        UserAddress.id == address_id,
        UserAddress.user_id == int(user["sub"])
    ).first()

    if not address:
        raise HTTPException(404, "Address not found")

    db.delete(address)
    db.commit()

    return {"ok": True}


@router.get("/seo/page")
def seo_page(path: str, lang: str = "en", db: Session = Depends(get_db)):
    r = db.query(PageSEO).filter(
        PageSEO.path == path,
        PageSEO.lang == lang
    ).first()

    return row_dict(r) if r else {}


@router.get("/seo/redirect")
def seo_redirect(path: str, db: Session = Depends(get_db)):
    r = db.query(Redirect).filter(
        Redirect.from_path == path
    ).first()

    return {"to": r.to_path} if r else {}