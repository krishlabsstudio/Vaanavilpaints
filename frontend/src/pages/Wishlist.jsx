import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLang, L } from "../components/shared";
import { inr } from "../whatsapp";

const WISHLIST_KEY = "vaanavil_wishlist";

function getWishlist() {
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
  } catch {
    return [];
  }
}

export function Wishlist() {
  const lang = useLang();
  const [items, setItems] = useState(getWishlist);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
  }, [items]);

  const removeItem = (id) => {
    setItems((current) =>
      current.filter((item) => String(item.id) !== String(id))
    );
  };

  const clearWishlist = () => {
    setItems([]);
  };

  return (
    <div className="container s vp-wishlist-page">

      {/* Breadcrumb */}
      <div className="vp-wishlist-breadcrumb">
        <Link to={L(lang, "")}>Home</Link>
        <span>/</span>
        <span>My Wishlist</span>
      </div>

      {/* Heading */}
      <div className="vp-wishlist-heading">
        <div>
          <span className="vp-wishlist-eyebrow">
            VAANAVIL PAINTS
          </span>

          <h1>
            My Wishlist <span>♡</span>
          </h1>

          <p>
            Your favourite paints and colours, all in one place.
          </p>
        </div>

        {items.length > 0 && (
          <button
            className="vp-wishlist-clear"
            onClick={clearWishlist}
          >
            Clear Wishlist
          </button>
        )}
      </div>

      {/* Empty Wishlist */}
      {items.length === 0 ? (
        <div className="vp-wishlist-empty">
          <div className="vp-wishlist-empty-heart">♡</div>

          <h2>Your wishlist is waiting!</h2>

          <p>
            Save your favourite paints and beautiful colours
            here to find them easily later.
          </p>

          <Link
            to={L(lang, "/products")}
            className="vp-wishlist-shop-btn"
          >
            Explore Paints
          </Link>
        </div>
      ) : (
        <>
          <div className="vp-wishlist-count">
            {items.length} {items.length === 1 ? "item" : "items"} saved
          </div>

          <div className="vp-wishlist-grid">
            {items.map((item) => (
              <div
                className="vp-wishlist-card"
                key={item.id}
              >
                <div className="vp-wishlist-image">
                  <Link
                    to={L(lang, `/products/${item.slug || item.id}`)}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="vp-wishlist-no-image">
                        🎨
                      </div>
                    )}
                  </Link>

                  <button
                    className="vp-wishlist-remove"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.name} from wishlist`}
                    title="Remove from Wishlist"
                  >
                    ♥
                  </button>
                </div>

                <div className="vp-wishlist-product-info">
                  <h3>{item.name}</h3>

                  {item.pack_label && (
                    <p className="vp-wishlist-pack">
                      {item.pack_label}
                    </p>
                  )}

                  <div className="vp-wishlist-product-bottom">
                    <strong>
                      {item.price != null ? inr(item.price) : ""}
                    </strong>

                    <Link
                      to={L(lang, `/products/${item.slug || item.id}`)}
                      className="vp-wishlist-view-btn"
                    >
                      View Product
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}