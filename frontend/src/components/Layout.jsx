import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useSettings, useCart, useAuth, useWishlist } from "../store";
import { useLang, useT, L, WhatsAppButton, WhatsAppIcon, Img } from "./shared";
import { openWhatsApp, GENERAL_MESSAGE } from "../whatsapp";
import { TA_PATHS } from "../i18n";

function AppPopup() {
  const s = useSettings();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (
  !(s.popup_enabled === true || s.popup_enabled === "true") ||
  sessionStorage.getItem("vp_popup_closed")
) return;
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const id = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(id);
  }, [s.popup_enabled]);

  if (!show) return null;

  const close = () => {
    sessionStorage.setItem("vp_popup_closed", "1");
    setShow(false);
  };

  return (
    <div className="popup" role="dialog" aria-label={s.popup_title}>
      <button className="x" onClick={close} aria-label="Close">×</button>
      <img src={s.popup_icon || "/images/vaanavil-paints-brand-circle.webp"} alt="" width="56" height="56" />
      <div>
        <strong>{s.popup_title}</strong>
        <div className="muted">{s.popup_description}</div>
      </div>
      <div className="acts">
        {s.popup_android_url && (
          <a className="btn sm" href={s.popup_android_url} target="_blank" rel="noopener noreferrer">Download for Android</a>
        )}
        <button className="btn sm ghost" disabled>iOS – Coming Soon</button>
      </div>
    </div>
  );
}

