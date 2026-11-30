import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, apiBase, upload } from "../api";

/* ---------- icons ---------- */
const P = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  bag: "M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z M3 6h18 M16 10a4 4 0 0 1-8 0",
  message: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  box: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z M3.27 6.96L12 12.01l8.73-5.05 M12 22.08V12",
  tag: "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01",
  droplet: "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z",
  image: "M3 3h18v18H3z M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M21 15l-5-5L5 21",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8",
  pin: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.35-4.35",
  redirect: "M15 14l5-5-5-5 M4 20v-7a4 4 0 0 1 4-4h12",
  settings: "M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6",
  menu: "M3 12h18 M3 6h18 M3 18h18",
  x: "M18 6L6 18 M6 6l12 12",
  bell: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 0 1-3.46 0",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9",
  external: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6 M15 3h6v6 M10 14L21 3",
  plus: "M12 5v14 M5 12h14",
  edit: "M12 20h9 M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z",
  trash: "M3 6h18 M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6 M10 11v6 M14 11v6 M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2",
  phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M22 6l-10 7L2 6",
  wa: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  printer: "M6 9V2h12v7 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v8H6z",
  download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  left: "M15 18l-6-6 6-6", right: "M9 18l6-6-6-6", down: "M6 9l6 6 6-6",
  check: "M20 6L9 17l-5-5",
  inbox: "M22 12h-6l-2 3h-4l-2-3H2 M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
  rupee: "M6 3h12 M6 8h12 M6 13h4a4 4 0 0 0 0-8 M10 13l7 8",
  trend: "M23 6l-9.5 9.5-5-5L1 18 M17 6h6v6",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2",
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  key: "M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4",
};
export function Icon({ n, size = 18, ...r }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...r}>{(P[n] || "").split(" M").map((d, i) => <path key={i} d={(i ? "M" : "") + d} />)}</svg>;
}

/* ---------- formatting helpers (stored times are UTC without a zone suffix) ---------- */
export function parseDate(s) {
  if (!s) return null;
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z");
  return isNaN(d) ? null : d;
}
export const fmtDate = (s, time = true) => {
  const d = parseDate(s); if (!d) return "—";
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) });
};
export const fmtMoney = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const waLink = (phone) => { const d = String(phone || "").replace(/\D/g, ""); return d ? "https://wa.me/" + (d.length === 10 ? "91" + d : d) : ""; };

const TONES = { Pending: "warn", Confirmed: "info", Processing: "burg", Packed: "gold", Shipped: "info", Delivered: "ok", Cancelled: "err",
  Paid: "ok", Unpaid: "warn", "Partially Paid": "gold", Refunded: "info", New: "warn", Contacted: "info", Quoted: "gold", Resolved: "ok", Completed: "ok", Closed: "" };
export const Badge = ({ tone, children }) => <span className={"ax-badge " + (tone || "")}>{children}</span>;
export const StatusBadge = ({ s }) => s ? <Badge tone={TONES[s]}>{s}</Badge> : null;

