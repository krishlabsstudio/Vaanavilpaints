import { useEffect, useMemo, useState } from "react";
import { Badge, Empty, Icon, Modal, Pager, SearchBox, TableSkel, useAdmin } from "./ui";

export function Serp({ title, desc, url }) {
  const tl = (title || "").length, dl = (desc || "").length;
  return (<div><div className="serp"><div className="u">{url}</div><div className="t">{(title || "Page title").slice(0, 65)}</div><div className="d">{(desc || "Meta description will appear here.").slice(0, 160)}</div></div>
    <div className={"cnt" + (tl > 60 || (tl && tl < 20) ? " bad" : "")}>Title: {tl} chars (aim ~20–60)</div><div className={"cnt" + (dl > 160 || (dl && dl < 70) ? " bad" : "")}>Description: {dl} chars (aim ~70–160)</div></div>);
}

const FULL = ["textarea", "image", "variants"];

function Field({ f, v, set, opts }) {
  const { A } = useAdmin();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const id = "f_" + f.k;
  if (f.type === "bool") return <label className="ax-check" htmlFor={id}><input id={id} type="checkbox" checked={!!v} onChange={(e) => set(f.k, e.target.checked)} />{f.label}</label>;
  if (f.type === "textarea") return <label className={"ax-field full"} htmlFor={id}>{f.label}<textarea id={id} rows={f.rows} style={f.rows ? { minHeight: f.rows * 24 } : undefined} value={v ?? ""} onChange={(e) => set(f.k, e.target.value)} />{f.hint && <span className="ax-hint">{f.hint}</span>}</label>;
  if (f.type === "select") return <label className="ax-field" htmlFor={id}>{f.label}<select id={id} value={v ?? ""} onChange={(e) => set(f.k, f.num ? (e.target.value ? +e.target.value : null) : e.target.value)}><option value="">—</option>{(f.options || opts || []).map((o) => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}</select></label>;
  if (f.type === "image") return <div className="ax-field full"><span>{f.label}</span>
    <div className="ax-row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
      {v ? <img className="ax-thumb" style={{ width: 84, height: 84 }} src={v} alt="" /> : <div className="ax-thumb" style={{ width: 84, height: 84, display: "grid", placeItems: "center", color: "#d6ae55" }}><Icon n="image" size={26} /></div>}
      <div style={{ flex: 1, display: "grid", gap: ".4rem", minWidth: 0 }}>
        <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={f.label + " upload"} onChange={async (e) => { const file = e.target.files[0]; if (!file) return; setBusy(true); setErr(""); try { set(f.k, await A.upload(file)); } catch (x) { setErr(x.message); } setBusy(false); }} />
        <input placeholder="or paste image URL" value={v ?? ""} onChange={(e) => set(f.k, e.target.value)} />
        {busy && <span className="ax-hint">Uploading…</span>}{err && <span style={{ color: "var(--err)" }}>{err}</span>}
      </div></div></div>;
  if (f.type === "variants") return (<div className="ax-field full"><span>{f.label}</span>
    {(v || []).map((r, i) => { const up = (patch) => set(f.k, v.map((x, j) => (j === i ? { ...x, ...patch } : x)));
      return <div key={i} className="ax-card" style={{ padding: ".7rem", boxShadow: "none", background: "#faf6f4" }}><div className="ax-row" style={{ alignItems: "flex-end" }}>
        <label className="ax-field" style={{ width: 120 }}>Pack<input placeholder="20 Litre" value={r.label || ""} onChange={(e) => up({ label: e.target.value })} /></label>
        <label className="ax-field" style={{ width: 90 }}>Litres<input type="number" step="any" value={r.litres ?? ""} onChange={(e) => up({ litres: e.target.value })} /></label>
        <label className="ax-field" style={{ width: 120 }}>Price ₹<input type="number" step="any" value={r.price ?? ""} onChange={(e) => up({ price: e.target.value })} /></label>
        <label className="ax-field" style={{ width: 100 }} title="Leave empty if not tracked">Stock<input type="number" value={r.stock_qty ?? ""} onChange={(e) => up({ stock_qty: e.target.value })} /></label>
        <label className="ax-check" style={{ background: "#fff" }}><input type="checkbox" checked={r.active !== false} onChange={(e) => up({ active: e.target.checked })} />Active</label>
        <button type="button" className="ax-btn danger ic" aria-label="Remove pack" onClick={() => set(f.k, v.filter((_, j) => j !== i))}><Icon n="trash" size={15} /></button></div></div>; })}
    <div><button type="button" className="ax-btn ghost sm" onClick={() => set(f.k, [...(v || []), { label: "", litres: "", price: "", active: true }])}><Icon n="plus" size={14} />Add pack size</button></div></div>);
  return <label className="ax-field" htmlFor={id}>{f.label}<input id={id} type={f.type === "number" ? "number" : f.type === "datetime" ? "datetime-local" : "text"} value={f.type === "datetime" ? (v || "").slice(0, 16) : v ?? ""} onChange={(e) => set(f.k, e.target.value)} />{f.hint && <span className="ax-hint">{f.hint}</span>}</label>;
}

function Cell({ c, r }) {
  if (c.fmt) return c.fmt(r);
  const v = r[c.k];
  if (c.type === "image") return v ? <img className="ax-thumb" src={v} alt="" loading="lazy" /> : <div className="ax-thumb" />;
  if (c.type === "swatch") return <span className="ax-sw" style={{ background: v || "#fff" }} title={v || ""} />;
  if (typeof v === "boolean") { const [on, off] = c.badge || ["Yes", "No"]; return <Badge tone={v ? "ok" : ""}>{v ? on : off}</Badge>; }
  return <>{String(v ?? "") || <span className="ax-mute">—</span>}</>;
}

/** Generic admin list + modal editor. Same data props as before; adds search, filters, pagination, thumbnails and card view. */
export default function Crud({ title, endpoint, fields, cols, serp, blank = {}, urlPrefix = "", filters = [], view = "table", card, thumb, searchKeys = [], hint }) {
  const { A, toast, confirm } = useAdmin();
  const [rows, setRows] = useState(null); const [err, setErr] = useState(""); const [ed, setEd] = useState(null);
  const [saving, setSaving] = useState(false); const [fmsg, setFmsg] = useState(""); const [opts, setOpts] = useState({});
  const [q, setQ] = useState(""); const [fv, setFv] = useState({}); const [page, setPage] = useState(1);
  const size = view === "cards" ? 12 : 10;
  const load = () => A.get(`/api/admin/${endpoint}`).then((r) => { setRows(r); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => {
    setRows(null); setPage(1); setQ(""); setFv({}); setEd(null); load();
    fields.filter((f) => f.optionsFrom).forEach((f) => A.get(`/api/admin/${f.optionsFrom}`).then((r) => setOpts((o) => ({ ...o, [f.k]: r.map((x) => ({ v: x.id, l: x.name })) }))).catch(() => {}));
  }, [endpoint]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtered = useMemo(() => (rows || []).filter((r) => {
    if (q) { const hay = [...cols.map((c) => c.k), ...searchKeys].map((k) => (typeof r[k] === "object" ? "" : String(r[k] ?? ""))).join(" ").toLowerCase(); if (!hay.includes(q.toLowerCase())) return false; }
    return filters.every((f) => { const v = fv[f.k]; return v === undefined || v === "" || String(f.get ? f.get(r) : r[f.k]) === v; });
  }), [rows, q, fv, cols, filters, searchKeys]);
  useEffect(() => { setPage(1); }, [q, fv]);
  const pageRows = filtered.slice((page - 1) * size, page * size);
  const set = (k, v) => setEd((e) => ({ ...e, [k]: v }));
  const save = async (e) => {
    e.preventDefault(); setSaving(true); setFmsg("");
    try { ed.id ? await A.put(`/api/admin/${endpoint}/${ed.id}`, ed) : await A.post(`/api/admin/${endpoint}`, ed); toast(`${title} saved`); setEd(null); load(); }
    catch (x) { setFmsg(x.message); } setSaving(false);
  };
  const del = async (r) => {
    if (!(await confirm({ title: `Delete ${title.toLowerCase()}`, message: "This cannot be undone. Delete this item?", confirmText: "Delete", danger: true }))) return;
    try { await A.del(`/api/admin/${endpoint}/${r.id}`); toast(`${title} deleted`); load(); } catch (x) { toast(x.message, "err"); }
  };
  const opt = (f) => f.options === "auto" ? [...new Set((rows || []).map((r) => (f.get ? f.get(r) : r[f.k])).filter(Boolean))].sort().map((v) => ({ v, l: v })) : f.options;
  const acts = (r) => <div className="ax-acts"><button className="ax-btn ghost sm" onClick={() => { setFmsg(""); setEd({ ...r }); }}><Icon n="edit" size={14} />Edit</button><button className="ax-btn danger sm" onClick={() => del(r)}><Icon n="trash" size={14} />Delete</button></div>;
  return (<div className="ax-page">
    <div className="ax-head"><div><h2>{title}</h2><p>{rows ? `${rows.length} total` : "Loading…"}{hint ? ` · ${hint}` : ""}</p></div>
      <button className="ax-btn" onClick={() => { setFmsg(""); setEd({ ...blank }); }}><Icon n="plus" size={16} />Add {title.toLowerCase()}</button></div>
    {err && <div className="ax-note" role="alert"><span>{err}</span><button className="ax-btn ghost sm" onClick={load}>Retry</button></div>}
    <div className="ax-bar"><SearchBox value={q} onChange={setQ} placeholder={`Search ${title.toLowerCase()}…`} />
      {filters.map((f) => <select key={f.k} aria-label={f.label} value={fv[f.k] ?? ""} onChange={(e) => setFv({ ...fv, [f.k]: e.target.value })}><option value="">{f.label}: all</option>{(opt(f) || []).map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>)}</div>
    {rows === null && !err ? <div className="ax-card flush"><TableSkel /></div>
      : filtered.length === 0 ? <div className="ax-card"><Empty icon={rows?.length ? "search" : "inbox"} title={rows?.length ? "No matches found" : `No ${title.toLowerCase()} yet`} text={rows?.length ? "Try a different search or filter." : "Create the first one to get started."}
          action={!rows?.length && <button className="ax-btn" onClick={() => setEd({ ...blank })}><Icon n="plus" size={16} />Add {title.toLowerCase()}</button>} /></div>
      : view === "cards" ? <><div className="ax-cards">{pageRows.map((r) => <div key={r.id} className="ax-ci">
          <div className="im">{card?.swatch && r[card.swatch] ? <div style={{ width: "100%", height: "100%", background: r[card.swatch] }} /> : r[card?.image || "image_url"] ? <img src={r[card?.image || "image_url"]} alt="" loading="lazy" /> : <Icon n={card?.icon || "image"} size={34} style={{ color: "#d6ae55" }} />}</div>
          <div className="bd"><b>{String(r[card?.title || cols[0].k] ?? "")}</b>{card?.sub && <span className="ax-mute">{card.sub(r)}</span>}
            {card?.badge && <div><Badge tone={r[card.badge.k] ? "ok" : ""}>{r[card.badge.k] ? card.badge.on : card.badge.off}</Badge></div>}</div>
          <div className="ft">{acts(r)}</div></div>)}</div><div className="ax-card flush" style={{ marginTop: "1rem" }}><Pager page={page} size={size} total={filtered.length} onPage={setPage} /></div></>
      : <div className="ax-card flush"><div className="ax-tw"><table className="ax-t stack"><thead><tr>{cols.map((c) => <th key={c.k} className={c.num ? "num" : ""}>{c.label}</th>)}<th /></tr></thead>
          <tbody>{pageRows.map((r) => <tr key={r.id}>{cols.map((c, i) => <td key={c.k} data-l={c.label} className={c.num ? "num" : ""}>
            {i === 0 && thumb ? <div className="ax-cell">{r[thumb] ? <img className="ax-thumb" src={r[thumb]} alt="" loading="lazy" /> : <div className="ax-thumb" />}<b><Cell c={c} r={r} /></b></div> : i === 0 ? <b><Cell c={c} r={r} /></b> : <Cell c={c} r={r} />}</td>)}
            <td>{acts(r)}</td></tr>)}</tbody></table></div><Pager page={page} size={size} total={filtered.length} onPage={setPage} /></div>}
    <Modal open={!!ed} onClose={() => setEd(null)} size="lg" title={ed ? `${ed.id ? "Edit" : "New"} ${title.toLowerCase()}` : ""}
      footer={<><button type="button" className="ax-btn ghost" onClick={() => setEd(null)}>Cancel</button><button type="submit" form="ax-crud-form" className="ax-btn" disabled={saving}>{saving ? "Saving…" : "Save"}</button></>}>
      {ed && <form id="ax-crud-form" onSubmit={save}><div className="ax-fields">
        {fields.map((f) => FULL.includes(f.type) || f.full ? <div key={f.k} style={{ gridColumn: "1/-1" }}><Field f={f} v={ed[f.k]} set={set} opts={opts[f.k]} /></div> : <Field key={f.k} f={f} v={ed[f.k]} set={set} opts={opts[f.k]} />)}
        {serp && <div style={{ gridColumn: "1/-1" }}><h4 style={{ margin: ".4rem 0" }}>Google preview</h4><Serp title={ed[serp.title] || ed.name || ed.title} desc={ed[serp.desc]} url={`${window.location.origin}/en${urlPrefix}${ed.slug ? "/" + ed.slug : ""}`} /></div>}
        {fmsg && <div className="ax-note" role="alert" style={{ gridColumn: "1/-1", margin: 0 }}>{fmsg}</div>}</div></form>}
    </Modal></div>);
}
