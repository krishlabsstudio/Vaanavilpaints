"""Initial data. Prices/names are the client-supplied values; descriptions are deliberately minimal
(no coverage, warranty terms or performance claims) until the owner confirms them in the admin panel."""
from .models import *

PACKS = [("20 Litre", 20), ("10 Litre", 10)]
PRODUCTS = [
    ("primer", "Primer", "Primers", "primer", 2000, 1000, ""),
    ("interior-paint", "Interior Paint", "Interior", "interior", 2800, 1400, ""),
    ("exterior-primer", "Exterior Primer", "Primers", "primer", 2400, 1200, ""),
    ("interior-and-exterior-paint", "Interior and Exterior Paint", "Interior & Exterior", "both", 5000, 2500, ""),
    ("lite-colour", "Lite Colour", "Interior & Exterior", "", 4600, 2300, ""),
    ("outer-paint-5-year-warranty", "Outer Paint – 5 Year Warranty", "Exterior", "exterior", 7000, 3500, ""),
    # Image is the 6-year-warranty packaging photo; matched by warranty only (label does not name "Mano Shine") – owner to confirm.
    ("mano-shine-6-year-warranty", "Mano Shine – 6 Year Warranty", "Interior & Exterior", "", 8000, 4000,
     "/images/vaanavil-emulsion-20-litre-6-year-warranty-bucket.webp"),
]
COLOURS = [
    ("soft-green-living-room", "Soft Green Living Room", "living-room", "Soft Green", "VN 3150", "interior-colour-soft-green-living-room"),
    ("sky-blue-bedroom", "Sky Blue Bedroom", "bedroom", "Sky Blue", "VN 2100", "interior-colour-sky-blue-bedroom"),
    ("lavender-hush-dining-room", "Lavender Hush Dining Room", "dining-room", "Lavender Hush", "VN 3700", "interior-colour-lavender-hush-dining-room"),
    ("coffee-and-warm-tv-room", "Coffee & Warm TV Room", "living-room", "Coffee & Warm", "VN 2700", "interior-colour-coffee-warm-tv-room"),
    ("light-pink-living-room", "Light Pink Living Room", "living-room", "Light Pink", "VN 4150", "interior-colour-light-pink-living-room"),
    ("olive-green-house-exterior", "Olive Green House Exterior", "exterior", "Olive Green", "VN 3200", "exterior-colour-olive-green-house"),
    ("royal-grey-house-exterior", "Royal Grey House Exterior", "exterior", "Royal Grey", "VN 2400", "exterior-colour-royal-grey-house"),
    ("coffee-brown-house-exterior", "Coffee Brown House Exterior", "exterior", "Coffee Brown", "VN 2700", "exterior-colour-coffee-brown-house"),
    ("ocean-blue-house-exterior", "Ocean Blue House Exterior", "exterior", "Ocean Blue", "VN 2100", "exterior-colour-ocean-blue-house"),
    ("rose-pink-house-exterior", "Rose Pink House Exterior", "exterior", "Rose Pink", "VN 4150", "exterior-colour-rose-pink-house"),
]

def seed(db):
    if db.query(Category).count() == 0:
        cats = {}
        for i, n in enumerate(["Primers", "Interior", "Exterior", "Interior & Exterior"]):
            c = Category(name=n, slug=n.lower().replace(" & ", "-and-").replace(" ", "-"), display_order=i); db.add(c); cats[n] = c
        db.flush()
        for i, (slug, name, cat, cls, p20, p10, img) in enumerate(PRODUCTS):
            p = Product(slug=slug, name=name, category_id=cats[cat].id, classification=cls, display_order=i, featured=i in (1, 3, 5, 6),
                        description=f"{name} from Vaanavil Paints, available in 20 litre and 10 litre packs. Contact us for availability and colour options.",
                        image_url=img, image_alt=(f"Vaanavil Emulsion 20 litre paint bucket with 6 years warranty label" if img else ""))
            p.variants = [ProductVariant(label="20 Litre", litres=20, price=p20), ProductVariant(label="10 Litre", litres=10, price=p10)]
            db.add(p)
    if db.query(ColourCombination).count() == 0:
        for i, (slug, title, room, shade, code, img) in enumerate(COLOURS):
            db.add(ColourCombination(slug=slug, title=title, room_type=room, shade_name=shade, shade_code=code, display_order=i,
                    image_url=f"/images/{img}.webp",
                    image_alt=f"{shade} colour idea preview for a {room.replace('-', ' ')}",
                    description=f"{shade} ({code}) as shown in the Vaanavil Paints colour preview. This is a colour idea, not a completed project. Screen colours may differ from real paint; ask us to confirm the shade before buying."))
    if db.query(LocationPage).count() == 0:
        db.add(LocationPage(lang="en", slug="poolangulam", name="Poolangulam", published=True,
            h1="Paint shop in Poolangulam, Tenkasi District",
            seo_title="Vaanavil Paints, Poolangulam | Paint Shop in Tenkasi District",
            seo_description="Visit Vaanavil Paints on Muthumalaipuram Road, Packialakshmipuram, Poolangulam. Interior and exterior paints, colour ideas and painting enquiries.",
            content="Vaanavil Paints is based at Main Road, Muthumalaipuram Road, Packialakshmipuram, Poolangulam, in Alangulam Taluk, Tenkasi District.\nYou can visit the shop to see our paint products in 10 litre and 20 litre packs, ask about colours, or enquire about home painting.\nFor painting services outside Poolangulam, please contact us first so we can confirm whether we can serve your area.",
            service_availability="Please contact us to confirm painting service availability for your location."))
    db.commit()
