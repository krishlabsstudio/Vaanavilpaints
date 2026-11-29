import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLang, useT, L, useFetch, ProductCard, Crumbs, Img, WhatsAppButton, WishlistButton } from "../components/shared";
import { useCart, useSettings } from "../store";
import { useSeo, useBase, breadcrumbLd, productLd } from "../seo";
import { productMessage, inr } from "../whatsapp";
import NotFound from "./NotFound";

const COLOURS = [
  ["Pure White","VW001","#FFFFFF","Whites"],
  ["Snow White","VW002","#F8FAFF","Whites"],
  ["Ivory White","VW003","#FFF1D5","Whites"],
  ["Pearl White","VW004","#F4F0E8","Whites"],
  ["Cotton White","VW005","#F9F6EE","Whites"],
  ["Cream White","VW006","#FFFDD0","Whites"],
  ["Milk White","VW007","#FCF7F0","Whites"],
  ["Almond White","VW008","#EFDECD","Whites"],
  ["Vanilla Cream","VW009","#F3E5AB","Whites"],
  ["Champagne","VW010","#F7E7CE","Whites"],

  ["Blush Pink","VP001","#F4C2C2","Pinks"],
  ["Rose Pink","VP002","#E8A0A8","Pinks"],
  ["Baby Pink","VP003","#F4C2D7","Pinks"],
  ["Dusty Rose","VP004","#DCAEAE","Pinks"],
  ["Coral Pink","VP005","#F08080","Pinks"],
  ["Peach Pink","VP006","#FFDAB9","Pinks"],
  ["Hot Pink","VP007","#FF69B4","Pinks"],
  ["Pastel Pink","VP008","#FADADD","Pinks"],
  ["Salmon Pink","VP009","#FA8072","Pinks"],
  ["Bubblegum Pink","VP010","#FFC1CC","Pinks"],

  ["Ruby Red","VR001","#9B111E","Reds"],
  ["Cherry Red","VR002","#D2042D","Reds"],
  ["Rose Red","VR003","#C21E56","Reds"],
  ["Brick Red","VR004","#CB4154","Reds"],
  ["Maroon","VR005","#800000","Reds"],
  ["Wine Red","VR006","#722F37","Reds"],
  ["Tomato Red","VR007","#FF6347","Reds"],
  ["Crimson","VR008","#DC143C","Reds"],
  ["Burgundy","VR009","#800020","Reds"],
  ["Coral Red","VR010","#FF4040","Reds"],

  ["Sky Blue","VB001","#87CEEB","Blues"],
  ["Ocean Blue","VB002","#0077B6","Blues"],
  ["Navy Blue","VB003","#1B2A49","Blues"],
  ["Powder Blue","VB004","#B0D4E8","Blues"],
  ["Royal Blue","VB005","#4169E1","Blues"],
  ["Baby Blue","VB006","#89CFF0","Blues"],
  ["Ice Blue","VB007","#D6F1FF","Blues"],
  ["Turquoise","VB008","#40E0D0","Blues"],
  ["Teal Blue","VB009","#367588","Blues"],
  ["Midnight Blue","VB010","#191970","Blues"],
  ["Steel Blue","VB011","#4682B4","Blues"],
  ["Denim Blue","VB012","#1560BD","Blues"],

  ["Mint Green","VG001","#B8E0D2","Greens"],
  ["Olive Green","VG002","#808000","Greens"],
  ["Sage Green","VG003","#B2AC88","Greens"],
  ["Forest Green","VG004","#228B22","Greens"],
  ["Pista Green","VG005","#C5E1A5","Greens"],
  ["Sea Green","VG006","#2E8B57","Greens"],
  ["Lime Green","VG007","#32CD32","Greens"],
  ["Emerald Green","VG008","#50C878","Greens"],
  ["Jade Green","VG009","#00A86B","Greens"],
  ["Pastel Green","VG010","#C1E1C1","Greens"],
  ["Moss Green","VG011","#8A9A5B","Greens"],
  ["Bottle Green","VG012","#006A4E","Greens"],

  ["Lemon Yellow","VY001","#FFF44F","Yellows"],
  ["Sunshine Yellow","VY002","#FFD700","Yellows"],
  ["Mustard","VY003","#D4A017","Yellows"],
  ["Golden Yellow","VY004","#EFBF04","Yellows"],
  ["Pastel Yellow","VY005","#FDFD96","Yellows"],
  ["Butter Yellow","VY006","#F5E6A8","Yellows"],
  ["Honey Yellow","VY007","#FFC30B","Yellows"],
  ["Saffron","VY008","#F4C430","Yellows"],

  ["Terracotta","VO001","#E2725B","Oranges"],
  ["Burnt Orange","VO002","#CC5500","Oranges"],
  ["Apricot","VO003","#FBCEB1","Oranges"],
  ["Peach","VO004","#FFCBA4","Oranges"],
  ["Tangerine","VO005","#F28500","Oranges"],
  ["Rust Orange","VO006","#B7410E","Oranges"],
  ["Copper","VO007","#B87333","Oranges"],
  ["Sunset Orange","VO008","#FD5E53","Oranges"],

  ["Lavender","VPU001","#E6E6FA","Purples"],
  ["Lilac","VPU002","#C8A2C8","Purples"],
  ["Royal Purple","VPU003","#7851A9","Purples"],
  ["Violet","VPU004","#8F00FF","Purples"],
  ["Plum","VPU005","#673147","Purples"],
  ["Mauve","VPU006","#E0B0FF","Purples"],
  ["Pastel Purple","VPU007","#D8BFD8","Purples"],
  ["Amethyst","VPU008","#9966CC","Purples"],

  ["Chocolate Brown","VBR001","#7B3F00","Browns"],
  ["Coffee Brown","VBR002","#6F4E37","Browns"],
  ["Sand Beige","VBR003","#DCC7AA","Browns"],
  ["Caramel","VBR004","#C68E17","Browns"],
  ["Walnut Brown","VBR005","#5D432C","Browns"],
  ["Tan Brown","VBR006","#D2B48C","Browns"],
  ["Mocha","VBR007","#967969","Browns"],
  ["Beige","VBR008","#F5F5DC","Browns"],
  ["Camel","VBR009","#C19A6B","Browns"],
  ["Coffee Cream","VBR010","#D7CCC8","Browns"],

  ["Ash Grey","VGR001","#B2BEB5","Greys"],
  ["Charcoal Grey","VGR002","#36454F","Greys"],
  ["Silver Grey","VGR003","#C0C0C0","Greys"],
  ["Pearl Grey","VGR004","#D9D9D9","Greys"],
  ["Slate Grey","VGR005","#708090","Greys"],
  ["Smoke Grey","VGR006","#848884","Greys"],
  ["Graphite","VGR007","#383838","Greys"],
  ["Black","VGR008","#222222","Greys"],
  ["Jet Black","VGR009","#080808","Greys"],
  ["Warm Grey","VGR010","#A89F91","Greys"],
];

