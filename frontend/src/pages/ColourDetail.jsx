import { Link, useParams } from "react-router-dom";
import { useLang, useT, L, useFetch, Crumbs, Img, WhatsAppButton } from "../components/shared";
import { useSeo, useBase, breadcrumbLd } from "../seo";
import NotFound from "./NotFound";

export default function ColourDetail() {
  const { slug } = useParams(); const lang = useLang(); const t = useT(); const base = useBase();
  const { data, loading } = useFetch("/api/colour-combinations"); const prods = useFetch("/api/products");
  const c = (data || []).find((x) => x.slug === slug);
  const crumbs = c ? [{ name: t("home"), path: "" }, { name: t("colours"), path: "/colour-combinations" }, { name: c.title, path: `/colour-combinations/${c.slug}` }] : [];
  useSeo({ lang, path: `/colour-combinations/${slug}`, translated: false, image: c?.image_url, title: c ? c.seo_title || `${c.title} Colour Idea | Vaanavil Paints` : "Colour idea | Vaanavil Paints",
    description: c ? c.seo_description || `${c.shade_name} ${c.shade_code} colour idea for a ${c.room_type.replace("-", " ")} from Vaanavil Paints. Ask us to confirm the shade before buying.` : "", jsonLd: c ? [breadcrumbLd(base, lang, crumbs)] : [] });
  if (loading) return <div className="container s"><div className="skeleton" style={{ height: 300 }} /></div>;
  if (!c) return <NotFound />;
  const related = (data || []).filter((x) => x.id !== c.id && x.room_type === c.room_type).slice(0, 3);
  const rp = (prods.data || []).filter((p) => (c.related_product_slug ? p.slug === c.related_product_slug : false));
  const rows = [["Main wall", c.main_wall], ["Accent wall", c.accent_wall], ["Ceiling", c.ceiling], ["Shade", c.shade_name], ["Shade code", c.shade_code]].filter((r) => r[1]);
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container two">
    <div className="card"><div className="media cover" style={{ aspectRatio: "16/9" }}><Img src={c.image_url} alt={c.image_alt} w={900} h={506} eager /></div></div>
    <div><h1>{c.title}</h1>{c.hex_color && (
        <>
          <div className="swatch" style={{ background: c.hex_color }} role="img" aria-label={`Colour swatch ${c.hex_color}`} />
          <p className="muted" style={{ marginTop: ".4rem" }}>
            <strong style={{ color: "inherit" }}>{c.shade_name}</strong>{c.shade_code ? ` · ${c.shade_code}` : ""} · {c.hex_color}
          </p>
        </>
      )}
      <p>{c.description}</p>
      <table className="t"><tbody>{rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>
      <p className="note">This is a colour idea, not a completed project. Screen colours may differ from real paint; the shade is not guaranteed to be an exact match until confirmed by us.</p>
      <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}>
        <WhatsAppButton message={`Vanakkam Vaanavil Paints!\n\nI like this colour idea: ${c.title} (${c.shade_name} ${c.shade_code}).\nLink: ${base}/${lang}/colour-combinations/${c.slug}\n\nPlease share details and availability.\n\nThank you.`}>{t("enquire")}</WhatsAppButton>
        <Link className="btn burg" to={L(lang, "/products")}>{t("products")}</Link></div>
      {rp.length > 0 && <p>Related product: {rp.map((p) => <Link key={p.id} to={L(lang, `/products/${p.slug}`)}>{p.name}</Link>)}</p>}
    </div></div></section>
    {related.length > 0 && <section className="s soft"><div className="container"><h2>More colour ideas</h2><div className="grid g3">{related.map((r) => <Link key={r.id} className="card" style={{ textDecoration: "none", color: "inherit" }} to={L(lang, `/colour-combinations/${r.slug}`)}><div className="media cover"><Img src={r.image_url} alt={r.image_alt} w={600} h={340} /></div><div className="body"><h3>{r.title}</h3></div></Link>)}</div></div></section>}
  </>);
}
