import { useEffect, useState } from "react";
import { Serp } from "./Crud";
import { Icon, Skel, useAdmin } from "./ui";

// Same keys and labels as before; only grouped into tabs.
const GROUPS = [
  ["Company details", "pin", [["business_name", "Business name"], ["address", "Address", "textarea"], ["business_hours", "Business hours (shown only if filled)"]]],
  ["Contact information", "phone", [["phone_primary", "Primary phone"], ["phone_company", "Company phone"], ["email", "Email"], ["email_extra", "Additional email"], ["whatsapp_number", "WhatsApp number (e.g. 919655846582)"], ["maps_url", "Google Maps link"], ["instagram", "Instagram URL"], ["youtube", "YouTube URL"], ["telegram", "Telegram URL"]]],
  ["Website content", "file", [["hero_title", "Hero title"], ["hero_subtitle", "Hero subtitle", "textarea"], ["about_text", "About text", "textarea"], ["privacy_text", "Privacy page text", "textarea"], ["terms_text", "Terms page text", "textarea"]]],
  ["Global SEO", "search", [["seo_site_title", "Website title"], ["seo_default_description", "Default meta description", "textarea"], ["seo_og_image", "Default OG image URL/path"], ["seo_canonical_base", "Canonical base URL (e.g. https://www.example.in)"], ["seo_noindex_all", "Block all indexing (true/false) – use only before launch"], ["gsc_verification", "Google Search Console verification code"], ["bing_verification", "Bing Webmaster verification code"], ["ga4_id", "Google Analytics 4 ID (G-XXXX, optional)"]]],
  ["Paint calculator (estimates)", "droplet", [["calc_coverage_sqft_per_litre", "Default coverage (sq.ft per litre per coat) – leave empty until confirmed"], ["calc_opening_deduction_pct", "Default doors/windows deduction (%)"]]],
  ["Mobile app popup", "phone", [["popup_enabled", "Enabled (true/false)"], ["popup_android_url", "Android download URL (https)"], ["popup_icon", "Icon URL"], ["popup_title", "Title"], ["popup_description", "Description", "textarea"]]],
];
const TABS = [...GROUPS.map((g) => g[0]), "Registration & favicon", "Admin profile"];

function Password() {
  const { A, toast } = useAdmin(); const [f, setF] = useState({ current_password: "", new_password: "", confirm: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setErr("");
    if (f.new_password !== f.confirm) { setErr("New passwords do not match"); return; }
    setBusy(true);
    try { await A.post("/api/admin/change-password", { current_password: f.current_password, new_password: f.new_password }); toast("Password changed"); setF({ current_password: "", new_password: "", confirm: "" }); } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return <form onSubmit={go} className="ax-fields" style={{ gridTemplateColumns: "1fr", maxWidth: 420 }}>
    <label className="ax-field">Current password<input type="password" autoComplete="current-password" required value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} /></label>
    <label className="ax-field">New password (min 8 characters)<input type="password" autoComplete="new-password" required minLength={8} value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} /></label>
    <label className="ax-field">Confirm new password<input type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></label>
    {err && <div className="ax-note" role="alert" style={{ margin: 0 }}>{err}</div>}<div><button className="ax-btn" disabled={busy}><Icon n="key" size={15} />{busy ? "Saving…" : "Change password"}</button></div></form>;
}

export default function Settings() {
  const { A, toast } = useAdmin(); const [s, setS] = useState(null); const [err, setErr] = useState(""); const [tab, setTab] = useState(TABS[0]); const [me, setMe] = useState(null); const [saving, setSaving] = useState("");
  useEffect(() => { A.get("/api/admin/settings").then(setS).catch((e) => setErr(e.message)); A.get("/api/admin/me").then(setMe).catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (err) return <div className="ax-note" role="alert">{err}</div>;
  if (!s) return <Skel h={300} style={{ borderRadius: 18 }} />;
  const save = async (keys, label) => {
    const body = {}; keys.forEach((k) => (body[k] = s[k])); setSaving(label);
    try { await A.patch("/api/admin/settings", body); toast(`${label} saved`); } catch (x) { toast(x.message, "err"); } setSaving("");
  };
  const favUp = async (file) => { try { const u = await A.upload(file, "favicon"); const v = String(Date.now()); setS({ ...s, favicon_url: u, favicon_version: v }); await A.patch("/api/admin/settings", { favicon_url: u, favicon_version: v }); toast("Favicon updated"); } catch (x) { toast(x.message, "err"); } };
  const group = GROUPS.find((g) => g[0] === tab);
  return <div className="ax-page">
    <div className="ax-head"><div><h2>Settings</h2><p>Company details, website content, SEO and your admin profile</p></div></div>
    <div className="ax-tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={"ax-tab" + (tab === t ? " on" : "")} onClick={() => setTab(t)}>{t}</button>)}</div>
    <div className="ax-card" style={{ maxWidth: 860 }}>
      {group && <form onSubmit={(e) => { e.preventDefault(); save(group[2].map((x) => x[0]), group[0]); }}><h3>{group[0]}</h3><div className="ax-fields">
        {group[2].map(([k, l, t]) => t ? <label key={k} className="ax-field full">{l}<textarea value={s[k] || ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></label> : <label key={k} className="ax-field">{l}<input value={s[k] || ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></label>)}
        {group[0] === "Global SEO" && <div style={{ gridColumn: "1/-1" }}><Serp title={s.seo_site_title} desc={s.seo_default_description} url={s.seo_canonical_base || window.location.origin} /></div>}</div>
        <div style={{ marginTop: "1rem" }}><button className="ax-btn" disabled={saving === group[0]}>{saving === group[0] ? "Saving…" : `Save ${group[0]}`}</button></div></form>}
      {tab === "Registration & favicon" && <div style={{ display: "grid", gap: "1.6rem" }}>
        <form onSubmit={(e) => { e.preventDefault(); save(["otp_override"], "OTP setting"); }}><h3>Registration OTP</h3><p className="ax-mute">Server default (.env OTP_ENABLED): {String(s.otp_env_default)}. Choose an override or follow the default.</p>
          <select value={s.otp_override || ""} onChange={(e) => setS({ ...s, otp_override: e.target.value })} style={{ maxWidth: 320 }}><option value="">Follow server default</option><option value="true">ON (OTP required)</option><option value="false">OFF (register directly)</option></select>
          <div style={{ marginTop: ".8rem" }}><button className="ax-btn">Save OTP setting</button></div></form>
        <div><h3>Favicon</h3><p className="ax-mute">Current: {s.favicon_url} (.ico or .png, under 200 KB)</p><input type="file" accept=".ico,image/x-icon,image/png" onChange={(e) => e.target.files[0] && favUp(e.target.files[0])} />
          <div style={{ marginTop: ".8rem" }}><button className="ax-btn ghost sm" onClick={async () => { const v = String(Date.now()); setS({ ...s, favicon_url: "/favicon.ico", favicon_version: v }); try { await A.patch("/api/admin/settings", { favicon_url: "/favicon.ico", favicon_version: v }); toast("Favicon reset"); } catch (x) { toast(x.message, "err"); } }}>Reset to default</button></div></div></div>}
      {tab === "Admin profile" && <div><h3>Admin profile</h3><dl className="ax-kv" style={{ marginBottom: "1.4rem" }}><dt>Signed in as</dt><dd>{me?.email || "—"}</dd></dl><h3>Change password</h3><Password /></div>}
    </div></div>;
}
