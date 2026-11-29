import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang, useT, L, useFetch, Crumbs, Img } from "../components/shared";
import { useSeo, useBase, breadcrumbLd } from "../seo";
const ROOMS = { "living-room": "Living room", bedroom: "Bedroom", kitchen: "Kitchen", "kids-room": "Kids' room", "dining-room": "Dining room", exterior: "Exterior" };

export default function Colours() {
  const lang = useLang(); const t = useT(); const base = useBase(); const [f, setF] = useState("");
  const { data, loading } = useFetch("/api/colour-combinations");
  const crumbs = [{ name: t("home"), path: "" }, { name: t("colours"), path: "/colour-combinations" }];
  const ov = useSeo({ lang, path: "/colour-combinations", title: lang === "ta" ? "வீட்டிற்கான நிற யோசனைகள் | வானவில் பெயிண்ட்ஸ்" : "Interior & Exterior House Colour Combinations | Vaanavil Paints",
    description: "Browse interior and exterior colour ideas with shade names and codes from Vaanavil Paints. Find a colour combination for your home.", jsonLd: [breadcrumbLd(base, lang, crumbs)] });
  const rooms = [...new Set((data || []).map((c) => c.room_type))];
  const list = (data || []).filter((c) => !f || c.room_type === f);
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container">
    <h1>{ov.h1 || t("colours")}</h1>
    <p className="note">These are colour ideas and previews, not completed projects. Screen colours may differ from real paint — please confirm a shade with us before buying.</p>
    <div className="filters" role="group" aria-label="Filter by room" style={{ marginTop: "1rem" }}><button aria-pressed={!f} onClick={() => setF("")}>All</button>{rooms.map((r) => <button key={r} aria-pressed={f === r} onClick={() => setF(r)}>{ROOMS[r] || r}</button>)}</div>
    {loading ? <div className="skeleton" style={{ height: 240 }} /> : <div className="grid g3">{list.map((c) => (
      <Link key={c.id} className="card" style={{ textDecoration: "none", color: "inherit" }} to={L(lang, `/colour-combinations/${c.slug}`)}>
        <div className="media cover"><Img src={c.image_url} alt={c.image_alt} w={600} h={340} /></div>
        <div className="body"><h3>{c.title}</h3><span className="muted" style={{ display: "flex", alignItems: "center", gap: ".5rem" }}>
          {c.hex_color && <i aria-hidden="true" style={{ width: 20, height: 20, borderRadius: "50%", background: c.hex_color, border: "1px solid #ddd", flex: "none" }} />}
          {c.shade_name}{c.shade_code ? ` · ${c.shade_code}` : ""}
        </span><span className="tag">{ROOMS[c.room_type] || c.room_type}</span></div></Link>))}</div>}
  </div></section></>);
}
