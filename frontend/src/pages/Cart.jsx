import { Link } from "react-router-dom";
import { useLang, useT, L, Crumbs, Img, WhatsAppButton } from "../components/shared";
import { useCart } from "../store";
import { useSeo } from "../seo";
import { inr, orderMessage } from "../whatsapp";

export default function Cart() {
  const lang = useLang(); const t = useT(); const c = useCart();
  useSeo({ lang, path: "/cart", title: "Your cart | Vaanavil Paints", noindex: true, translated: false });
  return (<><Crumbs lang={lang} items={[{ name: t("home"), path: "" }, { name: t("cart"), path: "/cart" }]} /><section className="s" style={{ paddingTop: 0 }}><div className="container">
    <h1>{t("cart")}</h1>
    {c.items.length === 0 ? <p>Your cart is empty. <Link to={L(lang, "/products")}>Browse products</Link></p> : <>
      <div>
        {c.items.map((i) => (
          <div key={i.variantId} className="card" style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", padding: "1rem", marginBottom: "1rem" }}>
            <Link to={L(lang, `/products/${i.productSlug}`)} style={{ flex: "none", width: 96 }}>
              <Img src={i.image || "/images/vaanavil-paints-logo.webp"} alt={i.productName} w={96} h={96} style={{ width: 96, height: 96, objectFit: "contain" }} />
            </Link>
            <div style={{ flex: "1 1 200px", minWidth: 0 }}>
              <h3 style={{ margin: "0 0 .25rem" }}><Link to={L(lang, `/products/${i.productSlug}`)} style={{ color: "inherit", textDecoration: "none" }}>{i.productName}</Link></h3>
              <div className="muted">Pack size: {i.label}</div>
              {i.colourName && (
                <div className="muted" style={{ display: "flex", alignItems: "center", gap: ".5rem", marginTop: ".2rem" }}>
                  <i aria-hidden="true" style={{ width: 18, height: 18, borderRadius: "50%", background: i.colourHex || "#ddd", border: "1px solid #ddd", flex: "none" }} />
                  {i.colourName}{i.shadeCode ? ` · ${i.shadeCode}` : ""}
                </div>
              )}
            </div>
            <div className="qty"><button aria-label="Decrease" onClick={() => c.setQty(i.variantId, i.quantity - 1)}>−</button><input aria-label={`Quantity for ${i.productName}`} type="number" min="1" max="100" value={i.quantity} onChange={(e) => c.setQty(i.variantId, +e.target.value || 1)} /><button aria-label="Increase" onClick={() => c.setQty(i.variantId, i.quantity + 1)}>+</button></div>
            <div style={{ minWidth: 100, textAlign: "right" }}>
              <strong>{inr(i.price * i.quantity)}</strong>
              <div className="muted">{inr(i.price)} each</div>
            </div>
            <button className="btn sm ghost" onClick={() => c.remove(i.variantId)}>Remove</button>
          </div>
        ))}
      </div>
      <h2 style={{ marginTop: "1rem" }}>Total: {inr(c.total)}</h2>
      <p className="note">Prices are confirmed against current prices when you place the order. Delivery/availability is confirmed by Vaanavil Paints.</p>
      <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginTop: "1rem" }}>
        <Link className="btn" to={L(lang, "/checkout")}>Proceed to checkout</Link>
        <Link className="btn ghost" to={L(lang, "/products")}>Continue shopping</Link>
        <WhatsAppButton message={orderMessage({ items: c.items.map((i) => ({ productName: i.productName, label: i.label, price: i.price, quantity: i.quantity })) })}>WhatsApp order booking</WhatsAppButton></div></>}
  </div></section></>);
}
