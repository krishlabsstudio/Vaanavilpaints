import { useLang } from "../components/shared";
import { useSettings } from "../store";
import { useSeo } from "../seo";
export default function Legal({ kind }) {
  const lang = useLang(); const s = useSettings(); const txt = s[kind === "privacy" ? "privacy_text" : "terms_text"];
  const title = kind === "privacy" ? "Privacy Policy" : "Terms";
  useSeo({ lang, path: `/${kind}`, title: `${title} | Vaanavil Paints`, translated: false });
  return <div className="container s prose"><h1>{title}</h1>{txt ? txt.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>) : <p>This page will be updated by Vaanavil Paints. Please contact us for any questions about how your details are used.</p>}</div>;
}
