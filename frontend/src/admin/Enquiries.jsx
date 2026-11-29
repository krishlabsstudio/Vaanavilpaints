import { useEffect, useMemo, useState } from "react";
import { Badge, Empty, Icon, SearchBox, Skel, StatusBadge, fmtDate, useAdmin, waLink } from "./ui";

const KINDS = { painting: { label: "Painting enquiries", path: "painting-enquiries", statuses: ["New", "Contacted", "Quoted", "Completed", "Closed"] },
  contact: { label: "Contact enquiries", path: "enquiries", statuses: ["New", "Contacted", "Resolved", "Closed"] } };

function Card({ e, kind, onSaved }) {
  const { A, toast } = useAdmin(); const [st, setSt] = useState(e.status || "New"); const [notes, setNotes] = useState(e.admin_notes || ""); const [busy, setBusy] = useState(false);
  const dirty = st !== (e.status || "New") || notes !== (e.admin_notes || "");
  const save = async () => { setBusy(true); try { const r = await A.patch(`/api/admin/${KINDS[kind].path}/${e.id}`, { status: st, admin_notes: notes }); toast("Enquiry updated"); onSaved(r); } catch (x) { toast(x.message, "err"); } setBusy(false); };
  const details = kind === "painting" ? [["Service", e.service_type], ["House type", e.house_type], ["Location", e.location], ["Area (sq.ft)", e.area_sqft], ["Preferred date", e.preferred_date]].filter(([, v]) => v) : [];
  return <div className="ax-card">
    <div className="ax-row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
      <div><h3 style={{ margin: 0 }}>{e.name || "Unnamed"} <StatusBadge s={e.status} /></h3><span className="ax-mute">{fmtDate(e.created_at)}</span></div>
      <div className="ax-row" style={{ gap: ".3rem" }}>{e.phone && <a className="ax-btn ghost sm" href={`tel:${e.phone}`}><Icon n="phone" size={14} />{e.phone}</a>}
        {waLink(e.phone) && <a className="ax-btn ghost ic sm" href={waLink(e.phone)} target="_blank" rel="noreferrer" aria-label="WhatsApp" title="WhatsApp"><Icon n="wa" size={15} /></a>}
        {e.email && <a className="ax-btn ghost sm" href={`mailto:${e.email}`}><Icon n="mail" size={14} />{e.email}</a>}</div></div>
    {details.length > 0 && <div className="ax-row" style={{ margin: ".7rem 0 0" }}>{details.map(([k, v]) => <Badge key={k} tone="gold">{k}: {v}</Badge>)}</div>}
    <p style={{ whiteSpace: "pre-wrap", margin: ".8rem 0", background: "var(--bg)", borderRadius: 12, padding: ".7rem .9rem" }}>{e.message || <span className="ax-mute">No message provided.</span>}</p>
    <div className="ax-fields"><label className="ax-field">Status<select value={st} onChange={(x) => setSt(x.target.value)}>{KINDS[kind].statuses.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="ax-field">Admin notes (internal)<textarea value={notes} maxLength={4000} onChange={(x) => setNotes(x.target.value)} style={{ minHeight: 44 }} placeholder="Follow-up details, quote given, etc." /></label></div>
    <div style={{ marginTop: ".7rem" }}><button className="ax-btn sm" disabled={!dirty || busy} onClick={save}>{busy ? "Saving…" : "Save changes"}</button></div></div>;
}

export default function Enquiries() {
  const { A } = useAdmin(); const [kind, setKind] = useState("painting"); const [rows, setRows] = useState(null); const [err, setErr] = useState("");
  const [q, setQ] = useState(""); const [st, setSt] = useState("");
  const load = () => A.get(`/api/admin/${KINDS[kind].path}`).then((r) => { setRows(r); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { setRows(null); setQ(""); setSt(""); load(); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = useMemo(() => (rows || []).filter((r) => (!st || r.status === st) && (!q || [r.name, r.phone, r.email, r.message, r.location].join(" ").toLowerCase().includes(q.toLowerCase()))), [rows, q, st]);
  return <div className="ax-page">
    <div className="ax-head"><div><h2>Enquiries</h2><p>Follow up with customers and keep internal notes</p></div></div>
    <div className="ax-tabs" role="tablist">{Object.entries(KINDS).map(([k, v]) => <button key={k} role="tab" aria-selected={kind === k} className={"ax-tab" + (kind === k ? " on" : "")} onClick={() => setKind(k)}>{v.label}</button>)}</div>
    <div className="ax-bar"><SearchBox value={q} onChange={setQ} placeholder="Search name, phone, message…" />
      <select aria-label="Status" value={st} onChange={(e) => setSt(e.target.value)}><option value="">Status: all</option>{KINDS[kind].statuses.map((s) => <option key={s}>{s}</option>)}</select></div>
    {err && <div className="ax-note" role="alert"><span>{err}</span><button className="ax-btn ghost sm" onClick={load}>Retry</button></div>}
    {rows === null && !err ? <div className="ax-grid">{[0, 1, 2].map((i) => <Skel key={i} h={170} style={{ borderRadius: 18 }} />)}</div>
      : f.length === 0 ? <div className="ax-card"><Empty icon="message" title={rows?.length ? "No enquiries match" : "No enquiries yet"} text="New enquiries from the website will show up here." /></div>
      : <div className="ax-grid">{f.map((e) => <Card key={kind + e.id} e={e} kind={kind} onSaved={(r) => setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, ...r } : x)))} />)}</div>}
  </div>;
}
