import { useParams } from "react-router-dom";
import { useLang, useT, useFetch, Crumbs, Img } from "../components/shared";
import { useSeo, useBase, breadcrumbLd } from "../seo";
import NotFound from "./NotFound";
export default function BlogPost() {
  const { slug } = useParams(); const lang = useLang(); const t = useT(); const base = useBase();
  const { data: b, loading, error } = useFetch(`/api/blog/${slug}?lang=${lang}`);
  const crumbs = b ? [{ name: t("home"), path: "" }, { name: t("blog"), path: "/blog" }, { name: b.title, path: `/blog/${b.slug}` }] : [];
  useSeo({ lang, path: `/blog/${slug}`, ogType: "article", image: b?.featured_image, title: b ? b.seo_title || `${b.title} | Vaanavil Paints` : "Blog | Vaanavil Paints", description: b ? b.seo_description || b.excerpt : "",
    jsonLd: b ? [breadcrumbLd(base, lang, crumbs), { "@context": "https://schema.org", "@type": "BlogPosting", headline: b.title, description: b.excerpt || undefined, datePublished: b.publish_date, author: { "@type": "Organization", name: b.author }, publisher: { "@type": "Organization", name: "Vaanavil Paints" }, image: b.featured_image ? (b.featured_image.startsWith("http") ? b.featured_image : base + b.featured_image) : undefined, inLanguage: lang, mainEntityOfPage: `${base}/${lang}/blog/${b.slug}` }] : [] });
  if (loading) return <div className="container s"><div className="skeleton" style={{ height: 240 }} /></div>;
  if (error || !b) return <NotFound />;
  return (<><Crumbs lang={lang} items={crumbs} /><article className="container s prose"><h1>{b.title}</h1><p className="muted">{b.author} · {new Date(b.publish_date).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN")}</p>
    {b.featured_image && <Img src={b.featured_image} alt={b.image_alt || b.title} w={900} h={500} eager style={{ borderRadius: 12 }} />}
    {b.content.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</article></>);
}
