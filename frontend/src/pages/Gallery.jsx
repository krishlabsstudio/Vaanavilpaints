import { useLang, useT, useFetch, Crumbs, Img } from "../components/shared";
import { useSeo, useBase, breadcrumbLd } from "../seo";

export default function Gallery() {
  const lang = useLang(); const t = useT(); const base = useBase(); const { data, loading } = useFetch("/api/gallery");
  const crumbs = [{ name: t("home"), path: "" }, { name: t("gallery"), path: "/gallery" }];
  useSeo({ lang, path: "/gallery", title: "Painting Project Gallery | Vaanavil Paints", description: "Completed painting projects by Vaanavil Paints.", jsonLd: [breadcrumbLd(base, lang, crumbs)], noindex: !loading && (data || []).length === 0 });
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container"><h1>{t("gallery")}</h1>
    {loading ? <div className="skeleton" style={{ height: 200 }} /> : (data || []).length === 0 ? <p>Our project gallery will be updated soon. Meanwhile, see our <a href={`/${lang}/colour-combinations`}>colour ideas</a>.</p>
      : <div className="grid g3">{data.map((g) => <figure key={g.id} className="card" style={{ margin: 0 }}><div className="media cover"><Img src={g.image_url} alt={g.image_alt || g.title} w={600} h={450} /></div><figcaption className="body"><strong>{g.title}</strong><span className="muted">{g.location}</span>{g.after_image_url && <Img src={g.after_image_url} alt={`${g.title} after painting`} w={600} h={450} />}</figcaption></figure>)}</div>}
  </div></section></>);
}
