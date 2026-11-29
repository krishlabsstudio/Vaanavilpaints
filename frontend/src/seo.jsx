import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { cached } from "./api";
import { useSettings } from "./store";
import { TA_PATHS } from "./i18n";

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute("content", content);
}
function setLink(rel, href, extra = {}) {
  const sel = `link[rel="${rel}"]` + (extra.hreflang ? `[hreflang="${extra.hreflang}"]` : "");
  let el = document.head.querySelector(sel);
  if (!href) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("link"); el.rel = rel; Object.entries(extra).forEach(([k, v]) => el.setAttribute(k, v)); document.head.appendChild(el); }
  el.href = href;
}
const abs = (base, u) => (!u ? "" : /^https?:/.test(u) ? u : base + u);

/**
 * Sets title, description, canonical, hreflang, Open Graph, Twitter and JSON-LD.
 * `path` is the language-less path ("/products/primer"). Admin page-level overrides (PageSEO) win.
 * `translated=false` means the Tamil URL shows English body content, so it canonicalises to /en and gets no hreflang.
 */
export function useSeo({ lang = "en", path = "", title, description, image, noindex = false, jsonLd = [], translated, ogType = "website", canonical: canon }) {
  const s = useSettings();
  const [ov, setOv] = useState({});
  useEffect(() => { let on = true; cached(`/api/seo/page?path=${encodeURIComponent(path || "/")}&lang=${lang}`).then((d) => on && setOv(d || {})).catch(() => on && setOv({})); return () => { on = false; }; }, [path, lang]);

  useEffect(() => {
    const base = (s.seo_canonical_base || window.location.origin).replace(/\/$/, "");
    const isTranslated = translated ?? (lang === "en" || TA_PATHS.has(path) || path.startsWith("/blog") || path.startsWith("/locations"));
    const t = ov.title || title || s.seo_site_title;
    const d = ov.description || description || s.seo_default_description;
    const img = abs(base, ov.og_image || image || s.seo_og_image);
    const canonical = ov.canonical_url || canon || `${base}/${isTranslated ? lang : "en"}${path}`;
    const idx = !(noindex || ov.noindex || s.seo_noindex_all === "true");
    document.title = t; document.documentElement.lang = lang;
    setMeta("name", "description", d);
    setMeta("name", "robots", idx ? "index,follow,max-image-preview:large" : "noindex,nofollow");
    setLink("canonical", canonical);
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((e) => e.remove());
    if (idx && isTranslated && TA_PATHS.has(path) ) {
      ["en", "ta"].forEach((l) => setLink("alternate", `${base}/${l}${path}`, { hreflang: l }));
      setLink("alternate", `${base}/en${path}`, { hreflang: "x-default" });
    }
    setMeta("property", "og:type", ogType); setMeta("property", "og:site_name", s.business_name);
    setMeta("property", "og:title", ov.og_title || t); setMeta("property", "og:description", ov.og_description || d);
    setMeta("property", "og:url", canonical); setMeta("property", "og:image", img);
    setMeta("property", "og:locale", lang === "ta" ? "ta_IN" : "en_IN");
    setMeta("name", "twitter:card", "summary_large_image"); setMeta("name", "twitter:title", ov.og_title || t);
    setMeta("name", "twitter:description", ov.og_description || d); setMeta("name", "twitter:image", img);
    document.querySelectorAll("script[data-jsonld]").forEach((e) => e.remove());
    jsonLd.filter(Boolean).forEach((o) => { const sc = document.createElement("script"); sc.type = "application/ld+json"; sc.dataset.jsonld = "1"; sc.text = JSON.stringify(o).replace(/</g, "\\u003c"); document.head.appendChild(sc); });
  }, [ov, s, lang, path, title, description, image, noindex, translated, ogType, canon, JSON.stringify(jsonLd)]);
  return ov;
}

export function useBase() { const s = useSettings(); return (s.seo_canonical_base || window.location.origin).replace(/\/$/, ""); }

export function breadcrumbLd(base, lang, crumbs) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${base}/${lang}${c.path}` })) };
}
export function businessLd(s, base) {
  const sameAs = [s.instagram, s.youtube, s.telegram].filter(Boolean);
  return [
    { "@context": "https://schema.org", "@type": "Organization", "@id": `${base}/#org`, name: s.business_name, url: base, logo: `${base}/images/vaanavil-paints-brand-circle.webp`, sameAs,
      contactPoint: [{ "@type": "ContactPoint", telephone: `+91${s.phone_primary}`, contactType: "customer service", areaServed: "IN", availableLanguage: ["en", "ta"] }] },
    { "@context": "https://schema.org", "@type": "Store", "@id": `${base}/#store`, name: s.business_name, url: base, image: (/^https?:/.test(s.seo_og_image || "") ? s.seo_og_image : base + (s.seo_og_image || "/images/vaanavil-paints-brand-circle.webp")),
      telephone: `+91${s.phone_primary}`, email: s.email, hasMap: s.maps_url, priceRange: "₹₹", sameAs,
      address: { "@type": "PostalAddress", streetAddress: "Main Road, Muthumalaipuram Road, Packialakshmipuram", addressLocality: "Poolangulam", addressRegion: "Tamil Nadu", postalCode: "627851", addressCountry: "IN" } },
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${base}/#website`, name: s.business_name, url: base, inLanguage: ["en", "ta"] },
  ];
}
export function productLd(p, base, lang) {
  const url = `${base}/${lang}/products/${p.slug}`;
  const img = p.image_url ? (p.image_url.startsWith("http") ? p.image_url : base + p.image_url) : undefined;
  return { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description || undefined, image: img, sku: p.sku || undefined, brand: { "@type": "Brand", name: "Vaanavil Paints" },
    category: p.category || undefined, url,
    offers: p.variants.map((v) => ({ "@type": "Offer", name: `${p.name} – ${v.label}`, price: Number(v.price).toFixed(2), priceCurrency: "INR", url,
      availability: p.in_stock && (v.stock_qty == null || v.stock_qty > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", seller: { "@type": "Organization", name: "Vaanavil Paints" } })) };
}
