import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLang, useT, L, useFetch, Crumbs, WhatsAppButton } from "../components/shared";
import { useSettings } from "../store";
import { useSeo, useBase, breadcrumbLd } from "../seo";
import { inr } from "../whatsapp";

// Packs: cheapest combination of 20 L / 10 L packs that covers the litres needed.
function packs(litres, v20, v10) {
  let n20 = Math.floor(litres / 20), rem = litres - n20 * 20, n10 = 0;
  if (rem > 0) { if (v10 && rem <= 10) n10 = 1; else n20 += 1; }
  return { n20, n10, cost: n20 * (v20 ? Number(v20.price) : 0) + n10 * (v10 ? Number(v10.price) : 0) };
}

export default function Calculator() {
  const lang = useLang(); const t = useT(); const s = useSettings(); const base = useBase();
  const { data: prods } = useFetch("/api/products");
  const crumbs = [{ name: t("home"), path: "" }, { name: t("calculator"), path: "/paint-calculator" }];
  useSeo({ lang, path: "/paint-calculator", title: lang === "ta" ? "பெயிண்ட் அளவு கணக்கீடு | வானவில் பெயிண்ட்ஸ்" : "Paint Quantity Calculator – How Much Paint Do I Need? | Vaanavil Paints",
    description: "Estimate paint litres, number of 10 and 20 litre packs and approximate cost for your house. Veedu paint panna evlo litre venum? Try the calculator.", jsonLd: [breadcrumbLd(base, lang, crumbs)] });
  const [f, setF] = useState({ area: "1000", rooms: "3", height: "10", coats: "2", kind: "interior", surface: "painted", primer: false, coverage: s.calc_coverage_sqft_per_litre || "", openings: s.calc_opening_deduction_pct || "0", pcoverage: "", product: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const list = (prods || []).filter((p) => p.variants.length && (f.kind === "exterior" ? ["exterior", "both", ""].includes(p.classification) : ["interior", "both", ""].includes(p.classification)) && p.classification !== "primer");
  const sel = list.find((p) => String(p.id) === f.product) || list[0];
  const r = useMemo(() => {
    const area = +f.area, rooms = Math.max(1, +f.rooms || 1), h = +f.height, coats = Math.max(1, +f.coats || 1), cov = +f.coverage, op = Math.min(60, Math.max(0, +f.openings || 0));
    if (!(area > 0) || !(h > 0) || !(cov > 0)) return null;
    const side = Math.sqrt(area / rooms), wall = rooms * 4 * side * h * (1 - op / 100); // assumes roughly square rooms: a rough estimate only
    const litres = (wall * coats) / cov; const pc = +f.pcoverage;
    const pl = f.primer && pc > 0 ? wall / pc : 0;
    const v = (p, label) => p?.variants.find((x) => x.label.startsWith(label));
    const pk = sel ? packs(litres, v(sel, "20"), v(sel, "10")) : null;
    return { wall, litres, pl, pk };
  }, [f, sel]);
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container two">
    <div><h1>{t("calculator")}</h1>
      <form className="form" onSubmit={(e) => e.preventDefault()}>
        <label>House / floor area (sq.ft)<input type="number" min="1" inputMode="numeric" value={f.area} onChange={set("area")} /></label>
        <label>Number of rooms<input type="number" min="1" value={f.rooms} onChange={set("rooms")} /></label>
        <label>Wall height (ft)<input type="number" min="1" value={f.height} onChange={set("height")} /></label>
        <label>Number of coats<select value={f.coats} onChange={set("coats")}><option>1</option><option>2</option><option>3</option></select></label>
        <label>Interior or exterior<select value={f.kind} onChange={set("kind")}><option value="interior">Interior</option><option value="exterior">Exterior</option></select></label>
        <label>Surface condition<select value={f.surface} onChange={set("surface")}><option value="new">New plaster</option><option value="painted">Previously painted</option><option value="rough">Rough / damaged</option></select></label>
        <label>Paint coverage (sq.ft per litre per coat)<input type="number" min="1" value={f.coverage} onChange={set("coverage")} placeholder="Enter the coverage for your paint" />
          <span className="muted">{s.calc_coverage_sqft_per_litre ? "Default set by Vaanavil Paints (estimate)." : "We have not published a coverage figure. Please ask us, or check the pack label, and enter it here."}</span></label>
        <label>Doors/windows deduction (%)<input type="number" min="0" max="60" value={f.openings} onChange={set("openings")} /></label>
        <label style={{ display: "flex", alignItems: "center", gap: ".5rem" }}><input type="checkbox" style={{ width: 22 }} checked={f.primer} onChange={set("primer")} /> Include primer</label>
        {f.primer && <label>Primer coverage (sq.ft per litre)<input type="number" min="1" value={f.pcoverage} onChange={set("pcoverage")} /></label>}
        <label>Product for price estimate<select value={sel?.id || ""} onChange={set("product")}>{list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      </form></div>
    <div className="card" aria-live="polite"><div className="body"><h2>Estimate</h2>
      {!r ? <p>Enter area, wall height and a coverage figure to see an estimate.</p> : <>
        <p>Approx. paintable wall area: <strong>{Math.round(r.wall).toLocaleString("en-IN")} sq.ft</strong></p>
        <p>Estimated paint: <strong>{r.litres.toFixed(1)} litres</strong></p>
        {r.pl > 0 && <p>Estimated primer: <strong>{r.pl.toFixed(1)} litres</strong></p>}
        {r.pk && <><p>Approx. packs of {sel.name}: <strong>{r.pk.n20 ? `${r.pk.n20} × 20 litre` : ""}{r.pk.n20 && r.pk.n10 ? " + " : ""}{r.pk.n10 ? `${r.pk.n10} × 10 litre` : ""}</strong></p>
          <p className="price">Approx. price: {inr(r.pk.cost)}</p>
          <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}><Link className="btn" to={L(lang, `/products/${sel.slug}`)}>View {sel.name}</Link>
            <WhatsAppButton message={`Vanakkam Vaanavil Paints!\n\nI used the paint calculator.\nArea: ${f.area} sq.ft, Rooms: ${f.rooms}, Coats: ${f.coats}, ${f.kind}\nEstimated paint: ${r.litres.toFixed(1)} litres\nProduct: ${sel.name}\n\nPlease confirm quantity and price.\n\nThank you.`}>{t("enquire")}</WhatsAppButton></div></>}</>}
      <p className="note">This is an approximation only. Actual quantity depends on surface condition ({f.surface === "rough" ? "rough surfaces usually absorb more paint" : "your selection"}), real coverage, room shape and how the paint is applied. We assume roughly square rooms.</p>
    </div></div>
  </div>
  <div className="container prose" style={{ marginTop: "2rem" }}>
    <h2>How is paint quantity worked out?</h2>
    <p>Paint needed (litres) = paintable wall area × number of coats ÷ coverage per litre. Wall area is estimated from your floor area, number of rooms and wall height, less doors and windows.</p>
    <h3>1000 sqft house paint quantity — Veedu paint panna evlo litre venum?</h3>
    <p>It depends on wall height, number of rooms, coats and the coverage of the paint you choose. Enter your numbers above for a quick estimate, and message us on WhatsApp to confirm before ordering.</p>
    <h3>20 litre paint coverage</h3><p>Coverage differs by product and surface. Check the pack label or ask us; then enter that figure in the calculator.</p>
    <h3>How many litres of paint for one room?</h3><p>Set rooms to 1 and enter the room's floor area and wall height to estimate it.</p>
    <p>See also: <Link to={L(lang, "/products")}>paint prices and pack sizes</Link>, <Link to={L(lang, "/services/interior-painting")}>interior painting enquiry</Link>.</p>
  </div></section></>);
}
