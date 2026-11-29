from datetime import datetime
from sqlalchemy import (Column, Integer, String, Text, Boolean, DateTime, ForeignKey, Numeric, Index)
from sqlalchemy.orm import relationship
from .db import Base

def now():
    return datetime.utcnow()

class SiteSetting(Base):
    __tablename__ = "site_settings"
    key = Column(String(100), primary_key=True)
    value = Column(Text, nullable=True)

class AdminUser(Base):
    __tablename__ = "admin_users"
    id = Column(Integer, primary_key=True)
    email = Column(String(190), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=now)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(190), unique=True, nullable=False)
    phone = Column(String(20), nullable=False)
    password_hash = Column(String(255), nullable=False)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=now)

class UserAddress(Base):
    __tablename__ = "user_addresses"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    name = Column(String(120), nullable=False)
    phone = Column(String(20), nullable=False)
    address = Column(Text, nullable=False)
    city = Column(String(120), default="")
    pincode = Column(String(10), default="")
    is_default = Column(Boolean, default=False)

    created_at = Column(DateTime, default=now)

class OtpRecord(Base):
    __tablename__ = "otp_records"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True)
    code_hash = Column(String(128), nullable=False)
    expires_at = Column(DateTime, nullable=False)
    attempts = Column(Integer, default=0)
    created_at = Column(DateTime, default=now)

class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    slug = Column(String(140), unique=True, nullable=False)
    display_order = Column(Integer, default=0)
    image_url = Column(String(500), nullable=True)  # admin: category image (added by admin_migrate)
    products = relationship("Product", back_populates="category")

class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True)
    slug = Column(String(160), unique=True, nullable=False)
    name = Column(String(180), nullable=False)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="SET NULL"), nullable=True)
    classification = Column(String(30), default="")  # interior / exterior / both / primer
    description = Column(Text, default="")
    benefits = Column(Text, default="")            # one per line, only verified
    usage_instructions = Column(Text, default="")  # only if provided
    image_url = Column(String(500), default="")
    image_alt = Column(String(250), default="")
    warranty_text = Column(String(200), default="")
    warranty_verified = Column(Boolean, default=False)
    sku = Column(String(60), default="")
    in_stock = Column(Boolean, default=True)
    active = Column(Boolean, default=True)
    featured = Column(Boolean, default=False)
    display_order = Column(Integer, default=0)
    seo_title = Column(String(200), default="")
    seo_description = Column(String(320), default="")
    canonical_url = Column(String(300), default="")
    category = relationship("Category", back_populates="products")
    variants = relationship("ProductVariant", back_populates="product", cascade="all, delete-orphan", order_by="ProductVariant.litres.desc()")

class ProductVariant(Base):
    __tablename__ = "product_variants"
    id = Column(Integer, primary_key=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), index=True, nullable=False)
    label = Column(String(40), nullable=False)       # "20 Litre"
    litres = Column(Numeric(8, 2), default=0)
    price = Column(Numeric(10, 2), nullable=False)
    stock_qty = Column(Integer, nullable=True)       # null = not tracked
    active = Column(Boolean, default=True)
    product = relationship("Product", back_populates="variants")

class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True)
    order_number = Column(String(40), unique=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    customer_name = Column(String(120), nullable=False)
    phone = Column(String(20), nullable=False)
    address = Column(Text, default="")
    notes = Column(Text, default="")
    total = Column(Numeric(12, 2), default=0)
    status = Column(String(20), default="New", index=True)
    created_at = Column(DateTime, default=now, index=True)
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")

class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True)
    order_id = Column(
        Integer,
        ForeignKey("orders.id", ondelete="CASCADE"),
        index=True
    )
    variant_id = Column(
        Integer,
        ForeignKey("product_variants.id", ondelete="SET NULL"),
        nullable=True
    )

    product_name = Column(String(180))
    pack_label = Column(String(40))
    unit_price = Column(Numeric(10, 2))
    quantity = Column(Integer)

    # Selected paint colour details
    colour_name = Column(String(100), nullable=True)
    shade_code = Column(String(40), nullable=True)
    colour_hex = Column(String(9), nullable=True)

    order = relationship("Order", back_populates="items")

class PaintingEnquiry(Base):
    __tablename__ = "painting_enquiries"
    id = Column(Integer, primary_key=True)
    name = Column(String(120)); phone = Column(String(20)); location = Column(String(200))
    service_type = Column(String(40)); house_type = Column(String(60))
    area_sqft = Column(String(20), default=""); preferred_date = Column(String(30), default="")
    message = Column(Text, default="")
    admin_notes = Column(Text, nullable=True)
    status = Column(String(20), default="New", index=True)
    created_at = Column(DateTime, default=now, index=True)

class CustomerEnquiry(Base):
    __tablename__ = "customer_enquiries"
    id = Column(Integer, primary_key=True)
    name = Column(String(120)); phone = Column(String(20)); email = Column(String(190), default="")
    message = Column(Text, default="")
    admin_notes = Column(Text, nullable=True)
    status = Column(String(20), default="New")
    created_at = Column(DateTime, default=now)

