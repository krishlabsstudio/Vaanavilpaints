import { useState } from "react";
import { api } from "../api";
import { useLang, useT, Crumbs, WhatsAppButton } from "../components/shared";
import { useSettings } from "../store";
import { useSeo, useBase, breadcrumbLd, businessLd } from "../seo";

export default function Contact() {
  const lang = useLang(); const t = useT(); const s = useSettings(); const base = useBase();
  const crumbs = [{ name: t("home"), path: "" }, { name: t("contact"), path: "/contact" }];
  useSeo({ lang, path: "/contact", title: lang === "ta" ? "தொடர்புக்கு | வானவில் பெயிண்ட்ஸ், பூலாங்குளம்" : "Contact Vaanavil Paints | Poolangulam, Tenkasi", description: "Address, phone, WhatsApp and map for Vaanavil Paints, Poolangulam, Tenkasi District.", jsonLd: [breadcrumbLd(base, lang, crumbs)] });
  const [f, setF] = useState({ name: "", phone: "", email: "", message: "" }); const [st, setSt] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setSt({ busy: true }); try { await api.post("/api/enquiries", f); setSt({ ok: true }); setF({ name: "", phone: "", email: "", message: "" }); } catch (er) { setSt({ err: er.message }); } };
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container two">
    <div><h1>{t("contact")}</h1><address style={{ fontStyle: "normal" }}><p>{s.address}</p>
      <p>Phone: <a href={`tel:+91${s.phone_primary}`}>{s.phone_primary}</a>{s.phone_company && <> · <a href={`tel:+91${s.phone_company}`}>{s.phone_company}</a></>}<br />Email: <a href={`mailto:${s.email}`}>{s.email}</a>{s.email_extra && <> · <a href={`mailto:${s.email_extra}`}>{s.email_extra}</a></>}</p>
      {s.business_hours && <p>Hours: {s.business_hours}</p>}</address>
      <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap" }}><WhatsAppButton>{t("whatsapp")}</WhatsAppButton><a className="btn burg" href={`tel:+91${s.phone_primary}`}>{t("callUs")}</a>{s.maps_url && <a className="btn ghost" href={s.maps_url} target="_blank" rel="noopener noreferrer">Google Maps</a>}</div></div>
    <form className="form" onSubmit={submit}><h2>Send an enquiry</h2>
      <label>Name<input required value={f.name} onChange={set("name")} autoComplete="name" /></label>
      <label>Phone<input required type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" /></label>
      <label>Email (optional)<input type="email" value={f.email} onChange={set("email")} autoComplete="email" /></label>
      <label>Message<textarea required value={f.message} onChange={set("message")} /></label>
      {st.err && <div className="msg" role="alert">{st.err}</div>}{st.ok && <div className="msg ok" role="status">Thank you — your enquiry has been saved.</div>}
      <button className="btn" disabled={st.busy}>Send</button></form>
  </div></section></>);
}