const CATEGORIES = [
  "All","Whites","Pinks","Reds","Blues","Greens",
  "Yellows","Oranges","Purples","Browns","Greys"
];

const makeColour = (name, code, hex, custom = false) => ({
  name, code, hex, custom
});

export default function ProductDetail() {
  const { slug } = useParams();
  const lang = useLang();
  const t = useT();
  const base = useBase();
  const nav = useNavigate();
  const { data: p, loading, error } = useFetch(`/api/products/${slug}`);
  const all = useFetch("/api/products");
  const cols = useFetch("/api/colour-combinations");
  const cart = useCart();
  const s = useSettings();

  const [vid, setVid] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [selectedColour, setSelectedColour] = useState(null);
  const [colourOpen, setColourOpen] = useState(false);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [customHex, setCustomHex] = useState("#C08080");
  const [customName, setCustomName] = useState("My Custom Colour");

  useEffect(() => {
    setVid(null);
    setQty(1);
    setAdded(false);
    setSelectedColour(null);
    setColourOpen(false);
  }, [slug]);

  const v = p?.variants.find((x) => x.id === vid);
  const unavailable = !p?.in_stock;

  const crumbs = p
    ? [
        { name: t("home"), path: "" },
        { name: t("products"), path: "/products" },
        { name: p.name, path: `/products/${p.slug}` },
      ]
    : [];

  const min = p?.variants.length
    ? Math.min(...p.variants.map((x) => Number(x.price)))
    : null;

  useSeo({
    lang,
    path: `/products/${slug}`,
    translated: false,
    ogType: "product",
    image: p?.image_url,
    title: p ? p.seo_title || `${p.name} Price | Vaanavil Paints` : "Product | Vaanavil Paints",
    description: p
      ? p.seo_description ||
        `Explore Vaanavil Paints ${p.name}, available in ${p.variants.map((x) => x.label).join(" and ")} packs${min ? ` from ₹${min.toLocaleString("en-IN")}` : ""}. Contact us for product enquiries and availability.`
      : "",
    canonical: p?.canonical_url,
    jsonLd: p ? [productLd(p, base, lang), breadcrumbLd(base, lang, crumbs)] : [],
  });

  if (loading) {
    return <div className="container s"><div className="skeleton" style={{ height: 320 }} /></div>;
  }

  if (error || !p) return <NotFound />;

  const related = (all.data || [])
    .filter(x => x.id !== p.id &&
      (x.classification === p.classification || x.category === p.category))
    .slice(0, 3);

  const match = (cols.data || [])
    .filter(c => p.classification === "exterior"
      ? c.room_type === "exterior"
      : p.classification === "interior"
        ? c.room_type !== "exterior" : true)
    .slice(0, 3);

  const url = `${base}/${lang}/products/${p.slug}`;

  const filteredColours = COLOURS.filter(c =>
    (category === "All" || c[3] === category) &&
    (c[0].toLowerCase().includes(search.toLowerCase()) ||
      c[1].toLowerCase().includes(search.toLowerCase()))
  );

  const chooseColour = (c) => {
    setSelectedColour(makeColour(c[0], c[1], c[2]));
    setColourOpen(false);
  };

  const chooseCustom = () => {
    const hex = customHex.toUpperCase();
    setSelectedColour(makeColour(
      customName.trim() || "Custom Colour",
      `CUSTOM-${hex}`,
      hex,
      true
    ));
    setColourOpen(false);
  };

  const orderItem = () => ({
    variantId: v.id,
    productSlug: p.slug,
    productName: p.name,
    label: v.label,
    price: Number(v.price),
    quantity: qty,
    image: p.image_url,
    colourName: selectedColour.name,
    shadeCode: selectedColour.code,
    colourHex: selectedColour.hex,
  });

  const add = () => {
    if (!v || !selectedColour || unavailable) return;
    cart.add(orderItem());
    setAdded(true);
  };

  const buyNow = () => {
    if (!v || !selectedColour || unavailable) return;
    cart.setBuyNow(orderItem());
    nav(L(lang, "/checkout"));
  };

  return (
    <>
      <Crumbs lang={lang} items={crumbs} />

      <section className="s" style={{ paddingTop: 0 }}>
        <div className="container two">
          <div className="card">
            <div className={"media" + (p.image_url ? "" : " ph")}>
              {p.image_url ? (
                <Img src={p.image_url} alt={p.image_alt || p.name} w={800} h={700} eager />
              ) : (
                <Img src="/images/vaanavil-paints-logo.webp" alt="" w={320} h={190} />
              )}
            </div>
          </div>

          <div>
            <span className="tag">{p.category}</span>

            {p.classification && (
              <span className="tag" style={{ marginLeft: 6 }}>
                {p.classification === "both" ? "Interior & exterior" : p.classification}
              </span>
            )}

            <h1>{p.name}</h1>
            <p>{p.description}</p>

            {p.warranty_verified && p.warranty_text && (
              <p><strong>Warranty:</strong> {p.warranty_text}</p>
            )}

            <fieldset style={{ border: 0, padding: 0 }}>
              <legend style={{ fontWeight: 700 }}>{t("packSize")}</legend>
              <div className="pack">
                {p.variants.map(x => (
                  <button
                    key={x.id}
                    aria-pressed={vid === x.id}
                    onClick={() => setVid(x.id)}
                  >
                    {x.label} — {inr(x.price)}
                  </button>
                ))}
              </div>
            </fieldset>

            <div style={{ marginTop: "1.5rem" }}>
              <h2 style={{ fontSize: "1.2rem" }}>Choose Your Paint Colour</h2>
              <p className="muted">Select your favourite shade for this product.</p>

              <button
                type="button"
                className="btn"
                onClick={() => setColourOpen(true)}
                style={{ display: "flex", alignItems: "center", gap: ".7rem" }}
              >
                {selectedColour && (
                  <span style={{
                    width: 25, height: 25, borderRadius: 6,
                    background: selectedColour.hex,
                    border: "1px solid #ddd"
                  }} />
                )}
                {selectedColour ? "Change Colour" : "Choose a Paint Colour"}
              </button>

              {selectedColour && (
                <div style={{
                  display: "flex", alignItems: "center", gap: ".8rem",
                  padding: ".8rem", marginTop: ".8rem",
                  border: "1px solid #ddd", borderRadius: 10
                }}>
                  <span style={{
                    width: 48, height: 48, borderRadius: 8,
                    background: selectedColour.hex,
                    border: "1px solid #ddd"
                  }} />
                  <div>
                    <strong>{selectedColour.name}</strong>
                    <div className="muted">Shade Code: {selectedColour.code}</div>
                    <small className="muted">{selectedColour.hex}</small>
                  </div>
                  <button type="button" onClick={() => setSelectedColour(null)} style={{ marginLeft: "auto" }}>
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="price" style={{ fontSize: "1.5rem", margin: ".8rem 0" }}>
              {v ? inr(Number(v.price) * qty) : "Select a pack size to see the price"}
            </div>

            <div className="qty">
              <button aria-label="Decrease" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <input
                aria-label="Quantity"
                type="number"
                min="1"
                max="100"
                value={qty}
                onChange={e => setQty(Math.max(1, Math.min(100, +e.target.value || 1)))}
              />
              <button aria-label="Increase" onClick={() => setQty(Math.min(100, qty + 1))}>+</button>
            </div>

            <div className="row" style={{
              display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: "1rem"
            }}>
              <button className="btn" disabled={!v || !selectedColour || unavailable} onClick={add}>
                {unavailable ? "Currently unavailable" : !v ? "Choose a pack size" : !selectedColour ? "Choose a colour" : t("addToCart")}
              </button>

              <button className="btn burg" disabled={!v || !selectedColour || unavailable} onClick={buyNow}>
                Buy Now
              </button>

              <WishlistButton p={p} />

              {added && (
                <button className="btn burg" onClick={() => nav(L(lang, "/cart"))}>
                  View cart
                </button>
              )}

              <WhatsAppButton message={productMessage({
                name: p.name, label: v?.label,
                price: v ? Number(v.price) : 0, url
              })}>
                {t("enquire")}
              </WhatsAppButton>
            </div>

            {!v && <p className="muted">Pick a pack size for a specific enquiry, or send a general enquiry about this product.</p>}

            {p.benefits && (
              <>
                <h2 style={{ marginTop: "1.5rem" }}>Highlights</h2>
                <ul>{p.benefits.split("\n").filter(Boolean).map((b, i) => <li key={i}>{b}</li>)}</ul>
              </>
            )}

            {p.usage_instructions && (
              <>
                <h2>How to use</h2>
                {p.usage_instructions.split("\n").filter(Boolean).map((b, i) => <p key={i}>{b}</p>)}
              </>
            )}

            <p className="note">
              Prices are per pack and may change; availability is confirmed when you order. Estimate paint needs with the{" "}
              <Link to={L(lang, "/paint-calculator")}>paint calculator</Link>.
            </p>
          </div>
        </div>
      </section>

      {match.length > 0 && (
        <section className="s soft">
          <div className="container">
            <h2>Related colour ideas</h2>
            <div className="grid g3">
              {match.map(c => (
                <Link key={c.id} className="card"
                  style={{ textDecoration: "none", color: "inherit" }}
                  to={L(lang, `/colour-combinations/${c.slug}`)}>
                  <div className="media cover">
                    <Img src={c.image_url} alt={c.image_alt} w={600} h={340} />
                  </div>
                  <div className="body"><h3>{c.title}</h3></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="s">
          <div className="container">
            <h2>Related products</h2>
            <div className="grid">
              {related.map(r => <ProductCard key={r.id} p={r} lang={lang} />)}
            </div>
          </div>
        </section>
      )}

      {colourOpen && (
        <div
          onClick={() => setColourOpen(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,.65)",
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "12px"
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: "#fff", width: "min(100%,950px)",
              maxHeight: "92vh", overflowY: "auto",
              borderRadius: 16, padding: "1rem",
              boxShadow: "0 10px 50px #0005"
            }}
          >
            <div style={{
              display: "flex", justifyContent: "space-between",
              alignItems: "center", gap: 10
            }}>
              <div>
                <h2 style={{ margin: 0 }}>Choose Your Paint Colour</h2>
                <p className="muted" style={{ margin: ".3rem 0" }}>
                  Explore shades or create your own colour.
                </p>
              </div>
              <button type="button" onClick={() => setColourOpen(false)} style={{ fontSize: 24 }}>
                ✕
              </button>
            </div>

            <input
              type="search"
              placeholder="Search colour name or shade code..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: "100%", padding: ".8rem",
                border: "1px solid #ddd", borderRadius: 9,
                margin: "1rem 0"
              }}
            />

            <div style={{
              display: "flex", gap: ".4rem", flexWrap: "wrap",
              marginBottom: "1rem"
            }}>
              {CATEGORIES.map(c => (
                <button key={c} type="button" onClick={() => setCategory(c)}
                  style={{
                    padding: ".45rem .75rem", borderRadius: 20,
                    border: category === c ? "2px solid #8b1745" : "1px solid #ddd",
                    background: category === c ? "#fceaf1" : "#fff",
                    cursor: "pointer"
                  }}>
                  {c}
                </button>
              ))}
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(105px,1fr))",
              gap: ".65rem"
            }}>
              {filteredColours.map(c => {
                const active = selectedColour?.code === c[1];
                return (
                  <button key={c[1]} type="button" onClick={() => chooseColour(c)}
                    style={{
                      border: active ? "2px solid #8b1745" : "1px solid #ddd",
                      borderRadius: 10, padding: ".45rem",
                      background: active ? "#fff0f5" : "#fff",
                      textAlign: "left", cursor: "pointer"
                    }}>
                    <span style={{
                      display: "block", height: 55,
                      background: c[2], borderRadius: 7,
                      border: "1px solid #ddd", marginBottom: ".4rem"
                    }} />
                    <strong style={{ fontSize: ".78rem", display: "block" }}>{c[0]}</strong>
                    <small className="muted">{c[1]}</small>
                    {active && <small style={{ display: "block", color: "#8b1745" }}>✓ Selected</small>}
                  </button>
                );
              })}
            </div>

            {filteredColours.length === 0 && <p className="muted">No colours found.</p>}

            <hr style={{ margin: "1.5rem 0" }} />

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
              gap: "1rem", alignItems: "center",
              background: "#f7f7f7", borderRadius: 12, padding: "1rem"
            }}>
              <div>
                <h3 style={{ marginTop: 0 }}>🎨 Create Your Own Colour</h3>
                <p className="muted">
                  Use the colour picker to choose any custom colour you like.
                </p>
                <label style={{ display: "block", marginBottom: ".5rem" }}>
                  Custom Colour Name
                </label>
                <input
                  value={customName}
                  onChange={e => setCustomName(e.target.value)}
                  maxLength={100}
                  placeholder="Enter colour name"
                  style={{
                    width: "100%", padding: ".65rem",
                    border: "1px solid #ddd", borderRadius: 8
                  }}
                />
                <label style={{ display: "block", margin: ".8rem 0 .4rem" }}>
                  Select Any Colour
                </label>
                <input
                  type="color"
                  value={customHex}
                  onChange={e => setCustomHex(e.target.value.toUpperCase())}
                  style={{
                    width: "100%", height: 55,
                    cursor: "pointer", border: 0,
                    background: "transparent"
                  }}
                />
                <p className="muted">Custom Hex: {customHex.toUpperCase()}</p>
                <button type="button" className="btn" onClick={chooseCustom}>
                  Apply Custom Colour
                </button>
              </div>

              <div style={{
                height: 180, borderRadius: 12,
                background: customHex,
                border: "1px solid #ddd",
                display: "flex", alignItems: "end",
                justifyContent: "center", padding: 12
              }}>
                <span style={{
                  background: "#ffffffdd", padding: ".5rem .8rem",
                  borderRadius: 8, fontWeight: 700
                }}>
                  {customHex.toUpperCase()}
                </span>
              </div>
            </div>

            {selectedColour && (
              <div style={{
                display: "flex", alignItems: "center",
                gap: ".8rem", marginTop: "1rem",
                padding: ".8rem", border: "1px solid #ddd",
                borderRadius: 10
              }}>
                <span style={{
                  width: 40, height: 40, borderRadius: 8,
                  background: selectedColour.hex,
                  border: "1px solid #ddd"
                }} />
                <div>
                  <strong>{selectedColour.name}</strong>
                  <div className="muted">{selectedColour.code}</div>
                </div>
              </div>
            )}

            <p className="muted" style={{ fontSize: ".8rem", marginTop: "1rem" }}>
              Note: Screen previews are approximate. Actual paint shades may vary with lighting and display settings. Custom colours need confirmation for actual paint availability.
            </p>
          </div>
        </div>
      )}
    </>
  );
}