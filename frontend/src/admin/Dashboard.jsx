import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Empty, Icon, Skel, Stat, StatusBadge, fmtDate, fmtMoney, useAdmin } from "./ui";

const BAR = { Pending: "#d99a1c", Confirmed: "#2f6fc2", Processing: "#8b294c", Packed: "#d6ae55", Shipped: "#4a8fd8", Delivered: "#1f7a3d", Cancelled: "#b3261e" };

function SalesChart({ data, mode }) {
  const W = 640, H = 220, L = 46, B = 26, T = 10, R = 8;
  const vals = data.map((d) => d[mode]); const max = Math.max(...vals, mode === "orders" ? 4 : 1000);
  const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; })();
  const bw = (W - L - R) / data.length; const y = (v) => T + (H - T - B) * (1 - v / nice);
  const lbl = (v) => mode === "revenue" ? (v >= 1000 ? "₹" + v / 1000 + "k" : "₹" + v) : String(v);
  return <svg className="ax-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Daily ${mode} for the last 30 days`}>
    <defs><linearGradient id="axg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8b294c" /><stop offset="1" stopColor="#64152f" /></linearGradient></defs>
    {[0, .25, .5, .75, 1].map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(nice * t)} y2={y(nice * t)} stroke="#eadfe2" strokeDasharray={t ? "3 4" : ""} /><text x={L - 6} y={y(nice * t) + 4} textAnchor="end" fontSize="10" fill="#7b6a70">{lbl(Math.round(nice * t))}</text></g>)}
    {data.map((d, i) => { const h = Math.max(d[mode] ? 2 : 0, (H - T - B) * d[mode] / nice); return <rect key={d.date} className="bar" x={L + i * bw + 2} y={T + (H - T - B) - h} width={Math.max(2, bw - 4)} height={h} rx="3"><title>{`${d.date}: ${mode === "revenue" ? fmtMoney(d.revenue) : d.orders + " orders"}`}</title></rect>; })}
    {data.map((d, i) => i % 5 === 0 && <text key={d.date} x={L + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#7b6a70">{d.date.slice(8)}/{d.date.slice(5, 7)}</text>)}
  </svg>;
}

export default function Dashboard() {
  const { A } = useAdmin();
  const [d, setD] = useState(null); const [err, setErr] = useState(""); const [mode, setMode] = useState("revenue");
  const load = () => A.get("/api/admin/dashboard").then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (err) return <div className="ax-note" role="alert"><span>{err}</span><button className="ax-btn ghost sm" onClick={load}>Retry</button></div>;
  if (!d) return <div className="ax-page"><div className="ax-grid ax-stats">{Array.from({ length: 8 }, (_, i) => <Skel key={i} h={88} style={{ borderRadius: 18 }} />)}</div><Skel h={300} style={{ borderRadius: 18 }} /></div>;
  const total = d.status_counts.reduce((a, s) => a + s.count, 0) || 1;
  const sales = d.sales_series.reduce((a, x) => a + x.revenue, 0), cnt30 = d.sales_series.reduce((a, x) => a + x.orders, 0);
  return <div className="ax-page">
    <div className="ax-head"><div><h2>Dashboard</h2><p>Live figures from your store database</p></div><Link className="ax-btn gold" to="/admin/orders"><Icon n="bag" size={16} />Manage orders</Link></div>
    <div className="ax-grid ax-stats">
      <Stat label="Total orders" value={d.orders_total} icon="bag" tone="burg" />
      <Stat label="Total revenue" value={d.revenue} money icon="rupee" tone="gold" sub="Excludes cancelled orders" />
      <Stat label="Pending orders" value={d.orders_pending} icon="clock" tone="warn" />
      <Stat label="Completed orders" value={d.orders_completed} icon="check" tone="ok" />
      <Stat label="Customers" value={d.customers} icon="users" tone="info" />
      <Stat label="Products" value={d.products} icon="box" tone="burg" />
      <Stat label="Total enquiries" value={d.enquiries_all} icon="message" tone="gold" sub={`${d.painting_total} painting · ${d.enquiries_total} contact`} />
      <Stat label="New painting enquiries" value={d.painting_new} icon="droplet" tone="warn" />
    </div>
    <div className="ax-two">
      <div className="ax-card"><h3>Sales overview <span className="ax-chips"><button className={"ax-chip" + (mode === "revenue" ? " on" : "")} onClick={() => setMode("revenue")}>Revenue</button><button className={"ax-chip" + (mode === "orders" ? " on" : "")} onClick={() => setMode("orders")}>Orders</button></span></h3>
        <p className="ax-mute" style={{ marginTop: -6 }}>Last 30 days · {fmtMoney(sales)} from {cnt30} orders (IST days)</p>
        {cnt30 === 0 ? <Empty icon="trend" title="No orders in the last 30 days" text="Sales will chart here as orders arrive." /> : <SalesChart data={d.sales_series} mode={mode} />}</div>
      <div className="ax-card"><h3>Order status overview</h3><div className="ax-bars">{d.status_counts.map((s) => <div className="r" key={s.status}><span>{s.status}</span><div className="tr"><i style={{ width: (s.count / total * 100) + "%", background: BAR[s.status] }} /></div><b>{s.count}</b></div>)}</div></div>
    </div>
    <div className="ax-two">
      <div className="ax-card flush"><h3 style={{ padding: "1rem 1.2rem 0" }}>Recent orders <Link to="/admin/orders" className="ax-mute">View all</Link></h3>
        {d.recent_orders.length === 0 ? <Empty icon="bag" title="No orders yet" /> : <div className="ax-tw"><table className="ax-t stack"><thead><tr><th>Order</th><th>Customer</th><th className="num">Total</th><th>Status</th></tr></thead><tbody>
          {d.recent_orders.map((o) => <tr key={o.id}><td data-l="Order"><Link to={`/admin/orders/${o.id}`}><b>{o.order_number}</b></Link><div className="mute">{fmtDate(o.created_at)}</div></td><td data-l="Customer">{o.customer_name}<div className="mute">{o.phone}</div></td><td className="num" data-l="Total"><b>{fmtMoney(o.total)}</b></td><td data-l="Status"><StatusBadge s={o.status} /></td></tr>)}</tbody></table></div>}</div>
      <div className="ax-card"><h3>Best-selling products</h3>
        {d.best_sellers.length === 0 ? <Empty icon="box" title="No sales data yet" /> : <div className="ax-list">{d.best_sellers.map((b, i) => <div key={b.name}><span className="ax-badge gold" style={{ minWidth: 28, justifyContent: "center" }}>{i + 1}</span><div style={{ flex: 1, minWidth: 0 }}><b>{b.name}</b><div className="ax-mute">{b.quantity} sold</div></div><b>{fmtMoney(b.revenue)}</b></div>)}</div>}</div>
    </div>
    <div className="ax-two" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}>
      <div className="ax-card"><h3>Recent enquiries <Link to="/admin/enquiries" className="ax-mute">View all</Link></h3>
        {d.recent_enquiries.length === 0 ? <Empty icon="message" title="No enquiries yet" /> : <div className="ax-list">{d.recent_enquiries.map((e) => <div key={e.type + e.id}><div style={{ flex: 1, minWidth: 0 }}><b>{e.name}</b> <span className="ax-badge burg">{e.type}</span><div className="ax-mute" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.text || e.phone}</div></div><div style={{ textAlign: "right" }}><StatusBadge s={e.status} /><div className="ax-mute">{fmtDate(e.created_at, false)}</div></div></div>)}</div>}</div>
      <div className="ax-card"><h3>Recent admin activity</h3>
        {d.recent_activity.length === 0 ? <Empty icon="activity" title="No activity recorded yet" text="Changes made by admins will be logged here." /> : <ul className="ax-hist">{d.recent_activity.map((a) => <li key={a.id}>{a.summary}<div className="ax-mute">{a.admin_email || "admin"} · {fmtDate(a.created_at)}</div></li>)}</ul>}</div>
    </div>
  </div>;
}
