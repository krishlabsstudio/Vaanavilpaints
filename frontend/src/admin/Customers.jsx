import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Badge, Empty, Icon, Pager, Skel, StatusBadge, TableSkel, fmtDate, fmtMoney, parseDate, useAdmin, useCountUp, waLink } from "./ui";
import "./customers.css";

/* ---------- helpers (customer-page only) ---------- */
const DAY = 86400000;
const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const initials = (name) => {
  const p = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "?";
  return (p.length === 1 ? p[0][0] : p[0][0] + p[p.length - 1][0]).toUpperCase();
};
const tone = (c) => {
  const s = String(c.id ?? c.name ?? ""); let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return "t" + (h % 4);
};
const Avatar = ({ c, size = "" }) => <span className={`cx-av ${tone(c)} ${size}`} aria-hidden="true">{initials(c.name)}</span>;
const Verified = ({ c }) => (c.is_verified ? <Badge tone="ok">Verified</Badge> : <Badge>Not verified</Badge>);

function useMedia(query) {
  const [m, setM] = useState(() => !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query); if (!mq) return;
    const h = () => setM(mq.matches); h();
    mq.addEventListener?.("change", h);
    return () => mq.removeEventListener?.("change", h);
  }, [query]);
  return m;
}

const Refresh = ({ spin }) => (
  <svg className={spin ? "cx-spin" : ""} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
  </svg>
);

