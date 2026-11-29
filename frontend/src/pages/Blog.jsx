import { Link } from "react-router-dom";
import { useLang, useT, L, useFetch, Crumbs, Img } from "../components/shared";
import { useSeo, useBase, breadcrumbLd } from "../seo";
export default function Blog() {
  const lang = useLang(); const t = useT(); const base = useBase(); const { data, loading } = useFetch(`/api/blog?lang=${lang}`);
  const crumbs = [{ name: t("home"), path: "" }, { name: t("blog"), path: "/blog" }];
  useSeo({ lang, path: "/blog", title: "Paint & Home Painting Guides | Vaanavil Paints Blog", description: "Practical guides on choosing paint, colour ideas and preparing walls from Vaanavil Paints.", jsonLd: [breadcrumbLd(base, lang, crumbs)], noindex: !loading && (data || []).length === 0 });
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container"><h1>{t("blog")}</h1>
    {loading ? <div className="skeleton" style={{ height: 160 }} /> : !(data || []).length ? <p>Articles are coming soon.</p> :
      <div className="grid g3">{data.map((b) => <Link key={b.id} className="card" style={{ textDecoration: "none", color: "inherit" }} to={L(lang, `/blog/${b.slug}`)}>{b.featured_image && <div className="media cover"><Img src={b.featured_image} alt={b.image_alt || b.title} w={600} h={340} /></div>}<div className="body"><h2 style={{ fontSize: "1.15rem" }}>{b.title}</h2><p className="muted">{b.excerpt}</p></div></Link>)}</div>}
  </div></section></>);
}