class ColourCombination(Base):
    __tablename__ = "colour_combinations"
    id = Column(Integer, primary_key=True)
    slug = Column(String(160), unique=True, nullable=False)
    title = Column(String(180), nullable=False)
    room_type = Column(String(30), default="living-room")  # living-room, bedroom, kitchen, kids-room, exterior
    main_wall = Column(String(80), default=""); accent_wall = Column(String(80), default=""); ceiling = Column(String(80), default="")
    shade_name = Column(String(80), default=""); shade_code = Column(String(40), default="")
    hex_color = Column(String(9), default="")
    description = Column(Text, default="")
    image_url = Column(String(500), default=""); image_alt = Column(String(250), default="")
    related_product_slug = Column(String(160), default="")
    active = Column(Boolean, default=True); display_order = Column(Integer, default=0)
    seo_title = Column(String(200), default=""); seo_description = Column(String(320), default="")

class GalleryItem(Base):
    __tablename__ = "gallery_items"
    id = Column(Integer, primary_key=True)
    title = Column(String(180), nullable=False); location = Column(String(200), default="")
    description = Column(Text, default=""); project_date = Column(String(30), default="")
    image_url = Column(String(500), nullable=False); after_image_url = Column(String(500), default="")
    image_alt = Column(String(250), default="")
    category = Column(String(80), nullable=True)  # admin: project category
    active = Column(Boolean, default=True); display_order = Column(Integer, default=0)

class BlogPost(Base):
    __tablename__ = "blog_posts"
    id = Column(Integer, primary_key=True)
    lang = Column(String(2), default="en")
    slug = Column(String(180), nullable=False)
    title = Column(String(220), nullable=False)
    excerpt = Column(String(400), default=""); content = Column(Text, default="")
    author = Column(String(120), default="Vaanavil Paints")
    featured_image = Column(String(500), default=""); image_alt = Column(String(250), default="")
    published = Column(Boolean, default=False)
    publish_date = Column(DateTime, default=now)
    seo_title = Column(String(200), default=""); seo_description = Column(String(320), default="")
    __table_args__ = (Index("ix_blog_lang_slug", "lang", "slug", unique=True),)

class LocationPage(Base):
    __tablename__ = "location_pages"
    id = Column(Integer, primary_key=True)
    lang = Column(String(2), default="en")
    slug = Column(String(120), nullable=False)
    name = Column(String(120), nullable=False)
    h1 = Column(String(220), default=""); content = Column(Text, default="")
    service_availability = Column(Text, default="")  # owner-confirmed only
    published = Column(Boolean, default=False)
    district = Column(String(120), nullable=True); city = Column(String(120), nullable=True)
    seo_title = Column(String(200), default=""); seo_description = Column(String(320), default="")
    __table_args__ = (Index("ix_loc_lang_slug", "lang", "slug", unique=True),)

class PageSEO(Base):
    __tablename__ = "page_seo"
    id = Column(Integer, primary_key=True)
    path = Column(String(250), unique=True, nullable=False)  # without language prefix, e.g. "/about"
    lang = Column(String(2), default="en")
    title = Column(String(200), default=""); description = Column(String(320), default="")
    canonical_url = Column(String(300), default=""); h1 = Column(String(220), default="")
    og_title = Column(String(200), default=""); og_description = Column(String(320), default="")
    og_image = Column(String(500), default=""); noindex = Column(Boolean, default=False)

class Redirect(Base):
    __tablename__ = "redirects"
    id = Column(Integer, primary_key=True)
    from_path = Column(String(300), unique=True, nullable=False)
    to_path = Column(String(300), nullable=False)


# ---- Admin-only tables (new; created automatically by create_all, no change to public tables) ----
class OrderMeta(Base):
    """Internal order data kept OUT of `orders` so customer-facing order JSON never exposes it."""
    __tablename__ = "order_meta"
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), primary_key=True)
    admin_notes = Column(Text, nullable=True)
    payment_status = Column(String(20), nullable=True)
    payment_method = Column(String(40), nullable=True)
    payment_reference = Column(String(120), nullable=True)
    ship_city = Column(String(120), nullable=True)
    ship_district = Column(String(120), nullable=True)
    ship_state = Column(String(120), nullable=True)
    ship_pincode = Column(String(10), nullable=True)
    updated_at = Column(DateTime, default=now, onupdate=now)

class OrderEvent(Base):
    __tablename__ = "order_events"
    id = Column(Integer, primary_key=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), index=True, nullable=False)
    kind = Column(String(20), default="status")  # status | note | payment | delivery
    from_status = Column(String(20), nullable=True)
    to_status = Column(String(20), nullable=True)
    note = Column(Text, nullable=True)
    admin_email = Column(String(190), nullable=True)
    created_at = Column(DateTime, default=now, index=True)

class AdminActivity(Base):
    __tablename__ = "admin_activity"
    id = Column(Integer, primary_key=True)
    admin_email = Column(String(190), nullable=True)
    action = Column(String(20))
    entity = Column(String(40))
    entity_id = Column(Integer, nullable=True)
    summary = Column(String(300), default="")
    created_at = Column(DateTime, default=now, index=True)