/* ---------- customer detail panel ---------- */
function Profile({ id, onClose }) {
  const { A } = useAdmin();
  const [d, setD] = useState(null); const [err, setErr] = useState(""); const [tick, setTick] = useState(0); const [leaving, setLeaving] = useState(false);
  const panel = useRef(null); const leavingRef = useRef(false); const closeRef = useRef(null);

  useEffect(() => {
    if (!id) return undefined;
    let live = true; setD(null); setErr("");
    A.get(`/api/admin/customers/${id}`).then((r) => live && setD(r)).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [id, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    if (leavingRef.current) return;
    if (reducedMotion()) { onClose(); return; }
    leavingRef.current = true; setLeaving(true);
    setTimeout(() => { leavingRef.current = false; setLeaving(false); onClose(); }, 200);
  };
  closeRef.current = close;

  useEffect(() => {
    if (!id) return undefined;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { closeRef.current(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const f = panel.current.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], cur = document.activeElement;
      if (e.shiftKey && (cur === first || cur === panel.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; prevFocus?.focus?.(); };
  }, [id]);

  if (!id) return null;
  const c = d?.customer;
  const addresses = d?.addresses || []; const orders = d?.orders || [];

  return (
    <div className={"cx-back" + (leaving ? " out" : "")} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <aside className="cx-drawer" role="dialog" aria-modal="true" aria-label={c ? `Customer profile: ${c.name}` : "Customer profile"} tabIndex={-1} ref={panel}>
        <header className="cx-dh">
          {c ? <Avatar c={c} size="lg" /> : <span className="cx-av lg ghost" aria-hidden="true" />}
          <div className="cx-dh-t">
            <h3>{c ? c.name : "Customer profile"}</h3>
            <div className="cx-dh-m">{c ? <><Verified c={c} /><span>Customer since {fmtDate(c.created_at, false)}</span></> : <span>{err ? "Could not load details" : "Loading details…"}</span>}</div>
          </div>
          <button type="button" className="cx-x" onClick={close} aria-label="Close"><Icon n="x" size={18} /></button>
        </header>

        <div className="cx-db">
          {err ? <div className="ax-note" role="alert"><span>{err}</span><button className="ax-btn ghost sm" onClick={() => setTick((t) => t + 1)}>Retry</button></div>
            : !d ? <><Skel h={86} style={{ borderRadius: 16 }} /><Skel h={42} style={{ borderRadius: 12 }} /><Skel h={170} style={{ borderRadius: 16 }} /><Skel h={220} style={{ borderRadius: 16 }} /></>
              : <>
                <section className="cx-tiles cx-rise" style={{ "--d": 0 }}>
                  <div className="cx-tile"><span>Total orders</span><b>{d.order_count}</b></div>
                  <div className="cx-tile gold"><span>Total purchase amount</span><b>{fmtMoney(d.total_spent)}</b><small>Excludes cancelled</small></div>
                  <div className="cx-tile"><span>Customer since</span><b className="sm">{fmtDate(c.created_at, false)}</b></div>
                </section>

                <div className="cx-actions cx-rise" style={{ "--d": 1 }}>
                  {c.phone && <a className="ax-btn ghost sm" href={`tel:${c.phone}`}><Icon n="phone" size={14} />Call</a>}
                  {waLink(c.phone) && <a className="ax-btn ghost sm" href={waLink(c.phone)} target="_blank" rel="noreferrer"><Icon n="wa" size={14} />WhatsApp</a>}
                  {c.email && <a className="ax-btn ghost sm" href={`mailto:${c.email}`}><Icon n="mail" size={14} />Email</a>}
                </div>

                <section className="cx-sec cx-rise" style={{ "--d": 2 }}>
                  <h4><Icon n="user" size={17} />Contact details</h4>
                  <dl className="cx-kv">
                    <div><dt>Name</dt><dd>{c.name}</dd></div>
                    <div><dt>Phone</dt><dd>{c.phone || "—"}</dd></div>
                    <div><dt>Email</dt><dd>{c.email || "—"}</dd></div>
                    <div><dt>Email verified</dt><dd>{c.is_verified ? <Badge tone="ok">Verified</Badge> : <Badge>Not verified</Badge>}</dd></div>
                  </dl>
                </section>

                {addresses.length > 0 && <section className="cx-sec cx-rise" style={{ "--d": 3 }}>
                  <h4><Icon n="pin" size={17} />Saved addresses</h4>
                  <div className="cx-list">
                    {addresses.map((a) => <div key={a.id} className="cx-addr"><Icon n="pin" size={16} />
                      <div><b>{a.name}</b>{a.is_default && <Badge tone="gold">Default</Badge>}<div className="ax-mute">{[a.address, a.city, a.pincode].filter(Boolean).join(", ")}</div></div></div>)}
                  </div>
                </section>}

                <section className="cx-sec cx-rise" style={{ "--d": 4 }}>
                  <h4><Icon n="bag" size={17} />Order history</h4>
                  {orders.length === 0 ? <Empty icon="bag" title="No orders yet" /> : <div className="cx-list">
                    {orders.map((o) => <Link key={o.id} className="cx-order" to={`/admin/orders/${o.id}`} onClick={onClose}>
                      <div><b>{o.order_number}</b><div className="ax-mute">{fmtDate(o.created_at)} · {o.item_count} {Number(o.item_count) === 1 ? "item" : "items"}</div></div>
                      <div className="r"><b>{fmtMoney(o.total)}</b><StatusBadge s={o.status} /></div>
                    </Link>)}
                  </div>}
                </section>
              </>}
        </div>
      </aside>
    </div>
  );
}

/* ---------- overview ---------- */
function Stat({ label, value, icon, sub, tint, i }) {
  const v = useCountUp(value);
  return <div className={"cx-stat " + tint} style={{ "--i": i }}>
    <span className="ic"><Icon n={icon} size={22} /></span>
    <div><span className="lb">{label}</span><strong>{Math.round(v).toLocaleString("en-IN")}</strong>{sub && <span className="sb">{sub}</span>}</div>
  </div>;
}

function Hero({ s, onOpen }) {
  const v = useCountUp(s.spent);
  const pct = s.total ? Math.round((s.buyers / s.total) * 100) : 0;
  return <section className="cx-hero cx-rise" style={{ "--d": 1 }} aria-label="Customer purchase overview">
    <span className="cx-hero-label"><Icon n="rupee" size={16} />Customer purchase overview</span>
    <div>
      <div className="cx-hero-amt">{fmtMoney(v === s.spent ? s.spent : Math.round(v))}</div>
      <div className="cx-hero-sub">Total purchase amount across all customers</div>
    </div>
    <div>
      <div className="cx-meter" role="img" aria-label={`${pct}% of customers have placed an order`}><i style={{ "--w": pct + "%" }} /></div>
      <div className="cx-hero-sub">{s.buyers} of {s.total} {s.total === 1 ? "customer has" : "customers have"} placed an order</div>
    </div>
    {s.buyers > 0 && <div className="cx-figs">
      <div className="cx-fig"><span>Repeat customers</span><b>{s.repeat.toLocaleString("en-IN")}</b></div>
      <div className="cx-fig"><span>Avg. per ordering customer</span><b>{fmtMoney(Math.round(s.spent / s.buyers))}</b></div>
      {s.top && <div className="cx-fig"><span>Top customer</span><b>{fmtMoney(s.top.total_spent)}</b>
        <button type="button" className="cx-toplink" onClick={() => onOpen(s.top.id)} title={s.top.name}>{s.top.name}</button></div>}
    </div>}
  </section>;
}

/* ---------- list pieces ---------- */
function Quick({ c }) {
  const stop = (e) => e.stopPropagation(); const wa = waLink(c.phone);
  return <>
    {c.phone && <a className="cx-qa" href={`tel:${c.phone}`} onClick={stop} aria-label={`Call ${c.name}`} title="Call"><Icon n="phone" size={15} /></a>}
    {wa && <a className="cx-qa" href={wa} target="_blank" rel="noreferrer" onClick={stop} aria-label={`WhatsApp ${c.name}`} title="WhatsApp"><Icon n="wa" size={15} /></a>}
  </>;
}

const Seg = ({ value, onChange, items, label, className = "" }) => (
  <div className={"cx-seg " + className} role="group" aria-label={label}>
    {items.map(([k, text, count]) => <button key={k} type="button" aria-pressed={value === k} aria-label={typeof text === "string" ? text : undefined} title={typeof text === "string" ? text : undefined} onClick={() => onChange(k)}>
      {text}{count !== undefined && <em>{count}</em>}</button>)}
  </div>
);
const Select = ({ label, value, onChange, options }) => (
  <label className="cx-sel"><span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
);

/* ---------- page ---------- */
export default function Customers() {
  const { A } = useAdmin(); const [sp, setSp] = useSearchParams();
  const [rows, setRows] = useState(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [page, setPage] = useState(1);
  const [q, setQ] = useState(""); const [ver, setVer] = useState("all"); const [ord, setOrd] = useState("all"); const [joined, setJoined] = useState("all");
  const [sort, setSort] = useState("default"); const [view, setView] = useState("table");
  const isMobile = useMedia("(max-width: 760px)"); const mode = isMobile ? "cards" : view; const size = mode === "cards" ? 12 : 10;

  const load = () => { setBusy(true); return A.get("/api/admin/customers").then((r) => { setRows(r); setErr(""); }).catch((e) => setErr(e.message)).finally(() => setBusy(false)); };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setPage(1), [q, ver, ord, joined, sort, mode]);

  const stats = useMemo(() => {
    const list = rows || []; const now = Date.now();
    const s = { total: list.length, fresh: 0, orders: 0, spent: 0, buyers: 0, repeat: 0, top: null, max: 0, verified: 0 };
    for (const r of list) {
      const n = Number(r.order_count) || 0, amt = Number(r.total_spent) || 0, d = parseDate(r.created_at);
      s.orders += n; s.spent += amt; if (n > 0) s.buyers++; if (n > 1) s.repeat++; if (r.is_verified) s.verified++;
      if (d && now - d.getTime() <= 30 * DAY) s.fresh++;
      if (amt > 0 && amt > s.max) { s.max = amt; s.top = r; }
    }
    return s;
  }, [rows]);

  const f = useMemo(() => {
    const term = q.trim().toLowerCase(); const now = Date.now(); const days = joined === "all" ? 0 : Number(joined);
    const out = (rows || []).filter((r) => {
      if (term && ![r.name, r.email, r.phone].join(" ").toLowerCase().includes(term)) return false;
      if (ver === "yes" && !r.is_verified) return false;
      if (ver === "no" && r.is_verified) return false;
      const n = Number(r.order_count) || 0;
      if (ord === "has" && n < 1) return false;
      if (ord === "none" && n > 0) return false;
      if (ord === "repeat" && n < 2) return false;
      if (days) { const d = parseDate(r.created_at); if (!d || now - d.getTime() > days * DAY) return false; }
      return true;
    });
    const t = (r) => parseDate(r.created_at)?.getTime() ?? 0;
    const cmp = {
      newest: (a, b) => t(b) - t(a), oldest: (a, b) => t(a) - t(b),
      name: (a, b) => String(a.name || "").localeCompare(String(b.name || "")),
      orders: (a, b) => (Number(b.order_count) || 0) - (Number(a.order_count) || 0),
      spent: (a, b) => (Number(b.total_spent) || 0) - (Number(a.total_spent) || 0),
    }[sort];
    if (cmp) out.sort(cmp);
    return out;
  }, [rows, q, ver, ord, joined, sort]);

  const active = (q.trim() ? 1 : 0) + (ver !== "all") + (ord !== "all") + (joined !== "all");
  const clearAll = () => { setQ(""); setVer("all"); setOrd("all"); setJoined("all"); };
  const openId = sp.get("open"); const openProfile = (id) => setSp({ open: id });
  const pageRows = f.slice((page - 1) * size, page * size);
  const loading = rows === null && !err;
  const barW = (c) => (stats.max ? Math.max(4, ((Number(c.total_spent) || 0) / stats.max) * 100) : 0);

  return <div className="ax-page cx">
    <div className="cx-head cx-rise" style={{ "--d": 0 }}>
      <div><h2>Customers</h2><p>{rows ? `${rows.length} registered customers` : "Loading…"}</p></div>
      <button type="button" className="ax-btn ghost sm" onClick={load} disabled={busy} aria-label="Refresh customers"><Refresh spin={busy} />Refresh</button>
    </div>

    {err && <div className="ax-note" role="alert"><span>{err}</span><button className="ax-btn ghost sm" onClick={load}>Retry</button></div>}

    {loading ? <div className="cx-overview" aria-hidden="true">
      <Skel h={210} className="cx-skel-card" style={{ borderRadius: 20 }} />{[0, 1, 2].map((i) => <Skel key={i} h={98} style={{ borderRadius: 20 }} />)}
    </div> : rows && <div className="cx-overview">
      <Hero s={stats} onOpen={openProfile} />
      <Stat i={0} tint="burg" icon="users" label="Total customers" value={stats.total} />
      <Stat i={1} tint="" icon="user" label="New customers" value={stats.fresh} sub="Registered in the last 30 days" />
      <Stat i={2} tint="ok" icon="bag" label="Total orders" value={stats.orders} />
    </div>}

    {(rows || !err) && <section className="cx-tools cx-rise" style={{ "--d": 2 }} aria-label="Search and filters">
      <div className="cx-row">
        <div className="cx-search">
          <Icon n="search" size={17} />
          <input className="cx-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Escape" && q && setQ("")} placeholder="Search by name, email or phone…" aria-label="Search by name, email or phone" />
          {q && <button type="button" className="cx-clear" onClick={() => setQ("")} aria-label="Clear search"><Icon n="x" size={15} /></button>}
        </div>
        <Seg className="cx-view icons" label="View" value={view} onChange={setView} items={[["table", <Icon key="t" n="menu" size={16} />], ["cards", <Icon key="c" n="grid" size={16} />]]} />
      </div>
      <div className="cx-row">
        <Seg label="Email verification" value={ver} onChange={setVer} items={[["all", "All", stats.total], ["yes", "Verified", stats.verified], ["no", "Not verified", stats.total - stats.verified]]} />
        <Select label="Orders" value={ord} onChange={setOrd} options={[["all", "All customers"], ["has", "Has ordered"], ["none", "No orders yet"], ["repeat", "Repeat (2+ orders)"]]} />
        <Select label="Joined" value={joined} onChange={setJoined} options={[["all", "Any time"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]]} />
        <Select label="Sort" value={sort} onChange={setSort} options={[["default", "Default order"], ["newest", "Newest first"], ["oldest", "Oldest first"], ["name", "Name A–Z"], ["orders", "Most orders"], ["spent", "Highest purchases"]]} />
        {rows && <div className="cx-count" aria-live="polite">Showing {f.length} of {rows.length}
          {active > 0 && <button type="button" className="ax-btn ghost sm" onClick={clearAll}><Icon n="x" size={13} />Clear filters</button>}</div>}
      </div>
    </section>}

    {loading ? <div className="cx-panel"><TableSkel /></div>
      : !rows ? null
        : f.length === 0 ? <div className="cx-panel"><Empty icon="users" title={rows.length ? "No customers match your search" : "No customers yet"}
          text={rows.length ? "Try a different search or clear the filters." : "Customers appear here after they register on the website."}
          action={active > 0 ? <button className="ax-btn ghost sm" onClick={clearAll}>Clear filters</button> : null} /></div>
          : mode === "cards" ? <>
            <div className="cx-cards">
              {pageRows.map((c, i) => <article key={c.id} className="cx-card" style={{ "--i": Math.min(i, 12) }} onClick={() => openProfile(c.id)}>
                <div className="cx-card-top"><Avatar c={c} /><div><b title={c.name}>{c.name}</b><Verified c={c} /></div></div>
                <div className="cx-lines">
                  {c.phone && <div><Icon n="phone" size={14} /><span>{c.phone}</span></div>}
                  {c.email && <div><Icon n="mail" size={14} /><span title={c.email}>{c.email}</span></div>}
                </div>
                <div className="cx-metrics">
                  <div><span>Orders</span><b>{c.order_count}</b></div>
                  <div><span>Purchases</span><b>{fmtMoney(c.total_spent)}</b></div>
                  <div><span>Joined</span><b>{fmtDate(c.created_at, false)}</b></div>
                </div>
                <div className="cx-card-foot">
                  <button type="button" className="ax-btn ghost sm" onClick={(e) => { e.stopPropagation(); openProfile(c.id); }}><Icon n="eye" size={14} />Profile</button>
                  <Quick c={c} />
                </div>
              </article>)}
            </div>
            {f.length > size && <div className="cx-panel cx-pager"><Pager page={page} size={size} total={f.length} onPage={setPage} /></div>}
          </>
            : <div className="cx-panel"><div className="cx-tw"><table className="cx-t"><thead><tr>
              <th>Customer</th><th>Contact</th><th className="num">Orders</th><th className="num">Total purchases</th><th>Joined</th><th><span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Actions</span></th>
            </tr></thead><tbody>
                {pageRows.map((c, i) => <tr key={c.id} style={{ "--i": Math.min(i, 12) }} onClick={() => openProfile(c.id)}>
                  <td><div className="cx-who"><Avatar c={c} size="sm" /><div style={{ minWidth: 0 }}><b title={c.name}>{c.name}</b><Verified c={c} /></div></div></td>
                  <td>{c.phone}<span className="cx-sub cx-mail" title={c.email}>{c.email}</span></td>
                  <td className="num">{c.order_count}</td>
                  <td className="num"><b>{fmtMoney(c.total_spent)}</b>{barW(c) > 0 && <div className="cx-bar" aria-hidden="true"><i style={{ width: barW(c) + "%" }} /></div>}</td>
                  <td>{fmtDate(c.created_at, false)}</td>
                  <td><div className="cx-acts"><Quick c={c} />
                    <button type="button" className="ax-btn ghost sm" onClick={(e) => { e.stopPropagation(); openProfile(c.id); }}><Icon n="eye" size={14} />Profile</button></div></td>
                </tr>)}
              </tbody></table></div>
              <Pager page={page} size={size} total={f.length} onPage={setPage} /></div>}

    <Profile id={openId} onClose={() => setSp({})} />
  </div>;
}
