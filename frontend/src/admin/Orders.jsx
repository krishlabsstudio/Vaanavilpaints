import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Badge, Empty, Icon, Modal, SearchBox, Skel, StatusBadge, TableSkel, fmtDate, fmtMoney, parseDate, useAdmin, waLink } from "./ui";
import { downloadInvoicePdf, printInvoice } from "./invoice";

export const STATUSES = ["Pending", "Confirmed", "Processing", "Packed", "Shipped", "Delivered", "Cancelled"];
const PAY_STATUS = ["Unpaid", "Partially Paid", "Paid", "Refunded"];
const PAY_METHOD = ["Cash", "UPI", "Bank Transfer", "Card", "Cash on Delivery", "Other"];
const LIMIT = 25;

function useInvoiceTools() {
  const { A, toast } = useAdmin(); const [busy, setBusy] = useState("");
  const run = async (key, fn) => { setBusy(key); try { await fn(); } catch (e) { toast(e.message || "Something went wrong", "err"); } setBusy(""); };
  return {
    busy,
    print: (id) => run("p" + id, async () => printInvoice(await A.get(`/api/admin/orders/${id}`))),
    pdf: (id, no) => run("d" + id, async () => { await downloadInvoicePdf(A, id, no); toast("Invoice PDF downloaded"); }),
  };
}

