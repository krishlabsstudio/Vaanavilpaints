import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { cached } from "../api";
import { useSettings, useWishlist } from "../store";
import { openWhatsApp, GENERAL_MESSAGE } from "../whatsapp";
import { t } from "../i18n";

export const useLang = () => {
  const params = useParams();
  return params.lang === "ta" ? "ta" : "en";
};

export const useT = () => {
  const lang = useLang();
  return (key) => t(lang, key);
};

export const L = (lang, path) => `/${lang}${path}`;

export function useFetch(path) {
  const [st, setSt] = useState({
    data: null,
    error: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;

    setSt({ data: null, error: null, loading: true });

    cached(path)
      .then((data) => {
        if (active) {
          setSt({ data, error: null, loading: false });
        }
      })
      .catch((error) => {
        if (active) {
          setSt({ data: null, error, loading: false });
        }
      });

    return () => {
      active = false;
    };
  }, [path]);

  return st;
}

export function Img({ src, alt, w, h, eager, className, style }) {
  return (
    <img
      src={src}
      alt={alt || ""}
      width={w}
      height={h}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : undefined}
      className={className}
      style={style}
    />
  );
}

export function Crumbs({ lang, items = [] }) {
  return (
    <nav className="crumbs container" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={item.path || index}>
          {index < items.length - 1 ? (
            <Link to={L(lang, item.path)}>{item.name}</Link>
          ) : (
            <span aria-current="page">{item.name}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function WhatsAppIcon({ size = 26 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="currentColor"
    >
      <path d="M16 3C9 3 3.4 8.6 3.4 15.5c0 2.3.6 4.4 1.7 6.3L3 29l7.4-2c1.8 1 3.8 1.5 5.6 1.5 7 0 12.6-5.6 12.6-12.5S23 3 16 3zm0 22.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-4.4 1.2 1.2-4.2-.3-.4a10 10 0 0 1-1.6-5.4C5.5 9.9 10.2 5.3 16 5.3s10.5 4.6 10.5 10.2S21.8 25.8 16 25.8zm5.8-7.6c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-1.9-.9-3.1-1.7-4.3-3.7-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.3 3.3c.2.2 2.2 3.4 5.4 4.7 2 .8 2.8.9 3.8.8.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.2-.6-.4z" />
    </svg>
  );
}

export function WhatsAppButton({
  message,
  children,
  className = "btn wa",
  onBefore,
}) {
  const settings = useSettings();

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (onBefore && onBefore() === false) return;

        openWhatsApp(
          settings.whatsapp_number,
          message || GENERAL_MESSAGE
        );
      }}
    >
      <WhatsAppIcon size={20} />
      {children}
    </button>
  );
}

export function WishlistButton({
  p,
  className = "vp-favourite-btn",
}) {
  const wishlist = useWishlist();

  if (!p || !p.id || !wishlist) return null;

  const saved = wishlist.isWishlisted(p.id);

  return (
    <button
      type="button"
      className={`${className}${saved ? " active" : ""}`}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        wishlist.toggle(p);
      }}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={saved}
      title={saved ? "Remove from Wishlist" : "Add to Wishlist"}
      style={{
        position: "absolute",
        top: "12px",
        right: "12px",
        zIndex: 5,
        width: "40px",
        height: "40px",
        borderRadius: "50%",
        border: "1px solid #e5e5e5",
        background: "#ffffff",
        color: saved ? "#e11d48" : "#555555",
        fontSize: "25px",
        lineHeight: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
      }}
    >
      {saved ? "♥" : "♡"}
    </button>
  );
}

export function ProductCard({ p, lang }) {
  const ref = useRef(null);
  const variants = Array.isArray(p?.variants) ? p.variants : [];

  const prices = variants
    .map((variant) => Number(variant.price))
    .filter((price) => Number.isFinite(price) && price >= 0);

  const min = prices.length ? Math.min(...prices) : null;

  const move = (event) => {
    if (
      event.pointerType !== "mouse" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !ref.current
    ) {
      return;
    }

    const rect = ref.current.getBoundingClientRect();

    if (!rect.width || !rect.height) return;

    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;

    ref.current.style.transform =
      `perspective(800px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-3px)`;
  };

  const leave = () => {
    if (ref.current) {
      ref.current.style.transform = "";
    }
  };

  if (!p) return null;

  return (
    <article
      className="card vp-product-card"
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <div
        className="vp-product-image-wrap"
        style={{ position: "relative" }}
      >
        <Link
          to={L(lang, `/products/${p.slug}`)}
          className={`media${p.image_url ? "" : " ph"}`}
          aria-label={p.name || "View product"}
          tabIndex={-1}
        >
          {p.image_url ? (
            <Img
              src={p.image_url}
              alt={p.image_alt || p.name || ""}
              w={600}
              h={450}
            />
          ) : (
            <Img
              src="/images/vaanavil-paints-logo.webp"
              alt="Vaanavil Paints"
              w={320}
              h={190}
            />
          )}
        </Link>

        <WishlistButton p={p} />
      </div>

      <div className="body">
        {p.category && (
          <span className="tag">{p.category}</span>
        )}

        <h3>
          <Link
            to={L(lang, `/products/${p.slug}`)}
            style={{
              color: "inherit",
              textDecoration: "none",
            }}
          >
            {p.name}
          </Link>
        </h3>

        {min !== null && (
          <div className="price">
            From ₹{min.toLocaleString("en-IN")}
          </div>
        )}

        <div className="muted">
          {variants
            .map((variant) => variant.label)
            .filter(Boolean)
            .join(" · ")}
        </div>

        {!p.in_stock && (
          <span className="tag">Currently unavailable</span>
        )}
      </div>
    </article>
  );
}