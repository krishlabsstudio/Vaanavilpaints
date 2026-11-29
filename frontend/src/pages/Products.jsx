import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLang, useT, useFetch, ProductCard, Crumbs } from "../components/shared";
import { useSeo, useBase, breadcrumbLd } from "../seo";

const minPrice = (p) => {
  const n = (p.variants || []).map((v) => Number(v.price)).filter((x) => Number.isFinite(x));
  return n.length ? Math.min(...n) : Infinity;
};

export default function Products() {
  const lang = useLang(); const t = useT(); const base = useBase();
  const { data, loading, error } = useFetch("/api/products");
  const [sp] = useSearchParams();
  const [cat, setCat] = useState(sp.get("cat") || "");
  const [q, setQ] = useState(sp.get("q") || "");
  const [sort, setSort] = useState("featured");
  const crumbs = [{ name: t("home"), path: "" }, { name: t("products"), path: "/products" }];
  const ov = useSeo({ lang, path: "/products", title: lang === "ta" ? "பெயிண்ட் தயாரிப்புகள் மற்றும் விலை | வானவில் பெயிண்ட்ஸ்" : "Paint Products & Prices | Vaanavil Paints",
    description: "Interior, exterior and primer products from Vaanavil Paints in 10 litre and 20 litre packs. See prices and enquire on WhatsApp.", jsonLd: [breadcrumbLd(base, lang, crumbs)] });
  const cats = [...new Set((data || []).map((p) => p.category).filter(Boolean))];
  const term = q.trim().toLowerCase();
  const list = (data || []).filter((p) => (!cat || p.category === cat)
    && (!term || [p.name, p.category, ...(p.variants || []).map((v) => v.label)].join(" ").toLowerCase().includes(term)));
  if (sort === "low") list.sort((a, b) => minPrice(a) - minPrice(b));
  else if (sort === "high") list.sort((a, b) => (minPrice(b) === Infinity ? -1 : minPrice(b)) - (minPrice(a) === Infinity ? -1 : minPrice(a)));
  else if (sort === "name") list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return (<><Crumbs lang={lang} items={crumbs} />
    <section className="s" style={{ paddingTop: 0 }}><div className="container">
      <h1>{ov.h1 || t("products")}</h1>
      <div style={{ display: "flex", gap: ".7rem", flexWrap: "wrap", margin: "1rem 0" }}>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search products or pack sizes…"
          aria-label="Search products"
          style={{ flex: "1 1 260px", minWidth: 0 }}
        />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products" style={{ flex: "0 1 220px" }}>
          <option value="featured">Sort: Featured</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
      <div className="filters" role="group" aria-label="Filter by category"><button aria-pressed={!cat} onClick={() => setCat("")}>All</button>{cats.map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      {!loading && !error && <p className="muted" aria-live="polite">{list.length} {list.length === 1 ? "product" : "products"}</p>}
      {loading ? <div className="grid">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 300 }} />)}</div> : error ? <p className="msg">Could not load products. Please refresh.</p>
        : list.length === 0 ? <p>No products match your search. <button className="btn sm ghost" onClick={() => { setQ(""); setCat(""); }}>Clear filters</button></p>
          : <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} lang={lang} />)}</div>}
    </div></section></>);
}