function Contact({ phone, email }) {
  return <div className="ax-row" style={{ gap: ".3rem" }}>
    {phone && <a className="ax-btn ghost ic sm" href={`tel:${phone}`} title={`Call ${phone}`} aria-label="Call customer"><Icon n="phone" size={15} /></a>}
    {waLink(phone) && <a className="ax-btn ghost ic sm" href={waLink(phone)} target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp customer"><Icon n="wa" size={15} /></a>}
    {email && <a className="ax-btn ghost ic sm" href={`mailto:${email}`} title={`Email ${email}`} aria-label="Email customer"><Icon n="mail" size={15} /></a>}
  </div>;
}
const ColourChip = ({ it }) => (it.colour_name || it.shade_code) ? <span className="ax-colour"><i style={{ background: /^#?[0-9a-f]{6}/i.test(it.colour_hex || "") ? (it.colour_hex[0] === "#" ? it.colour_hex : "#" + it.colour_hex) : "#fff" }} />{it.colour_name || "Colour"}{it.shade_code && <b>· {it.shade_code}</b>}</span> : null;
const None = ({ v, children }) => v ? <dd>{children ?? v}</dd> : <dd className="none">Not recorded</dd>;

export function StatusModal({ order, onClose, onDone }) {
  const { A, toast } = useAdmin();
  const [s, setS] = useState(order?.status || "Pending"); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { setS(order?.status || "Pending"); setNote(""); setErr(""); }, [order]);
  const save = async () => {
    if (s === order.status && !note) { onClose(); return; }
    setBusy(true); setErr("");
    try { const r = await A.patch(`/api/admin/orders/${order.id}`, { status: s, note }); toast(`Order ${order.order_number} is now ${s}`); onDone(r); onClose(); }
    catch (e) { setErr(e.message); } setBusy(false);
  };
  return <Modal open={!!order} onClose={onClose} size="sm" title={order ? `Update status · ${order.order_number}` : ""}
    footer={<><button className="ax-btn ghost" onClick={onClose}>Cancel</button><button className="ax-btn" onClick={save} disabled={busy}>{busy ? "Saving…" : "Update status"}</button></>}>
    {order && <><p style={{ margin: "0 0 .8rem" }} className="ax-mute">Current status: <StatusBadge s={order.status} /></p>
      {STATUSES.map((x) => <label key={x} className={"ax-opt" + (s === x ? " on" : "")}><input type="radio" name="st" checked={s === x} onChange={() => setS(x)} /><StatusBadge s={x} /></label>)}
      <label className="ax-field" style={{ marginTop: ".8rem" }}>Note (optional, saved in order history)<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. Courier booked, tracking shared on WhatsApp" /></label>
      {err && <div className="ax-note" role="alert" style={{ marginTop: ".8rem", marginBottom: 0 }}>{err}</div>}</>}
  </Modal>;
}

/* ===================== list ===================== */
export default function Orders() {
  const { A } = useAdmin(); const T = useInvoiceTools();
  const [rows, setRows] = useState(null); const [err, setErr] = useState("");
  const [status, setStatus] = useState(""); const [q, setQ] = useState(""); const [qd, setQd] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [page, setPage] = useState(1); const [upd, setUpd] = useState(null);
  useEffect(() => { const t = setTimeout(() => { setQd(q.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);
  const load = () => {
    const p = new URLSearchParams({ status, q: qd, page, limit: LIMIT }); if (from) p.set("date_from", from); if (to) p.set("date_to", to);
    return A.get(`/api/admin/orders?${p}`).then((r) => { setRows(r); setErr(""); }).catch((e) => setErr(e.message));
  };
  useEffect(() => { setRows(null); load(); }, [status, qd, from, to, page]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtered = status || qd || from || to;
  return <div className="ax-page">
    <div className="ax-head"><div><h2>Orders</h2><p>Track, update and invoice customer orders</p></div></div>
    <div className="ax-bar"><SearchBox value={q} onChange={setQ} placeholder="Order no., name, phone or email…" />
      <label className="ax-row ax-mute" style={{ gap: ".4rem" }}>From<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} style={{ width: 150 }} /></label>
      <label className="ax-row ax-mute" style={{ gap: ".4rem" }}>To<input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} style={{ width: 150 }} /></label>
      {(from || to) && <button className="ax-btn ghost sm" onClick={() => { setFrom(""); setTo(""); }}>Clear dates</button>}</div>
    <div className="ax-chips" style={{ marginBottom: "1rem" }}>{["", ...STATUSES].map((s) => <button key={s || "all"} className={"ax-chip" + (status === s ? " on" : "")} onClick={() => { setStatus(s); setPage(1); }}>{s || "All orders"}</button>)}</div>
    {err && <div className="ax-note" role="alert"><span>{err}</span><button className="ax-btn ghost sm" onClick={load}>Retry</button></div>}
    {rows === null && !err ? <div className="ax-card flush"><TableSkel rows={7} /></div>
      : rows && rows.length === 0 ? <div className="ax-card"><Empty icon="bag" title={filtered ? "No orders match your filters" : "No orders yet"} text={filtered ? "Try changing the status, dates or search." : "Orders placed on the website will appear here."} /></div>
      : rows && <div className="ax-card flush"><div className="ax-tw"><table className="ax-t stack"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th className="num">Total</th><th>Payment</th><th>Status</th><th /></tr></thead><tbody>
        {rows.map((o) => <tr key={o.id}>
          <td data-l="Order"><Link to={`/admin/orders/${o.id}`}><b>{o.order_number}</b></Link><div className="mute">{fmtDate(o.created_at)}</div></td>
          <td data-l="Customer"><b>{o.customer_name}</b><div className="mute">{o.phone}{o.email ? ` · ${o.email}` : ""}</div></td>
          <td data-l="Items" style={{ maxWidth: 300 }}>{o.items.slice(0, 2).map((i) => <div key={i.id} style={{ marginBottom: 3 }}>{i.product_name} <span className="ax-mute">({i.pack_label}) × {i.quantity}</span><div><ColourChip it={i} /></div></div>)}{o.items.length > 2 && <span className="ax-mute">+{o.items.length - 2} more item(s)</span>}</td>
          <td className="num" data-l="Total"><b>{fmtMoney(o.total)}</b></td>
          <td data-l="Payment">{o.payment_status ? <StatusBadge s={o.payment_status} /> : <span className="ax-mute">Not recorded</span>}</td>
          <td data-l="Status"><StatusBadge s={o.status} /></td>
          <td><div className="ax-acts">
            <Link className="ax-btn sm" to={`/admin/orders/${o.id}`}><Icon n="eye" size={14} />View</Link>
            <button className="ax-btn gold sm" onClick={() => setUpd(o)}>Update status</button>
            <button className="ax-btn ghost ic sm" title="Print invoice" aria-label="Print invoice" disabled={T.busy === "p" + o.id} onClick={() => T.print(o.id)}><Icon n="printer" size={15} /></button>
            <button className="ax-btn ghost ic sm" title="Download invoice PDF" aria-label="Download invoice PDF" disabled={T.busy === "d" + o.id} onClick={() => T.pdf(o.id, o.order_number)}><Icon n="download" size={15} /></button>
            <Contact phone={o.phone} email={o.email} /></div></td></tr>)}</tbody></table></div>
        <div className="ax-pager"><span>Page {page} · {rows.length} order{rows.length === 1 ? "" : "s"} shown</span><div className="ax-row"><button className="ax-btn ghost sm" disabled={page < 2} onClick={() => setPage(page - 1)}><Icon n="left" size={15} />Prev</button><button className="ax-btn ghost sm" disabled={rows.length < LIMIT} onClick={() => setPage(page + 1)}>Next<Icon n="right" size={15} /></button></div></div></div>}
    <StatusModal order={upd} onClose={() => setUpd(null)} onDone={load} />
  </div>;
}

/* ===================== detail (full page) ===================== */
function Timeline({ d }) {
  const st = d.order.status, flow = d.flow;
  if (st === "Cancelled") { const ev = [...d.history].reverse().find((h) => h.to_status === "Cancelled"); return <div className="ax-cancelled">This order was cancelled{ev ? ` on ${fmtDate(ev.created_at)}` : ""}{ev?.note ? ` — ${ev.note}` : ""}.</div>; }
  const cur = flow.indexOf(st);
  const when = (s) => { const h = d.history.find((x) => x.to_status === s); return h ? fmtDate(h.created_at, false) : ""; };
  return <div className="ax-steps" role="list" aria-label="Order progress">{flow.map((s, i) => { const done = i < cur || (st === "Delivered" && i === cur);
    return <div key={s} role="listitem" className={"ax-step" + (done ? " done" : i === cur ? " cur" : "")}><i>{done ? <Icon n="check" size={15} /> : i + 1}</i>{s}<div style={{ fontSize: ".7rem", minHeight: 14 }}>{when(s)}</div></div>; })}</div>;
}

export function OrderDetail() {
  const { id } = useParams(); const nav = useNavigate(); const { A, toast } = useAdmin(); const T = useInvoiceTools();
  const [d, setD] = useState(null); const [err, setErr] = useState(""); const [upd, setUpd] = useState(false);
  const [pay, setPay] = useState(null); const [ship, setShip] = useState(null); const [notes, setNotes] = useState(""); const [nb, setNb] = useState(false); const [mb, setMb] = useState(false);
  const apply = (r) => { setD(r); setNotes(r.order.admin_notes || ""); };
  useEffect(() => { setD(null); setErr(""); A.get(`/api/admin/orders/${id}`).then(apply).catch((e) => setErr(e.message)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (err) return <div className="ax-page"><div className="ax-note" role="alert"><span>{err}</span><Link className="ax-btn ghost sm" to="/admin/orders">Back to orders</Link></div></div>;
  if (!d) return <div className="ax-page"><Skel h={60} style={{ marginBottom: 16 }} /><Skel h={420} style={{ borderRadius: 18 }} /></div>;
  const { order: o, customer: c, payment: p, items } = d;
  const patch = async (body, okMsg) => { try { const r = await A.patch(`/api/admin/orders/${o.id}`, body); apply(r); toast(okMsg); return true; } catch (e) { toast(e.message, "err"); return false; } };
  const hist = [...d.history].reverse();
  const histText = (h) => h.kind === "created" ? "Order placed" : h.kind === "status" ? <>Status changed: <b>{h.from_status}</b> → <b>{h.to_status}</b></> : h.note;
  return <div className="ax-page">
    <div className="ax-head"><div><Link to="/admin/orders" className="ax-mute" onClick={(e) => { if (window.history.length > 1) { e.preventDefault(); nav(-1); } }}>← Back to orders</Link>
      <h2 style={{ marginTop: 4 }}>Order {o.order_number} <StatusBadge s={o.status} /></h2><p>Placed {fmtDate(o.created_at)}</p></div>
      <div className="ax-row"><button className="ax-btn gold" onClick={() => setUpd(true)}>Update status</button>
        <button className="ax-btn ghost" disabled={T.busy === "p" + o.id} onClick={() => T.print(o.id)}><Icon n="printer" size={16} />Print invoice</button>
        <button className="ax-btn ghost" disabled={T.busy === "d" + o.id} onClick={() => T.pdf(o.id, o.order_number)}><Icon n="download" size={16} />{T.busy === "d" + o.id ? "Preparing…" : "Download PDF"}</button></div></div>
    <div className="ax-card" style={{ marginBottom: "1rem" }}><h3>Order status timeline</h3><Timeline d={d} /></div>
    <div className="ax-detail"><div className="ax-col">
      <div className="ax-card"><h3>Order information</h3><dl className="ax-kv">
        <dt>Order ID</dt><dd>#{o.id}</dd><dt>Order number</dt><dd>{o.order_number}</dd><dt>Order date</dt><dd>{fmtDate(o.created_at)}</dd>
        <dt>Order status</dt><dd><StatusBadge s={o.status} /></dd><dt>Payment status</dt>{p.status ? <dd><StatusBadge s={p.status} /></dd> : <dd className="none">Not recorded</dd>}
        <dt>Total amount</dt><dd style={{ color: "var(--b)", fontSize: "1.1rem" }}>{fmtMoney(d.total)}</dd></dl></div>
      <div className="ax-card"><h3>Products ordered <span className="ax-mute">{items.length} item{items.length === 1 ? "" : "s"}</span></h3>
        {items.map((it) => <div className="ax-line" key={it.id}>
          <div className="im">{it.image_url ? <img src={it.image_url} alt={it.product_name} loading="lazy" /> : <Icon n="box" size={26} />}</div>
          <div className="mid"><b>{it.product_name}</b><span className="ax-mute">{it.category || "Category not available"}</span>
            <div className="ax-row" style={{ gap: ".4rem" }}>{it.colour_name || it.shade_code ? <ColourChip it={it} /> : <span className="ax-mute">No colour selected</span>}<Badge tone="gold">{it.pack_label || "Pack n/a"}</Badge></div>
            <span className="ax-mute">Qty {it.quantity} × {fmtMoney(it.unit_price)}</span></div>
          <div className="amt"><b>{fmtMoney(it.subtotal)}</b><div className="ax-mute">subtotal</div></div></div>)}
        <div className="ax-total"><div><span>Subtotal</span><span>{fmtMoney(d.subtotal)}</span></div>{Math.abs(d.other_charges) >= 0.005 && <div><span>Other charges</span><span>{fmtMoney(d.other_charges)}</span></div>}<div className="t"><span>Total</span><span>{fmtMoney(d.total)}</span></div></div></div>
      <div className="ax-card"><h3>Customer notes</h3>{o.notes ? <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{o.notes}</p> : <p className="ax-mute" style={{ margin: 0 }}>The customer left no notes.</p>}</div>
      <div className="ax-card"><h3>Order history</h3><ul className="ax-hist">{hist.map((h, i) => <li key={i}>{histText(h)}{h.kind === "status" && h.note && <div className="ax-mute">“{h.note}”</div>}<div className="ax-mute">{fmtDate(h.created_at)}{h.admin_email ? ` · ${h.admin_email}` : ""}</div></li>)}</ul></div>
    </div><div className="ax-col">
      <div className="ax-card"><h3>Customer information <Contact phone={c.phone} email={c.email} /></h3><dl className="ax-kv">
        <dt>Name</dt><dd>{c.name}</dd><dt>Phone</dt><None v={c.phone} /><dt>Email</dt><None v={c.email} />
        <dt>Delivery address</dt><dd style={{ whiteSpace: "pre-wrap" }}>{c.address || "—"}</dd>
        <dt>City</dt><None v={c.city} /><dt>District</dt><None v={c.district} /><dt>State</dt><None v={c.state} /><dt>Pincode</dt><None v={c.pincode} /></dl>
        <div style={{ marginTop: ".9rem", display: "flex", gap: ".5rem", flexWrap: "wrap" }}><button className="ax-btn ghost sm" onClick={() => setShip({ ship_city: c.city, ship_district: c.district, ship_state: c.state, ship_pincode: c.pincode })}><Icon n="edit" size={14} />Edit delivery details</button>
          {c.user_id && <Link className="ax-btn ghost sm" to={`/admin/customers?open=${c.user_id}`}><Icon n="user" size={14} />Customer profile</Link>}</div></div>
      <div className="ax-card"><h3>Payment information</h3><dl className="ax-kv"><dt>Method</dt><None v={p.method} /><dt>Reference</dt><None v={p.reference} /><dt>Status</dt>{p.status ? <dd><StatusBadge s={p.status} /></dd> : <dd className="none">Not recorded</dd>}<dt>Total amount</dt><dd>{fmtMoney(d.total)}</dd></dl>
        <div style={{ marginTop: ".9rem" }}><button className="ax-btn ghost sm" onClick={() => setPay({ payment_status: p.status, payment_method: p.method, payment_reference: p.reference })}><Icon n="edit" size={14} />Record / edit payment</button></div></div>
      <div className="ax-card"><h3>Admin notes <span className="ax-mute">Internal only</span></h3>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={4000} placeholder="Private notes about this order (never shown to the customer)" aria-label="Admin notes" />
        <div style={{ marginTop: ".6rem" }}><button className="ax-btn sm" disabled={nb || notes === (o.admin_notes || "")} onClick={async () => { setNb(true); await patch({ admin_notes: notes }, "Admin notes saved"); setNb(false); }}>{nb ? "Saving…" : "Save notes"}</button></div></div>
    </div></div>
    <StatusModal order={upd ? { id: o.id, order_number: o.order_number, status: o.status } : null} onClose={() => setUpd(false)} onDone={apply} />
    <Modal open={!!pay} onClose={() => setPay(null)} size="sm" title="Payment details" footer={<><button className="ax-btn ghost" onClick={() => setPay(null)}>Cancel</button><button className="ax-btn" disabled={mb} onClick={async () => { setMb(true); if (await patch(pay, "Payment details saved")) setPay(null); setMb(false); }}>Save</button></>}>
      {pay && <div className="ax-fields" style={{ gridTemplateColumns: "1fr" }}>
        <label className="ax-field">Payment status<select value={pay.payment_status || ""} onChange={(e) => setPay({ ...pay, payment_status: e.target.value })}><option value="">Not recorded</option>{PAY_STATUS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="ax-field">Payment method<select value={pay.payment_method || ""} onChange={(e) => setPay({ ...pay, payment_method: e.target.value })}><option value="">Not recorded</option>{PAY_METHOD.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="ax-field">Payment reference<input value={pay.payment_reference || ""} maxLength={120} onChange={(e) => setPay({ ...pay, payment_reference: e.target.value })} placeholder="UPI / transaction ID" /></label></div>}</Modal>
    <Modal open={!!ship} onClose={() => setShip(null)} size="sm" title="Delivery details" footer={<><button className="ax-btn ghost" onClick={() => setShip(null)}>Cancel</button><button className="ax-btn" disabled={mb} onClick={async () => { setMb(true); if (await patch(ship, "Delivery details saved")) setShip(null); setMb(false); }}>Save</button></>}>
      {ship && <div className="ax-fields" style={{ gridTemplateColumns: "1fr 1fr" }}>
        {[["ship_city", "City"], ["ship_district", "District"], ["ship_state", "State"], ["ship_pincode", "Pincode"]].map(([k, l]) => <label className="ax-field" key={k}>{l}<input value={ship[k] || ""} maxLength={k === "ship_pincode" ? 10 : 120} inputMode={k === "ship_pincode" ? "numeric" : undefined} onChange={(e) => setShip({ ...ship, [k]: e.target.value })} /></label>)}</div>}</Modal>
  </div>;
}
