import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import Crud from "./Crud";
import Products from "./Products";
import Dashboard from "./Dashboard";
import Orders, { OrderDetail } from "./Orders";
import Customers from "./Customers";
import Enquiries from "./Enquiries";
import Settings from "./Settings";
import { AdminProvider, Icon, fmtDate, useAdmin } from "./ui";
import "./admin.css";

const SEO = [{ k: "seo_title", label: "SEO title" }, { k: "seo_description", label: "Meta description", type: "textarea" }];
const TOKEN_KEY = "vp_admin_token";

// [path, label, icon, group]
const NAV = [
  ["", "Dashboard", "grid", "Overview"],
  ["orders", "Orders", "bag", "Sales"], ["customers", "Customers", "users", "Sales"], ["enquiries", "Enquiries", "message", "Sales"],
  ["products", "Products", "box", "Catalogue"], ["categories", "Categories", "tag", "Catalogue"], ["colours", "Colour ideas", "droplet", "Catalogue"], ["gallery", "Gallery", "image", "Catalogue"],
  ["blog", "Blog", "file", "Content & SEO"], ["locations", "Locations", "pin", "Content & SEO"], ["page-seo", "Page SEO", "search", "Content & SEO"], ["redirects", "Redirects", "redirect", "Content & SEO"],
  ["settings", "Settings & SEO", "settings", "System"],
];