/* ---------- small building blocks ---------- */
export const Skel = ({ h = 16, w = "100%", style }) => <div className="ax-skel" style={{ height: h, width: w, ...style }} />;
export const TableSkel = ({ rows = 6 }) => <div style={{ padding: "1rem", display: "grid", gap: ".7rem" }}>{Array.from({ length: rows }, (_, i) => <Skel key={i} h={38} />)}</div>;
export function Empty({ icon = "inbox", title, text, action }) {
  return <div className="ax-empty">
    <svg width="84" height="84" viewBox="0 0 84 84" fill="none" aria-hidden="true"><circle cx="42" cy="42" r="38" fill="#fbf3dc" /><circle cx="42" cy="42" r="28" fill="#fff" stroke="#eadfe2" /><g transform="translate(27 27)"><Icon n={icon} size={30} /></g></svg>
    <b>{title}</b>{text && <span>{text}</span>}{action}
  </div>;
}
export function SearchBox({ value, onChange, placeholder = "Search…" }) {
  return <div className="ax-search"><Icon n="search" size={16} /><input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>;
}
export function Pager({ page, size, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / size)); if (total <= size) return null;
  const a = (page - 1) * size + 1, b = Math.min(total, page * size);
  return <div className="ax-pager"><span>Showing {a}–{b} of {total}</span>
    <div className="ax-row"><button className="ax-btn ghost sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><Icon n="left" size={15} />Prev</button><span>Page {page} / {pages}</span>
      <button className="ax-btn ghost sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next<Icon n="right" size={15} /></button></div></div>;
}
export function useCountUp(target, ms = 800) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const to = Number(target) || 0;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || to === 0) { setV(to); return; }
    let raf, t0; const step = (t) => { t0 ??= t; const p = Math.min(1, (t - t0) / ms); setV(to * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
export function Stat({ label, value, money, icon, tone = "gold", sub }) {
  const v = useCountUp(value);
  return <div className={"ax-card ax-stat " + tone}><div className="ic"><Icon n={icon} size={22} /></div>
    <div><span>{label}</span><strong>{money ? fmtMoney(Math.round(v)) : Math.round(v).toLocaleString("en-IN")}</strong>{sub && <span>{sub}</span>}</div></div>;
}
export function Modal({ open, onClose, title, size = "", children, footer }) {
  const ref = useRef(null);
  const onCloseRef = useRef(onClose);

  // Keep the latest onClose callback without restarting the modal effect
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const k = (e) => {
      if (e.key === "Escape") {
        onCloseRef.current?.();
      }
    };

    document.addEventListener("keydown", k);

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus the modal only when it opens
    ref.current?.focus();

    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="ax-back"
      onMouseDown={(e) =>
        e.target === e.currentTarget && onCloseRef.current?.()
      }
    >
      <div
        className={"ax-modal " + size}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <header>
          <h3>{title}</h3>
          <button
            className="ax-btn ghost ic"
            onClick={() => onCloseRef.current?.()}
            aria-label="Close"
          >
            <Icon n="x" size={16} />
          </button>
        </header>

        <div className="mb">{children}</div>

        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

/* ---------- admin context: token-bound API (auto sign-out on 401), toasts, confirm dialog ---------- */
const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);
export function AdminProvider({ token, onLogout, children }) {
  const [toasts, setToasts] = useState([]);
  const [cf, setCf] = useState(null);
  const toast = useCallback((msg, kind = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-3), { id, msg, kind }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  const confirm = useCallback((o) => new Promise((resolve) => setCf({ ...o, resolve })), []);
  const A = useMemo(() => {
    const w = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { if (e.status === 401) onLogout("Your session has expired. Please log in again."); throw e; } };
    return {
      get: w((p) => api.get(p, token)), post: w((p, b) => api.post(p, b, token)), put: w((p, b) => api.put(p, b, token)),
      patch: w((p, b) => api.patch(p, b, token)), del: w((p) => api.del(p, token)), upload: w((f, kind) => upload(f, token, kind)),
      blob: w(async (p) => {
        const r = await fetch(apiBase + p, { headers: { Authorization: `Bearer ${token}` } });
        if (!r.ok) { let m = "Download failed"; try { m = (await r.json()).detail || m; } catch { /* empty */ } const e = new Error(m); e.status = r.status; throw e; }
        return r.blob();
      }),
    };
  }, [token, onLogout]);
  const value = useMemo(() => ({ A, toast, confirm, token, logout: onLogout }), [A, toast, confirm, token, onLogout]);
  const close = (v) => { cf.resolve(v); setCf(null); };
  return <Ctx.Provider value={value}>{children}
    <Modal open={!!cf} onClose={() => close(false)} title={cf?.title || "Please confirm"} size="sm"
      footer={<><button className="ax-btn ghost" onClick={() => close(false)}>Cancel</button><button className={"ax-btn " + (cf?.danger ? "danger" : "")} onClick={() => close(true)}>{cf?.confirmText || "Confirm"}</button></>}>
      <p style={{ margin: 0 }}>{cf?.message}</p></Modal>
    <div className="ax-toasts" aria-live="polite">{toasts.map((t) => <div key={t.id} className={"ax-toast " + (t.kind === "ok" ? "" : t.kind)} role="status"><Icon n={t.kind === "err" ? "x" : "check"} size={18} /><span>{t.msg}</span></div>)}</div>
  </Ctx.Provider>;
}
