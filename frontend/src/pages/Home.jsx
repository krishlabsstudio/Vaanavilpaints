import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang, useT, L, useFetch, ProductCard, Img, WhatsAppButton } from "../components/shared";
import { useSettings } from "../store";
import { useSeo, useBase, businessLd } from "../seo";

export default function Home() {
  const lang = useLang();
  const t = useT();
  const s = useSettings();
  const base = useBase();
  const [selectedImage, setSelectedImage] = useState(null);

  const prods = useFetch("/api/products");
  const cols = useFetch("/api/colour-combinations");
  const gallery = useFetch("/api/gallery");
  const blog = useFetch(`/api/blog?lang=${lang}`);

  useSeo({
    lang,
    path: "",
    title: lang === "ta" ? "வானவில் பெயிண்ட்ஸ் | பூலாங்குளம், தென்காசி மாவட்டம்" : undefined,
    jsonLd: businessLd(s, base)
  });

  const featured = (prods.data || []).filter((p) => p.featured).slice(0, 8);
  const galleryItems = (gallery.data || []).slice(0, 6);
  const posts = (blog.data || []).slice(0, 3);
  const cats = [...new Set((prods.data || []).map((p) => p.category).filter(Boolean))].map((name) => {
    const items = (prods.data || []).filter((p) => p.category === name);
    return { name, count: items.length, image: (items.find((p) => p.image_url) || {}).image_url };
  });
  const reasons = [
    ["Own-brand paints", "Vaanavil paints are our own brand, sold from our shop in Poolangulam."],
    ["Interior & exterior", "Emulsions and primers for the inside and outside of your home."],
    ["Colour ideas with shade codes", "Browse colour combinations with shade names and codes before you buy."],
    ["Simple ordering", "Order online or send an enquiry on WhatsApp. We confirm availability with you."],
    ["Home painting enquiries", "Tell us about your house and we contact you to discuss your painting needs."],
    ["Paint calculator", "Estimate how much paint you may need using your own coverage figure."]
  ];

  return (
    <>
      {/* PREMIUM HERO BANNER */}
      <section className="hero hero-premium">
        <div className="hero-decoration hero-decoration-one" aria-hidden="true" />
        <div className="hero-decoration hero-decoration-two" aria-hidden="true" />

        <div className="container hero-in hero-premium-in">
          <div className="hero-content">
            <span className="hero-kicker">
              <span className="hero-kicker-dot" />
              VAANAVIL PAINTS · COLOUR YOUR DREAMS
            </span>

            <h1 className="hero-premium-title">
              {lang === "ta" ? t("heroTitle") : s.hero_title || t("heroTitle")}
            </h1>

            <p className="hero-premium-subtitle">
              {lang === "ta" ? t("heroSub") : s.hero_subtitle || t("heroSub")}
            </p>

            <div className="hero-premium-actions">
              <Link className="hero-shop-btn" to={L(lang, "/products")}>
                {t("viewProducts")}
                <span>→</span>
              </Link>

              <Link className="hero-outline-btn" to={L(lang, "/services")}>
                {t("getEstimate")}
              </Link>

              <WhatsAppButton>{t("whatsapp")}</WhatsAppButton>
            </div>

            <div className="hero-features">
              <span><i>✓</i> Interior Paints</span>
              <span><i>✓</i> Exterior Paints</span>
              <span><i>✓</i> Beautiful Colours</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-orbit hero-orbit-one" />
            <div className="hero-orbit hero-orbit-two" />

            <div className="hero-image-frame">
              <Img
                className="hero-premium-img"
                src="/images/vaanavil-paints-brand-circle.webp"
                alt="Vaanavil Paints – Colour Your Dreams"
                w={420}
                h={420}
                eager
              />
            </div>

            <div className="hero-floating-card hero-card-top">
              <span className="hero-floating-icon">🎨</span>
              <div>
                <strong>Beautiful Colours</strong>
                <small>Bring your walls to life</small>
              </div>
            </div>

            <div className="hero-floating-card hero-card-bottom">
              <div className="hero-colour-dots">
                <i /><i /><i /><i /><i />
              </div>
              <div>
                <strong>Explore Colours</strong>
                <small>Find your perfect shade</small>
              </div>
            </div>
          </div>
        </div>

        <div className="hero-bottom-line" />
      </section>

      {/* PAINT CATEGORIES */}
{cats.length > 0 && (
  <section className="s soft vp-categories-section">
    <div className="container">

      {/* HEADING */}
      <div className="vp-categories-heading">
        <div>
          <span className="vp-categories-eyebrow">
            VAANAVIL PAINTS · EXPLORE OUR RANGE
          </span>

          <h2>Paint categories</h2>

          <p>
            Find the perfect paint for every wall,
            every room and every corner of your home.
          </p>
        </div>

        <Link
          className="vp-categories-view-all"
          to={L(lang, "/products")}
        >
          {t("seeAll")}
          <span>→</span>
        </Link>
      </div>

      {/* CATEGORY CARDS */}
      <div className="vp-categories-grid">
        {cats.map((c, index) => (
          <Link
            key={c.name}
            to={L(lang, `/products?cat=${encodeURIComponent(c.name)}`)}
            className="vp-category-card"
          >
            {/* CATEGORY IMAGE */}
            <div className="vp-category-visual">
              <div className="vp-category-image">
                {c.image ? (
                  <Img
                    src={c.image}
                    alt={c.name}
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
              </div>

              <span className="vp-category-number">
                {String(index + 1).padStart(2, "0")}
              </span>

              <span className="vp-category-arrow">
                ↗
              </span>
            </div>

            {/* CATEGORY DETAILS */}
            <div className="vp-category-info">
              <h3>{c.name}</h3>

              <span className="vp-category-count">
                {c.count} {c.count === 1 ? "product" : "products"}
              </span>

              <span className="vp-category-explore">
                Explore Category
                <span>→</span>
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* BOTTOM MESSAGE */}
      <div className="vp-categories-bottom">
        <span>✦</span>
        <p>Every colour has a story. Find yours.</p>
        <span>✦</span>
      </div>

    </div>
  </section>
)}

      {/* FEATURED PRODUCTS */}
<section className="s vp-featured-products">
  <div className="container">

    {/* SECTION HEADING */}
    <div className="vp-featured-heading">
      <div>
        <span className="vp-featured-eyebrow">
          VAANAVIL PAINTS · OUR COLLECTION
        </span>

        <h2>{t("featured")}</h2>

        <p>
          Discover our popular paints, carefully selected
          to bring beauty and protection to your home.
        </p>
      </div>

      <Link
        className="vp-featured-view-all"
        to={L(lang, "/products")}
      >
        {t("seeAll")}
        <span>→</span>
      </Link>
    </div>

    {/* LOADING SKELETON */}
    {prods.loading ? (
      <div className="vp-featured-grid">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="vp-featured-skeleton"
          />
        ))}
      </div>
    ) : (
      /* PRODUCTS */
      <div className="vp-featured-grid">
        {featured.map((p) => (
          <div
            key={p.id}
            className="vp-featured-product"
          >
            <ProductCard p={p} lang={lang} />
          </div>
        ))}
      </div>
    )}

    {/* ERROR MESSAGE */}
    {prods.error && (
      <p className="msg">
        Could not load products. Please refresh.
      </p>
    )}

    {/* BOTTOM MESSAGE */}
    <div className="vp-featured-bottom">
      <span>✦</span>

      <p>
        Quality paints for beautiful spaces.
      </p>

      <span>✦</span>
    </div>

  </div>
</section>

      {/* COLOUR IDEAS */}
<section className="s soft vp-colour-ideas">
  <div className="container">

    {/* SECTION HEADING */}
    <div className="vp-colour-heading">
      <div>
        <span className="vp-colour-eyebrow">
          VAANAVIL PAINTS · COLOUR INSPIRATION
        </span>

        <h2>{t("ideas")}</h2>

        <p>
          Discover beautiful colour combinations to transform
          every corner of your home.
        </p>
      </div>

      <Link
        className="vp-colour-view-all"
        to={L(lang, "/colour-combinations")}
      >
        {t("seeAll")}
        <span>→</span>
      </Link>
    </div>

    {/* COLOUR IDEA CARDS */}
    <div className="vp-colour-grid">
      {(cols.data || []).slice(0, 3).map((c, index) => (
        <Link
          key={c.id}
          to={L(lang, `/colour-combinations/${c.slug}`)}
          className="vp-colour-card"
        >
          <div className="vp-colour-image">
            <Img
              src={c.image_url}
              alt={c.image_alt}
              w={600}
              h={340}
            />

            <span className="vp-colour-number">
              0{index + 1}
            </span>

            <span className="vp-colour-arrow">
              ↗
            </span>
          </div>

          <div className="vp-colour-card-body">
            <h3>{c.title}</h3>

            <div className="vp-colour-shade">
              {c.hex_color && (
                <span
                  className="vp-colour-swatch"
                  style={{ background: c.hex_color }}
                  aria-hidden="true"
                />
              )}

              <div>
                <span className="vp-colour-shade-name">
                  {c.shade_name}
                </span>

                {c.shade_code && (
                  <span className="vp-colour-shade-code">
                    {c.shade_code}
                  </span>
                )}
              </div>
            </div>

            <span className="vp-colour-explore">
              Explore Colour <span>→</span>
            </span>
          </div>
        </Link>
      ))}
    </div>

    {/* BOTTOM MESSAGE */}
    <div className="vp-colour-bottom">
      <span className="vp-colour-bottom-star">✦</span>

      <p>
        Find the perfect shades to make your home beautiful.
      </p>

      <span className="vp-colour-bottom-star">✦</span>
    </div>

  </div>
</section>

      {/* SERVICES AND CALCULATOR */}
<section className="s vp-services-calculator">
  <div className="container two">

    {/* PAINTING SERVICES */}
    <div className="vp-service-card">
      <span className="vp-service-label">
        VAANAVIL PAINTS · OUR SERVICES
      </span>

      <div className="vp-service-icon">✦</div>

      <h2>{t("services")}</h2>

      <p>
        Interior and exterior painting enquiries for homes.
        Tell us about your house and we will contact you to
        discuss your requirements.
      </p>

      <Link
        className="btn burg vp-service-btn"
        to={L(lang, "/services")}
      >
        {t("getEstimate")}
        <span>→</span>
      </Link>
    </div>

    {/* PAINT CALCULATOR */}
    <div className="vp-service-card vp-calculator-card">
      <span className="vp-service-label">
        SMART PAINTING · CALCULATOR
      </span>

      <div className="vp-service-icon">◈</div>

      <h2>{t("calculator")}</h2>

      <p>
        Estimate how much paint you may need.
        Enter your own coverage figure for a realistic result.
      </p>

      <Link
        className="btn burg vp-service-btn"
        to={L(lang, "/paint-calculator")}
      >
        {t("calculator")}
        <span>→</span>
      </Link>
    </div>

  </div>
</section>

      {/* WHY CHOOSE VAANAVIL PAINTS */}
<section className="vp-why-section">
  <div className="container">

    <div className="vp-why-heading">
      <span className="vp-why-eyebrow">
        VAANAVIL PAINTS · THE DIFFERENCE
      </span>

      <h2>
        {lang === "ta"
          ? "ஏன் வானவில் பெயிண்ட்ஸ்?"
          : "Why Choose Vaanavil Paints?"}
      </h2>

      <p>
        {lang === "ta"
          ? "உங்கள் வீட்டிற்கு அழகும் தரமும் நம்பிக்கையும்."
          : "Bringing quality, beauty and trust to every wall."}
      </p>
    </div>

    <div className="vp-why-grid">

      <div className="vp-why-card">
        <div className="vp-why-icon">✦</div>
        <span className="vp-why-number">01</span>

        <h3>
          {lang === "ta" ? "சிறந்த தரம்" : "Quality Products"}
        </h3>

        <p>
          {lang === "ta"
            ? "உங்கள் வீட்டின் அழகையும் நீடித்த தன்மையையும் மேம்படுத்தும் பெயிண்ட்ஸ்."
            : "Carefully selected paints to bring lasting beauty to your spaces."}
        </p>
      </div>

      <div className="vp-why-card vp-why-card-featured">
        <div className="vp-why-icon">◆</div>
        <span className="vp-why-number">02</span>

        <h3>
          {lang === "ta" ? "நம்பகமான சேவை" : "Trusted Service"}
        </h3>

        <p>
          {lang === "ta"
            ? "உங்கள் தேவைக்கு ஏற்ற பெயிண்ட் தேர்வு செய்ய உதவும் நம்பகமான வழிகாட்டுதல்."
            : "Helpful guidance to find the right paint for your home and project."}
        </p>
      </div>

      <div className="vp-why-card">
        <div className="vp-why-icon">◈</div>
        <span className="vp-why-number">03</span>

        <h3>
          {lang === "ta" ? "அழகான நிறங்கள்" : "Beautiful Colours"}
        </h3>

        <p>
          {lang === "ta"
            ? "உங்கள் வீட்டின் ஒவ்வொரு இடத்திற்கும் பொருத்தமான அழகான நிறங்கள்."
            : "Explore colours that match your style and transform your spaces."}
        </p>
      </div>

      <div className="vp-why-card">
        <div className="vp-why-icon">⌂</div>
        <span className="vp-why-number">04</span>

        <h3>
          {lang === "ta" ? "வீட்டிற்கான முழுமையான தீர்வு" : "Complete Paint Solutions"}
        </h3>

        <p>
          {lang === "ta"
            ? "உங்கள் பெயிண்டிங் தேவைகளுக்கு ஒரே இடத்தில் பல தேர்வுகள்."
            : "A wide range of paint options for your home and painting needs."}
        </p>
      </div>

    </div>

    <div className="vp-why-bottom">
      <span className="vp-why-bottom-mark">✦</span>

      <p>
        {lang === "ta"
          ? "உங்கள் வீடு. உங்கள் நிறங்கள். எங்கள் நம்பிக்கை."
          : "Your Home. Your Colours. Our Commitment."}
      </p>

      <span className="vp-why-bottom-mark">✦</span>
    </div>

  </div>
</section>

            {/* PREMIUM PROJECT GALLERY */}
      <section className="s vp-gallery-section">
        <div className="container">

          {/* Gallery Heading */}
          <div className="vp-gallery-heading">
            <div className="vp-gallery-heading-content">
              <span className="vp-gallery-brand">
                VAANAVIL PAINTS · OUR WORK
              </span>

              <h2>
                Painting Project <span>Gallery</span>
              </h2>

              <p>
                Beautiful spaces, inspiring colours and painting transformations.
              </p>
            </div>

            <Link
              className="vp-gallery-viewall"
              to={L(lang, "/gallery")}
            >
              Explore All Gallery <span>↗</span>
            </Link>
          </div>

          {/* Loading */}
          {gallery.loading ? (
            <div className="vp-gallery-grid">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  className="skeleton"
                  key={i}
                  style={{ height: 260, borderRadius: 20 }}
                />
              ))}
            </div>
          ) : galleryItems.length === 0 ? (
            <div className="vp-gallery-empty">
              <span>🎨</span>
              <h3>Something Beautiful Is Coming</h3>
              <p>Our painting project gallery will be updated soon.</p>
              <Link to={L(lang, "/gallery")}>
                Visit Gallery →
              </Link>
            </div>
          ) : (
            <div className="vp-gallery-grid">

              {galleryItems.map((g, i) => (
                <article
                  className={`vp-gallery-card vp-gallery-card-${(i % 6) + 1}`}
                  key={g.id}
                >

                  {/* Main Image */}
                  <button
                    type="button"
                    className="vp-gallery-image-btn"
                    onClick={() =>
                      setSelectedImage({
                        src: g.image_url,
                        alt: g.image_alt || g.title
                      })
                    }
                    aria-label={`View ${g.title}`}
                  >
                    <Img
                      className="vp-gallery-image"
                      src={g.image_url}
                      alt={g.image_alt || g.title}
                      w={700}
                      h={500}
                    />

                    <span className="vp-gallery-image-overlay" />

                    <span className="vp-gallery-image-label">
                      PROJECT {String(i + 1).padStart(2, "0")}
                    </span>

                    <span className="vp-gallery-zoom">
                      ↗
                    </span>

                    <span className="vp-gallery-image-bottom">
                      View Project
                    </span>
                  </button>

                  {/* Image Caption */}
                  <div className="vp-gallery-caption">
                    <div>
                      <h3>{g.title}</h3>

                      {g.location && (
                        <span className="vp-gallery-location">
                          <i>⌖</i> {g.location}
                        </span>
                      )}
                    </div>

                    <span className="vp-gallery-number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {/* After Image */}
                  {g.after_image_url && (
                    <button
                      type="button"
                      className="vp-gallery-after"
                      onClick={() =>
                        setSelectedImage({
                          src: g.after_image_url,
                          alt: `${g.title} after painting`
                        })
                      }
                    >
                      <Img
                        src={g.after_image_url}
                        alt={`${g.title} after painting`}
                        w={250}
                        h={180}
                      />

                      <span>
                        View After Photo ↗
                      </span>
                    </button>
                  )}

                </article>
              ))}

            </div>
          )}

          {/* Gallery Bottom */}
          {galleryItems.length > 0 && (
            <div className="vp-gallery-bottom">
              <div>
                <span className="vp-gallery-bottom-small">
                  YOUR HOME · YOUR COLOURS · YOUR STORY
                </span>

                <p>
                  Every wall has a story. Let’s create yours.
                </p>
              </div>

              <Link to={L(lang, "/gallery")}>
                View All Projects <span>→</span>
              </Link>
            </div>
          )}

        </div>
      </section>

            {/* PREMIUM PAINT PACKS */}
      <section className="s vp-packs-section">
        <div className="container">

          {/* Heading */}
          <div className="vp-packs-heading">
            <div className="vp-packs-heading-center">
              <span className="vp-packs-brand">
                VAANAVIL PAINTS
              </span>

              <h2>
                Our Paint <span>Packs</span>
              </h2>

              <p>
                Premium quality paints for every space
              </p>
            </div>

            <Link
              to={L(lang, "/products")}
              className="vp-packs-view-all"
            >
              View All Products <span>→</span>
            </Link>
          </div>

          {/* Product Cards */}
          <div className="vp-packs-grid">

            {[
  // Existing Paint Packs
  {
    image: "vaanavil-emulsion-20-litre-6-year-warranty-bucket",
    alt: "Vaanavil Emulsion 20 litre pack",
    title: "Vaanavil Emulsion",
    subtitle: "6 Year Warranty",
    badge: "Best Seller"
  },
  {
    image: "vaanavil-mano-weather-2-in-1-emulsion-20-litre",
    alt: "Vaanavil Mano Weather 2 in 1 emulsion 20 litre pack",
    title: "Vaanavil Mano Weather",
    subtitle: "2 in 1 Emulsion",
    badge: "Popular"
  },
  {
    image: "vaanavil-mano-gold-2-in-1-emulsion-20-litre",
    alt: "Vaanavil Mano Gold 2 in 1 emulsion 20 litre pack",
    title: "Vaanavil Mano Gold",
    subtitle: "2 in 1 Emulsion",
    badge: "Premium"
  },
  {
    image: "vaanavil-emulsion-20-litre-green-bucket",
    alt: "Vaanavil Emulsion 20 litre green bucket",
    title: "Vaanavil Emulsion",
    subtitle: "20 Litre Pack",
    badge: "Value Pack"
  },

  // New Paint Packs
  {
    image: "vaanavil-mano-gold-2-in-1-emulsion-20l-yellow.png",
    alt: "Vaanavil Mano Gold 2 in 1 emulsion yellow bucket 20 litre",
    title: "Mano Gold",
    subtitle: "2 in 1 Emulsion · Yellow",
    badge: "Rich Finish"
  },
  {
    image: "vaanavil-mano-weather-2-in-1-emulsion-20l-green.png",
    alt: "Vaanavil Mano Weather 2 in 1 emulsion green bucket 20 litre",
    title: "Mano Weather",
    subtitle: "2 in 1 Emulsion · Green",
    badge: "Popular Choice"
  },
  {
    image: "vaanavil-mano-weather-2-in-1-emulsion-20l-blue.png",
    alt: "Vaanavil Mano Weather 2 in 1 emulsion blue bucket 20 litre",
    title: "Mano Weather",
    subtitle: "2 in 1 Emulsion · Blue",
    badge: "All Weather"
  },
  {
    image: "vaanavil-cement-primer-water-base-20l.png",
    alt: "Vaanavil cement primer water base 20 litre bucket",
    title: "Cement Primer",
    subtitle: "Water Base · 20 Litre",
    badge: "Essential"
  }

            ].map((p, i) => (
              <article
                className="vp-pack-card"
                key={p.image}
              >

                {/* Product Image */}
                <div className="vp-pack-image-area">

                  {p.badge && (
                    <div className="vp-pack-badge">
                      <span>★</span>
                      {p.badge}
                    </div>
                  )}

                  <div className="vp-pack-image-bg" />

                  <Img
                    className="vp-pack-product-image"
                    src={`/images/${p.image.includes(".") ? p.image : `${p.image}.webp`}`}
                    alt={p.alt}
                    w={600}
                    h={450}
                  />
                </div>

                {/* Product Information */}
                <div className="vp-pack-card-body">
                  <h3>{p.title}</h3>

                  <p>{p.subtitle}</p>

                  <Link
                    to={L(lang, "/products")}
                    className="vp-pack-details-btn"
                  >
                    View Details <span>→</span>
                  </Link>
                </div>

              </article>
            ))}

          </div>

          {/* Benefits Bar */}
          <div className="vp-packs-benefits">

            <div className="vp-pack-benefit">
              <span className="vp-pack-benefit-icon">♢</span>
              <div>
                <strong>High Quality</strong>
                <small>Long Lasting Finish</small>
              </div>
            </div>

            <div className="vp-pack-benefit">
              <span className="vp-pack-benefit-icon">◉</span>
              <div>
                <strong>Rich Colours</strong>
                <small>For Every Mood</small>
              </div>
            </div>

            <div className="vp-pack-benefit">
              <span className="vp-pack-benefit-icon">⌂</span>
              <div>
                <strong>Interior & Exterior</strong>
                <small>Complete Protection</small>
              </div>
            </div>

            <div className="vp-pack-benefit">
              <span className="vp-pack-benefit-icon">❧</span>
              <div>
                <strong>Eco Friendly</strong>
                <small>A Greener Tomorrow</small>
              </div>
            </div>

          </div>

          {/* Decorative Bottom */}
          <div className="vp-packs-bottom-wave">
            <div />
          </div>

        </div>
      </section>

      {/* FEATURED BLOG ARTICLES */}
      {posts.length > 0 && (
        <section className="s">
          <div className="container">
            <div className="s-head">
              <h2>{t("blog")}</h2>
              <Link to={L(lang, "/blog")}>{t("seeAll")} →</Link>
            </div>
            <div className="grid g3">
              {posts.map((b) => (
                <Link
                  key={b.id}
                  to={L(lang, `/blog/${b.slug}`)}
                  className="card"
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  {b.featured_image && (
                    <div className="media cover">
                      <Img src={b.featured_image} alt={b.image_alt || b.title} w={600} h={340} />
                    </div>
                  )}
                  <div className="body">
                    <h3>{b.title}</h3>
                    <p className="muted">{b.excerpt}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

            {/* PREMIUM VISIT OUR STORE */}
      <section className="s soft vp-visit-section">
        <div className="container">

          {/* Section Heading */}
          <div className="vp-visit-heading">
            <span className="vp-visit-eyebrow">
              VAANAVIL PAINTS · POOLANGULAM
            </span>

            <h2>
              Visit Our <span>Store</span>
            </h2>

            <p>
              Looking for the perfect colours for your home?
              Visit our store and let us help you bring your
              dream spaces to life.
            </p>
          </div>

          {/* Main Visit Card */}
          <div className="vp-visit-card">

            {/* Store Information */}
            <div className="vp-visit-info">

              <div className="vp-visit-info-top">
                <span className="vp-visit-icon">⌖</span>

                <div>
                  <span className="vp-visit-label">
                    OUR STORE
                  </span>

                  <h3>Vaanavil Paints</h3>
                </div>
              </div>

              <div className="vp-visit-detail">
                <span className="vp-visit-detail-icon">📍</span>

                <div>
                  <strong>Store Address</strong>
                  <address>
                    {s.address}
                  </address>
                </div>
              </div>

              <div className="vp-visit-detail">
                <span className="vp-visit-detail-icon">☎</span>

                <div>
                  <strong>Call Us</strong>

                  <p>
                    <a href={`tel:+91${s.phone_primary}`}>
                      {s.phone_primary}
                    </a>

                    {s.phone_company && (
                      <>
                        <span className="vp-visit-separator"> · </span>

                        <a href={`tel:+91${s.phone_company}`}>
                          {s.phone_company}
                        </a>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="vp-visit-detail">
                <span className="vp-visit-detail-icon">✉</span>

                <div>
                  <strong>Email</strong>

                  <p>
                    <a href={`mailto:${s.email}`}>
                      {s.email}
                    </a>
                  </p>
                </div>
              </div>

              {s.business_hours && (
                <div className="vp-visit-detail">
                  <span className="vp-visit-detail-icon">◷</span>

                  <div>
                    <strong>Business Hours</strong>
                    <p>{s.business_hours}</p>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="vp-visit-actions">
                <WhatsAppButton>
                  {t("whatsapp")}
                </WhatsAppButton>

                <a
                  className="vp-visit-call"
                  href={`tel:+91${s.phone_primary}`}
                >
                  {t("callUs")} <span>↗</span>
                </a>
              </div>
            </div>

            {/* Location Panel */}
            <div className="vp-visit-location">

              <div className="vp-visit-location-bg">
                <div className="vp-visit-location-circle vp-circle-one" />
                <div className="vp-visit-location-circle vp-circle-two" />
                <div className="vp-visit-location-circle vp-circle-three" />

                <div className="vp-visit-location-pin">
                  <span>⌖</span>
                </div>

                <div className="vp-visit-location-caption">
                  <span>FIND US HERE</span>
                  <h3>Come Visit Us</h3>
                  <p>
                    We look forward to welcoming you.
                  </p>
                </div>
              </div>

              <div className="vp-visit-location-bottom">
                <div>
                  <span className="vp-visit-open-dot" />
                  <span>Visit our paint store</span>
                </div>

                {s.maps_url && (
                  <a
                    href={s.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="vp-visit-directions"
                  >
                    Get Directions <span>↗</span>
                  </a>
                )}
              </div>

            </div>
          </div>

          {/* Bottom Message */}
          <div className="vp-visit-bottom">
            <span className="vp-visit-bottom-line" />

            <p>
              Every beautiful home begins with the right colour.
            </p>

            <span className="vp-visit-bottom-line" />
          </div>

        </div>
      </section>
    </>
  );
}
