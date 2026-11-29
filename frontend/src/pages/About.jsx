import { Link } from "react-router-dom";
import { useLang, useT, L, Crumbs, Img } from "../components/shared";
import { useSettings } from "../store";
import { useSeo, useBase, breadcrumbLd } from "../seo";

export default function About() {
  const lang = useLang(); const t = useT(); const s = useSettings(); const base = useBase();
  const crumbs = [{ name: t("home"), path: "" }, { name: t("about"), path: "/about" }];
  useSeo({ lang, path: "/about", title: "About Vaanavil Paints | Poolangulam, Tenkasi District", description: "About Vaanavil Paints: own-brand paints and home painting services from Poolangulam, Alangulam Taluk, Tenkasi District.", jsonLd: [breadcrumbLd(base, lang, crumbs)] });
  return (<><Crumbs lang={lang} items={crumbs} /><section className="s" style={{ paddingTop: 0 }}><div className="container two">
    <div className="prose"><h1>{t("about")}</h1>{(s.about_text || "").split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
      <p>Find us at {s.address}. Explore our <Link to={L(lang, "/products")}>paint products</Link>, <Link to={L(lang, "/colour-combinations")}>colour ideas</Link> and <Link to={L(lang, "/services")}>painting enquiries</Link>.</p></div>
    <Img src="/images/vaanavil-paints-brand-circle.webp" alt="Vaanavil Paints brand – Colour Your Dreams" w={420} h={420} style={{ borderRadius: "50%", maxWidth: 420, margin: "auto" }} /></div></section></>);
}