export default function Layout({ lang }) {
  const t = useT();
  const s = useSettings();
  const cart = useCart();
  const auth = useAuth();
  const wishlist = useWishlist();

  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const bare = pathname.replace(/^\/(en|ta)/, "");
  const other = lang === "en" ? "ta" : "en";

  const switchTo =
    TA_PATHS.has(bare) || other === "en" || bare.startsWith("/blog")
      ? `/${other}${bare}`
      : `/${other}`;

  const desktopLinks = [
    ["", "home"],
    ["/products", "products"],
    ["/colour-combinations", "colours"],
    ["/services", "services"],
    ["/contact", "contact"],
  ];

  const mobileLinks = [
    ["", "home"],
    ["/products", "products"],
    ["/colour-combinations", "colours"],
    ["/services", "services"],
    ["/gallery", "gallery"],
    ["/paint-calculator", "calculator"],
    ["/about", "about"],
    ["/contact", "contact"],
  ];

  const handleWhatsApp = () => openWhatsApp(s.whatsapp_number, GENERAL_MESSAGE);

  const mapUrl = s.maps_url ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Poolangulam, Tamil Nadu 627851, India")}`;

  return (
    <div className="vp-site">
      <a className="skip" href="#main">Skip to content</a>

      <header className="site">
        <div className="container bar">
          <Link to={L(lang, "")} className="brand vp-brand" aria-label="Vaanavil Paints home">
            <Img src="/images/vaanavil-paints-logo.webp" alt="Vaanavil Paints" w={74} h={44} eager />
            <span className="vp-brand-name">
              <span>Vaanavil</span>
              <strong>Paints</strong>
            </span>
          </Link>

          <nav className="main" aria-label="Main" style={{ gap: "clamp(.45rem, 1vw, .85rem)" }}>
            {desktopLinks.map(([path, key]) => (
              <NavLink
                key={key}
                end={path === ""}
                to={L(lang, path)}
                className={({ isActive }) => isActive ? "active" : ""}
              >
                {t(key)}
              </NavLink>
            ))}
          </nav>

          <div className="hdr-actions">
            <Link className="lang" to={switchTo} hrefLang={other} lang={other}>{t("language")}</Link>

            <button className="btn sm wa hide-m vp-header-wa" onClick={handleWhatsApp}>
              <WhatsAppIcon size={18} />
              {t("whatsapp")}
            </button>

            <Link
              to={L(lang, "/wishlist")}
              className="header-wishlist"
              aria-label={`My Wishlist (${wishlist.count})`}
              title="My Wishlist"
              style={{ position: "relative", display: "inline-flex", alignItems: "center" }}
            >
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
              </svg>
              {wishlist.count > 0 && (
                <b style={{
                  position: "absolute", top: "-7px", right: "-9px",
                  minWidth: "18px", height: "18px", padding: "0 4px",
                  borderRadius: "20px", background: "#8b1e3f", color: "#fff",
                  fontSize: "11px", display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  {wishlist.count}
                </b>
              )}
            </Link>

            <Link className="cart-link" to={L(lang, "/cart")} aria-label={`${t("cart")} (${cart.count})`}>
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                <path d="M3 6h18" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {cart.count > 0 && <b>{cart.count}</b>}
            </Link>

            <Link
              className="profile-link"
              to={L(lang, auth.token ? "/account" : "/login")}
              aria-label={auth.token ? "My Profile" : "Login"}
              title={auth.token ? "My Profile" : "Login"}
              style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: "36px", height: "36px", color: "inherit", textDecoration: "none"
              }}
            >
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
              </svg>
            </Link>

            <button className="burger" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}>
              {open ? "✕" : "☰"}
            </button>
          </div>
        </div>

        <div className={"mobile-nav" + (open ? " open" : "")}>
          {mobileLinks.map(([path, key]) => (
            <Link key={key} to={L(lang, path)}>{t(key)}</Link>
          ))}
          <Link to={L(lang, "/wishlist")}>My Wishlist {wishlist.count > 0 && `(${wishlist.count})`}</Link>
          <Link to={L(lang, auth.token ? "/account" : "/login")}>
            {auth.token ? t("account") : t("login")}
          </Link>
          <div style={{ paddingTop: ".7rem" }}>
            <button className="btn wa sm vp-mobile-wa" onClick={handleWhatsApp}>
              <WhatsAppIcon size={18} />
              {t("whatsapp")}
            </button>
          </div>
        </div>
      </header>

      <main id="main" key={pathname}>
        <Outlet />
      </main>

      {/* FOOTER */}
      <footer className="site" style={{ padding: "1.5rem 0 1rem" }}>
        <div className="container fgrid" style={{
          gridTemplateColumns: "1.15fr 0.8fr 1fr 1.1fr",
          gap: "1.5rem", alignItems: "start"
        }}>
          {/* BRAND */}
          <div>
            <Img src="/images/vaanavil-paints-logo.webp" alt="Vaanavil Paints" w={94} h={56} />
            <p className="muted" style={{ color: "#bbb", margin: ".5rem 0" }}>{s.about_text}</p>

            <div className="social-links" style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: ".75rem" }}>
              {s.instagram && (
                <a href={s.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram" style={socialIconStyle}>
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                  </svg>
                </a>
              )}
              {s.youtube && (
                <a href={s.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube" style={socialIconStyle}>
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                  </svg>
                </a>
              )}
              {s.telegram && (
                <a href={s.telegram} target="_blank" rel="noopener noreferrer" aria-label="Telegram" title="Telegram" style={socialIconStyle}>
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M21.9 4.2 18.7 19c-.2 1-.8 1.2-1.6.7l-4.4-3.3-2.1 2c-.2.2-.4.4-.8.4l.3-4.5 8.2-7.4c.4-.3-.1-.5-.5-.2L7.7 13.2l-4.3-1.4c-.9-.3-.9-.9.2-1.3L20.4 4c.8-.3 1.6.2 1.5.2Z" />
                  </svg>
                </a>
              )}
            </div>
          </div>

          {/* QUICK LINKS */}
          <div>
            <h3 style={footerHeadingStyle}>Quick Links</h3>
            <div style={footerLinksStyle}>
              <Link to={L(lang, "/products")}>{t("products")}</Link>
              <Link to={L(lang, "/gallery")}>{t("gallery")}</Link>
              <Link to={L(lang, "/blog")}>{t("blog")}</Link>
              <Link to={L(lang, "/about")}>{t("about")}</Link>
              <Link to={L(lang, "/contact")}>{t("contact")}</Link>
            </div>
          </div>

          {/* SERVICES */}
          <div>
            <h3 style={footerHeadingStyle}>Our Services</h3>
            <div style={footerLinksStyle}>
              <Link to={L(lang, "/services")}>Interior Painting</Link>
              <Link to={L(lang, "/services")}>Exterior Painting</Link>
              <Link to={L(lang, "/services")}>Colour Consultation</Link>
              <Link to={L(lang, "/colour-combinations")}>Colour Combination Ideas</Link>
              <Link to={L(lang, "/paint-calculator")}>Paint Calculator</Link>
            </div>
          </div>

          {/* CONTACT */}
          <div className="vp-footer-contact">
            <h3 style={footerHeadingStyle}>{t("contact")}</h3>
            <div className="vp-footer-contact-list">

              {/* ADDRESS */}
              <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="vp-footer-contact-item" aria-label="Open location in Google Maps">
                <span className="vp-footer-contact-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                    <circle cx="12" cy="10" r="2.5" />
                  </svg>
                </span>
                <span>Poolangulam, Tamil Nadu 627851, India</span>
              </a>

              {/* PHONE */}
              <a href={`tel:+91${s.phone_primary}`} className="vp-footer-contact-item">
                <span className="vp-footer-contact-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z" />
                  </svg>
                </span>
                <span>{s.phone_primary}</span>
              </a>

              {/* EMAIL */}
              <a href={`mailto:${s.email}`} className="vp-footer-contact-item">
                <span className="vp-footer-contact-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </span>
                <span className="vp-footer-email">{s.email}</span>
              </a>

              {/* WHATSAPP */}
              <div className="vp-footer-whatsapp">
                <WhatsAppButton className="btn wa sm">{t("whatsapp")}</WhatsAppButton>
              </div>
            </div>
          </div>
        </div>

        {/* COPYRIGHT */}
        <div className="container muted" style={{
          color: "#999", marginTop: "1rem", paddingTop: ".75rem",
          borderTop: "1px solid rgba(184,149,69,.2)",
          textAlign: "center", fontSize: ".85rem"
        }}>
          © {new Date().getFullYear()} {s.business_name}
          {" · "}
          <Link to={L(lang, "/privacy")}>Privacy</Link>
          {" · "}
          <Link to={L(lang, "/terms")}>Terms</Link>
        </div>
      </footer>

      {/* FLOATING WHATSAPP */}
      <button className="wa-float" aria-label="Chat with Vaanavil Paints on WhatsApp" onClick={handleWhatsApp}>
        <WhatsAppIcon size={30} />
      </button>

      <AppPopup />
    </div>
  );
}

const socialIconStyle = {
  width: "38px", height: "38px", display: "inline-flex",
  alignItems: "center", justifyContent: "center",
  border: "1px solid #b89545", borderRadius: "50%",
  color: "#d4af62", transition: "all .25s ease", flexShrink: 0
};

const footerHeadingStyle = {
  color: "#d4af62", margin: "0 0 .75rem", fontSize: "1.05rem"
};

const footerLinksStyle = {
  display: "flex", flexDirection: "column", gap: ".45rem", fontSize: ".92rem"
};