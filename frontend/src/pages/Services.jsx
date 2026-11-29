import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useLang, useT, L, Crumbs, WhatsAppButton } from "../components/shared";
import { useSettings } from "../store";
import { useSeo, useBase, breadcrumbLd } from "../seo";
import { serviceMessage } from "../whatsapp";
import NotFound from "./NotFound";

const SERVICES = {
  "interior-painting": { name: "Interior Painting", type: "Interior", title: "Interior Painting Services in Poolangulam & Tenkasi | Vaanavil Paints",
    desc: "Enquire about interior home painting from Vaanavil Paints, Poolangulam. Tell us about your rooms and we will contact you to discuss.",
    body: "Interior painting for the rooms of your home. Share the type of house, approximate area and location, and we will contact you to discuss your requirements and colour choices.",
    faqs: [["How do I get an interior painting estimate?", "Fill in the enquiry form or message us on WhatsApp with your house type, approximate area and location. We will get back to you to discuss."], ["Veedu paint adikka contractor venum — enna pannanum?", "Enquiry form-ah fill pannunga illa WhatsApp-la message anuppunga. Naanga contact panni pesuvom."], ["Which paint should I use indoors?", "See our products page, or ask us — we can suggest from the products we sell."]] },
  "exterior-painting": { name: "Exterior Painting", type: "Exterior", title: "Exterior House Painting Enquiry | Vaanavil Paints, Poolangulam",
    desc: "Enquire about exterior house painting from Vaanavil Paints, Poolangulam, Tenkasi District. Contact us to confirm service availability in your area.",
    body: "Exterior painting for house walls. Service availability depends on your location, so please send your details and we will confirm whether we can serve your area.",
    faqs: [["Do you paint outside Poolangulam?", "Please contact us with your location and we will confirm whether we can serve your area."], ["Exterior paint price evlo?", "Check the Products page for current pack prices, or ask us on WhatsApp."]] },
};

export default function Services() {
  const { service } = useParams(); const lang = useLang(); const t = useT(); const base = useBase(); const s = useSettings();
  const sv = service ? SERVICES[service] : null;
  const crumbs = [{ name: t("home"), path: "" }, { name: t("services"), path: "/services" }, ...(sv ? [{ name: sv.name, path: `/services/${service}` }] : [])];
  const [f, setF] = useState({ name: "", phone: "", location: "", service_type: sv?.type || "Interior", house_type: "", area_sqft: "", preferred_date: "", message: "" });
  const [st, setSt] = useState({ busy: false, ok: false, err: "" });
  const path = service ? `/services/${service}` : "/services";
  useSeo({ lang, path, translated: !service, title: sv ? sv.title : lang === "ta" ? "வீட்டு பெயிண்டிங் சேவைகள் | வானவில் பெயிண்ட்ஸ்" : "Home Painting Services in Poolangulam, Tenkasi | Vaanavil Paints",
    description: sv ? sv.desc : "Interior and exterior home painting enquiries from Vaanavil Paints, Poolangulam, Tenkasi District.",
    jsonLd: [breadcrumbLd(base, lang, crumbs), { "@context": "https://schema.org", "@type": "Service", name: sv ? sv.name : "Home painting services", provider: { "@type": "Organization", name: s.business_name, url: base }, areaServed: { "@type": "AdministrativeArea", name: "Tenkasi District, Tamil Nadu" } }] });
  if (service && !sv) return <NotFound />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setSt({ busy: true, ok: false, err: "" });
    try { await api.post("/api/painting-enquiries", f); setSt({ busy: false, ok: true, err: "" }); } catch (er) { setSt({ busy: false, ok: false, err: er.message }); }
  };
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container">
    <h1>{sv ? sv.name : t("services")}</h1>
    {sv ? <p>{sv.body}</p> : <><p>Painting enquiries for homes from Vaanavil Paints, Poolangulam, Alangulam Taluk, Tenkasi District.</p>
      <div className="grid g3">{Object.entries(SERVICES).map(([k, v]) => <Link key={k} className="card" style={{ textDecoration: "none", color: "inherit" }} to={L(lang, `/services/${k}`)}><div className="body"><h3>{v.name}</h3><p className="muted">{v.body}</p></div></Link>)}</div></>}
    <p className="note" style={{ margin: "1rem 0" }}>Service availability depends on your location. Please contact us first; we do not promise service in areas we have not confirmed.</p>
    <div className="two"><div><h2>Painting enquiry</h2>
      <form className="form" onSubmit={submit}>
        <label>Name<input required minLength={2} value={f.name} onChange={set("name")} autoComplete="name" /></label>
        <label>Phone<input required type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" /></label>
        <label>Location<input required value={f.location} onChange={set("location")} /></label>
        <label>Service type<select value={f.service_type} onChange={set("service_type")}><option>Interior</option><option>Exterior</option><option>Both</option></select></label>
        <label>House type<input value={f.house_type} onChange={set("house_type")} placeholder="e.g. independent house, apartment" /></label>
        <label>Approximate area (sq.ft, optional)<input inputMode="numeric" value={f.area_sqft} onChange={set("area_sqft")} /></label>
        <label>Preferred date (optional)<input type="date" value={f.preferred_date} onChange={set("preferred_date")} /></label>
        <label>Message<textarea value={f.message} onChange={set("message")} /></label>
        {st.err && <div className="msg" role="alert">{st.err}</div>}{st.ok && <div className="msg ok" role="status">Enquiry saved. We will contact you. You can also send the details on WhatsApp.</div>}
        <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}><button className="btn" disabled={st.busy}>{st.busy ? "Sending…" : "Submit enquiry"}</button>
          <WhatsAppButton message={serviceMessage(f)} onBefore={() => { if (!f.name || !f.phone) { setSt({ busy: false, ok: false, err: "Enter your name and phone first." }); return false; } }}>WhatsApp this enquiry</WhatsAppButton></div>
      </form></div>
      <div><h2>FAQs</h2>{(sv ? sv.faqs : [...SERVICES["interior-painting"].faqs.slice(0, 1), ...SERVICES["exterior-painting"].faqs.slice(0, 1)]).map(([q, a]) => <details key={q}><summary><strong>{q}</strong></summary><p>{a}</p></details>)}
        <h2>Related</h2><p><Link to={L(lang, "/products")}>Paint products</Link> · <Link to={L(lang, "/paint-calculator")}>Paint calculator</Link> · <Link to={L(lang, "/colour-combinations")}>Colour ideas</Link> · <Link to={L(lang, "/locations/poolangulam")}>Poolangulam</Link></p></div></div>
  </div></section></>);
}