function Login({ onLogin, notice }) {
  const [f, setF] = useState({ email: "", password: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  return <div className="ax"><div className="ax-login" style={{ width: "100%" }}>
    <div className="art"><div className="ax-logo" style={{ width: 56, height: 56, fontSize: "1.6rem" }}>V</div><h2>Vaanavil Paints</h2><p>Business management dashboard — orders, products, customers and content in one place.</p></div>
    <div className="box"><form onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr("");
      try { const r = await api.post("/api/admin/login", f); localStorage.setItem(TOKEN_KEY, r.token); onLogin(r.token); } catch (x) { setErr(x.message); } setBusy(false);
    }}>
      <h1>Admin login</h1><p className="ax-mute" style={{ margin: 0 }}>Sign in to manage your store</p>
      {notice && <div className="ax-note" role="status" style={{ margin: 0 }}>{notice}</div>}
      <label className="ax-field">Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="username" /></label>
      <label className="ax-field">
  Password
  <div className="ax-password-wrap">
    <input
      type={showPassword ? "text" : "password"}
      required
      value={f.password}
      onChange={(e) => setF({ ...f, password: e.target.value })}
      autoComplete="current-password"
    />

    <button
      type="button"
      className="ax-password-toggle"
      onClick={() => setShowPassword((prev) => !prev)}
      aria-label={showPassword ? "Hide password" : "Show password"}
    >
      {showPassword ? (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 002.8 2.8" />
          <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 9 7 9 7a15.8 15.8 0 01-3.1 3.8" />
          <path d="M6.2 6.2C3.8 7.8 2 12 2 12s4 7 10 7a10 10 0 004-.8" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  </div>
</label>
      {err && <div className="ax-note" role="alert" style={{ margin: 0 }}>{err}</div>}
      <button className="ax-btn" disabled={busy}>{busy ? "Signing in…" : "Login"}</button></form></div></div></div>;
}

function Notifications() {
  const { A } = useAdmin(); const nav = useNavigate(); const [n, setN] = useState(null); const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    let alive = true; const pull = () => { if (!document.hidden) A.get("/api/admin/notifications").then((r) => alive && setN(r)).catch(() => {}); };
    pull(); const t = setInterval(pull, 60000); return () => { alive = false; clearInterval(t); };
  }, [A]);
  useEffect(() => { const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }; document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }, []);
  return <div style={{ position: "relative" }} ref={ref}>
    <button className="ax-iconbtn" aria-label={`Notifications${n?.count ? `, ${n.count} new` : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="bell" />{n?.count > 0 && <span className="dot">{n.count > 99 ? "99+" : n.count}</span>}</button>
    {open && <div className="ax-pop" role="menu"><header>Notifications <span className="ax-mute">{n?.count || 0} new</span></header>
      {!n || n.items.length === 0 ? <div className="ax-empty" style={{ padding: "1.6rem" }}><b>You're all caught up</b><span>No pending orders or new enquiries.</span></div>
        : n.items.map((i) => <button key={i.kind + i.id + i.title} className="it" onClick={() => { setOpen(false); nav(i.kind === "order" ? `/admin/orders/${i.id}` : "/admin/enquiries"); }}><b>{i.title}</b><small>{i.sub} · {fmtDate(i.created_at)}</small></button>)}</div>}
  </div>;
}

function Shell({ onLogout }) {
  const { A } = useAdmin(); const loc = useLocation(); const [me, setMe] = useState(null); const [n, setN] = useState(null);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("vp_admin_collapsed") === "1"); const [open, setOpen] = useState(false); const [menu, setMenu] = useState(false); const mref = useRef(null);
  useEffect(() => { A.get("/api/admin/me").then(setMe).catch(() => {}); }, [A]);
  useEffect(() => { setOpen(false); setMenu(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => { const h = (e) => { if (mref.current && !mref.current.contains(e.target)) setMenu(false); }; document.addEventListener("mousedown", h); return () => document.removeEventListener("mousedown", h); }, []);
  useEffect(() => { const pull = () => !document.hidden && A.get("/api/admin/notifications").then(setN).catch(() => {}); pull(); const t = setInterval(pull, 60000); return () => clearInterval(t); }, [A, loc.pathname === "/admin/orders"]); // eslint-disable-line react-hooks/exhaustive-deps
  const seg = loc.pathname.replace(/^\/admin\/?/, "").split("/")[0];
  const title = loc.pathname.match(/^\/admin\/orders\/\d+/) ? "Order details" : (NAV.find((x) => x[0] === seg) || ["", "Admin"])[1];
  const toggle = () => { const v = !collapsed; setCollapsed(v); localStorage.setItem("vp_admin_collapsed", v ? "1" : "0"); };
  const badge = (p) => (p === "orders" ? n?.pending_orders : p === "enquiries" ? n?.new_enquiries : 0);
  let last = "";
  return <div className={"ax" + (collapsed ? " collapsed" : "") + (open ? " open" : "")}>
    {open && <div className="ax-scrim" onClick={() => setOpen(false)} />}
    <aside className="ax-side" aria-label="Admin sidebar">
      <div className="ax-brand"><div className="ax-logo">V</div><div><b>Vaanavil Paints</b><small>Admin Console</small></div></div>
      <nav className="ax-nav" aria-label="Admin">{NAV.map(([p, l, ic, g]) => { const head = g !== last ? <h6 key={"h" + g}>{g}</h6> : null; last = g;
        return [head, <NavLink key={p} end={p === ""} to={`/admin/${p}`} title={collapsed ? l : undefined} className={({ isActive }) => (isActive ? "active" : "")}><Icon n={ic} /><span>{l}</span>{badge(p) > 0 && <b className="cnt">{badge(p)}</b>}</NavLink>]; })}</nav>
      <div className="ax-side-foot"><a href="/" target="_blank" rel="noreferrer"><Icon n="external" /><span>View website</span></a>
        <button onClick={() => onLogout()}><Icon n="logout" /><span>Log out</span></button></div>
    </aside>
    <div className="ax-main">
      <header className="ax-top">
        <button className="ax-iconbtn" aria-label="Toggle sidebar" onClick={() => (window.innerWidth <= 900 ? setOpen(!open) : toggle())}><Icon n="menu" /></button>
        <h1>{title}</h1><Notifications />
        <div style={{ position: "relative" }} ref={mref}><button className="ax-prof" aria-expanded={menu} onClick={() => setMenu(!menu)}><span className="ax-av">{(me?.email || "A")[0].toUpperCase()}</span><span style={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{me?.email || "Admin"}</span><Icon n="down" size={14} /></button>
          {menu && <div className="ax-pop" style={{ width: 230 }} role="menu"><header>{me?.email || "Admin"}</header><Link to="/admin/settings">Profile & settings</Link><a href="/" target="_blank" rel="noreferrer">View website</a><button className="it" onClick={() => onLogout()}>Log out</button></div>}</div>
      </header>
      <main className="ax-content" id="admin-main">
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="enquiries" element={<Enquiries />} />
          <Route path="customers" element={<Customers />} />
          <Route path="settings" element={<Settings />} />
          <Route path="products" element={<Products />} />

          <Route path="categories" element={<Crud title="Category" endpoint="categories" view="cards" card={{ image: "image_url", title: "name", sub: (r) => `/${r.slug}`, icon: "tag" }}
            cols={[{ k: "name", label: "Name" }, { k: "slug", label: "Slug" }]}
            fields={[{ k: "name", label: "Name" }, { k: "slug", label: "Slug" }, { k: "image_url", label: "Category image", type: "image" }, { k: "display_order", label: "Order", type: "number" }]} />} />

          <Route path="colours" element={<Crud title="Colour idea" endpoint="colour-combinations" urlPrefix="/colour-combinations" serp={{ title: "seo_title", desc: "seo_description" }} blank={{ active: true, room_type: "living-room" }}
            view="cards" card={{ swatch: "hex_color", image: "image_url", title: "title", sub: (r) => [r.shade_name, r.shade_code && `Shade ${r.shade_code}`, r.room_type].filter(Boolean).join(" · "), badge: { k: "active", on: "Active", off: "Hidden" }, icon: "droplet" }}
            filters={[{ k: "room_type", label: "Room", options: "auto" }]}
            cols={[{ k: "title", label: "Title" }, { k: "room_type", label: "Room" }, { k: "shade_name", label: "Shade" }, { k: "shade_code", label: "Code" }, { k: "active", label: "Active" }]}
            fields={[
              { k: "title", label: "Title" }, { k: "slug", label: "Slug" },
              { k: "room_type", label: "Room type", type: "select", options: ["living-room", "bedroom", "kitchen", "kids-room", "dining-room", "exterior"] },
              { k: "main_wall", label: "Main wall colour" }, { k: "accent_wall", label: "Accent wall" },
              { k: "ceiling", label: "Ceiling" }, { k: "shade_name", label: "Shade name" }, { k: "shade_code", label: "Shade code" },
              { k: "hex_color", label: "Swatch hex (only if accurate)" }, { k: "description", label: "Description", type: "textarea" },
              { k: "image_url", label: "Preview image", type: "image" }, { k: "image_alt", label: "Image alt text" },
              { k: "related_product_slug", label: "Related product slug (verified only)" },
              { k: "active", label: "Visible", type: "bool" }, { k: "display_order", label: "Order", type: "number" }, ...SEO,
            ]} />} />

          <Route path="gallery" element={<Crud title="Project" endpoint="gallery" blank={{ active: true }} view="cards" card={{ image: "image_url", title: "title", sub: (r) => [r.category, r.location, r.project_date].filter(Boolean).join(" · "), badge: { k: "active", on: "Visible", off: "Hidden" } }}
            filters={[{ k: "category", label: "Category", options: "auto" }]}
            cols={[{ k: "title", label: "Title" }, { k: "category", label: "Category" }, { k: "location", label: "Location" }, { k: "active", label: "Visible" }]}
            fields={[
              { k: "title", label: "Title (real completed projects only)" }, { k: "category", label: "Project category (e.g. Interior, Exterior)" }, { k: "location", label: "Location" },
              { k: "description", label: "Description", type: "textarea" }, { k: "project_date", label: "Date" },
              { k: "image_url", label: "Image (or before image)", type: "image" },
              { k: "after_image_url", label: "After image (optional)", type: "image" },
              { k: "image_alt", label: "Alt text" }, { k: "active", label: "Visible", type: "bool" },
              { k: "display_order", label: "Order", type: "number" },
            ]} />} />

          <Route path="blog" element={<Crud title="Article" endpoint="blog" urlPrefix="/blog" thumb="featured_image" serp={{ title: "seo_title", desc: "seo_description" }} blank={{ lang: "en", published: false, author: "Vaanavil Paints", publish_date: new Date().toISOString() }}
            filters={[{ k: "published", label: "Status", options: [{ v: "true", l: "Published" }, { v: "false", l: "Draft" }] }, { k: "lang", label: "Language", options: [{ v: "en", l: "English" }, { v: "ta", l: "Tamil" }] }]}
            searchKeys={["excerpt", "author", "slug"]}
            cols={[{ k: "title", label: "Title" }, { k: "lang", label: "Lang" }, { k: "author", label: "Author" }, { k: "publish_date", label: "Date", fmt: (r) => fmtDate(r.publish_date, false) }, { k: "published", label: "Status", badge: ["Published", "Draft"] }]}
            fields={[
              { k: "title", label: "Title" }, { k: "slug", label: "Slug" },
              { k: "lang", label: "Language", type: "select", options: ["en", "ta"] },
              { k: "excerpt", label: "Excerpt", type: "textarea" },
              { k: "content", label: "Article content (blank line / new line = new paragraph)", type: "textarea", rows: 12 },
              { k: "author", label: "Author" }, { k: "publish_date", label: "Publish date", type: "datetime" },
              { k: "featured_image", label: "Featured image", type: "image" },
              { k: "image_alt", label: "Image alt" }, { k: "published", label: "Published (untick to keep as draft)", type: "bool" }, ...SEO,
            ]} />} />

          <Route path="locations" element={<Crud title="Location page" endpoint="locations" urlPrefix="/locations" serp={{ title: "seo_title", desc: "seo_description" }} blank={{ lang: "en", published: false }}
            cols={[{ k: "name", label: "Place" }, { k: "city", label: "City" }, { k: "district", label: "District" }, { k: "lang", label: "Lang" }, { k: "published", label: "Status", badge: ["Published", "Draft"] }]}
            searchKeys={["slug", "h1"]}
            fields={[
              { k: "name", label: "Place name" }, { k: "slug", label: "Slug" },
              { k: "city", label: "City / town" }, { k: "district", label: "District" },
              { k: "lang", label: "Language", type: "select", options: ["en", "ta"] },
              { k: "h1", label: "H1 heading" }, { k: "content", label: "Original location content", type: "textarea" },
              { k: "service_availability", label: "Service availability (confirmed only)", type: "textarea" },
              { k: "published", label: "Published only for genuine service areas", type: "bool" }, ...SEO,
            ]} />} />

          <Route path="page-seo" element={<Crud title="Page SEO override" endpoint="page-seo" serp={{ title: "title", desc: "description" }} blank={{ lang: "en" }}
            cols={[{ k: "path", label: "Path" }, { k: "lang", label: "Lang" }, { k: "title", label: "Title" }, { k: "noindex", label: "Noindex" }]}
            fields={[
              { k: "path", label: "Path without language (e.g. /about)" }, { k: "lang", label: "Language", type: "select", options: ["en", "ta"] },
              { k: "title", label: "SEO title" }, { k: "description", label: "Meta description", type: "textarea" },
              { k: "h1", label: "H1 override" }, { k: "canonical_url", label: "Canonical URL" },
              { k: "og_title", label: "Open Graph title" }, { k: "og_description", label: "Open Graph description" },
              { k: "og_image", label: "Open Graph image", type: "image" }, { k: "noindex", label: "Noindex this page", type: "bool" },
            ]} />} />

          <Route path="redirects" element={<Crud title="Redirect" endpoint="redirects"
            cols={[{ k: "from_path", label: "Source URL" }, { k: "to_path", label: "Destination URL" }]}
            fields={[{ k: "from_path", label: "Old path (e.g. /products/old-slug)" }, { k: "to_path", label: "New path (e.g. /products/new-slug)" }]} />} />

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  </div>;
}

export default function AdminApp() {
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY) || ""); const [notice, setNotice] = useState("");
  useEffect(() => {
    document.title = "Admin | Vaanavil Paints";
    let m = document.querySelector('meta[name="robots"]');
    if (!m) { m = document.createElement("meta"); m.name = "robots"; document.head.appendChild(m); }
    m.content = "noindex,nofollow";
  }, []);
  const logout = useCallback((msg) => { localStorage.removeItem(TOKEN_KEY); setNotice(typeof msg === "string" ? msg : ""); setToken(""); }, []);
  if (!token) return <Login onLogin={(t) => { setNotice(""); setToken(t); }} notice={notice} />;
  return <AdminProvider token={token} onLogout={logout}><Shell onLogout={logout} /></AdminProvider>;
}
