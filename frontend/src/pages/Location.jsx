import { Link, useParams } from "react-router-dom";
import { useLang, useT, L, useFetch, Crumbs, WhatsAppButton } from "../components/shared";
import { useSettings } from "../store";
import { useSeo, useBase, breadcrumbLd } from "../seo";
import NotFound from "./NotFound";
export default function Location() {
  const { slug } = useParams(); const lang = useLang(); const t = useT(); const base = useBase(); const s = useSettings();
  const { data: l, loading, error } = useFetch(`/api/locations/${slug}?lang=${lang}`);
  const crumbs = l ? [{ name: t("home"), path: "" }, { name: l.name, path: `/locations/${l.slug}` }] : [];
  useSeo({ lang, path: `/locations/${slug}`, title: l ? l.seo_title || `${l.name} | Vaanavil Paints` : "Location | Vaanavil Paints", description: l ? l.seo_description : "", jsonLd: l ? [breadcrumbLd(base, lang, crumbs)] : [] });
  if (loading) return <div className="container s"><div className="skeleton" style={{ height: 240 }} /></div>;
  if (error || !l) return <NotFound />;
  return (<><Crumbs lang={lang} items={crumbs} /><section className="container s prose"><h1>{l.h1 || l.name}</h1>
    {l.content.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
    {l.service_availability && <p className="note">{l.service_availability}</p>}
    <p><strong>Address:</strong> {s.address}</p>
    <p><Link to={L(lang, "/products")}>View paint products</Link> · <Link to={L(lang, "/services")}>Painting enquiry</Link> · <Link to={L(lang, "/contact")}>Contact</Link></p><WhatsAppButton>{t("whatsapp")}</WhatsAppButton></section></>);
}
