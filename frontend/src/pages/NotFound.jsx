import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLang, L } from "../components/shared";
import { useSeo } from "../seo";

export default function NotFound() {
  const lang = useLang(); const { pathname } = useLocation(); const nav = useNavigate();
  useSeo({ lang, path: "/404", title: "Page not found | Vaanavil Paints", noindex: true, translated: false });
  useEffect(() => { // admin-defined redirects when URLs change (client-side; add Netlify redirects for true HTTP 301s)
    const p = pathname.replace(/^\/(en|ta)/, "");
    api.get(`/api/seo/redirect?path=${encodeURIComponent(p)}`).then((d) => d?.to && nav(`/${lang}${d.to}`, { replace: true })).catch(() => {});
  }, [pathname]);
  return <div className="container s"><h1>Page not found</h1><p>The page you are looking for does not exist or has moved.</p><Link className="btn" to={L(lang, "")}>Go to home</Link> <Link className="btn ghost" to={L(lang, "/products")}>View products</Link></div>;
}
