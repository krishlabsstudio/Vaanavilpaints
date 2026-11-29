import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { cached } from "./api";
import { DEFAULT_WA_NUMBER } from "./whatsapp";

const SettingsCtx = createContext({});
export const useSettings = () => useContext(SettingsCtx);

const FALLBACK = {
  business_name: "Vaanavil Paints",
  phone_primary: "9655846582",
  phone_company: "9566311481",
  email: "info.vaanavil@gmail.com",
  whatsapp_number: DEFAULT_WA_NUMBER,
  address: "Vaanavil Paints, Main Rd, Muthumalaipuram Road, Packialakshmipuram, Poolangulam, Tamil Nadu 627851, India",
  maps_url: "https://maps.app.goo.gl/GzAjSxBU96JJVmC79",
  favicon_url: "/favicon.ico",
  favicon_version: "1",
  otp_enabled: true
};

export function SettingsProvider({ children }) {
  const [s, setS] = useState(FALLBACK);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    cached("/api/public/settings")
      .then((d) => setS({ ...FALLBACK, ...d }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const l = document.getElementById("favicon");

    if (l && s.favicon_url) {
      l.href = s.favicon_url +
        (s.favicon_url.includes("?") ? "&" : "?") +
        "v=" + (s.favicon_version || 1);
    }

    const meta = (name, v) => {
      if (!v) return;

      let m = document.querySelector(`meta[name="${name}"]`);

      if (!m) {
        m = document.createElement("meta");
        m.name = name;
        document.head.appendChild(m);
      }

      m.content = v;
    };

    meta("google-site-verification", s.gsc_verification);
    meta("msvalidate.01", s.bing_verification);

    if (
      s.ga4_id &&
      /^G-[A-Z0-9]+$/.test(s.ga4_id) &&
      !document.getElementById("ga4")
    ) {
      const a = document.createElement("script");

      a.id = "ga4";
      a.async = true;
      a.src = `https://www.googletagmanager.com/gtag/js?id=${s.ga4_id}`;

      document.head.appendChild(a);

      window.dataLayer = window.dataLayer || [];

      window.gtag = function () {
        window.dataLayer.push(arguments);
      };

      window.gtag("js", new Date());
      window.gtag("config", s.ga4_id);
    }
  }, [s]);

  return (
    <SettingsCtx.Provider
      value={useMemo(() => ({ ...s, _ready: ready }), [s, ready])}
    >
      {children}
    </SettingsCtx.Provider>
  );
}

// ---------- cart ----------

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

const KEY = "vp_cart_v1";
const BUY_NOW_KEY = "vp_buy_now_v1";

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  });

  const [buyNowItem, setBuyNowItem] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(BUY_NOW_KEY)) || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // private mode
    }
  }, [items]);

  useEffect(() => {
    try {
      if (buyNowItem) {
        sessionStorage.setItem(BUY_NOW_KEY, JSON.stringify(buyNowItem));
      } else {
        sessionStorage.removeItem(BUY_NOW_KEY);
      }
    } catch {
      // private mode
    }
  }, [buyNowItem]);

  const add = useCallback((it) => setItems((c) => {
    const i = c.findIndex((x) => x.variantId === it.variantId);

    if (i >= 0) {
      const n = [...c];

      n[i] = {
        ...n[i],
        quantity: Math.min(100, n[i].quantity + it.quantity),
        price: it.price
      };

      return n;
    }

    return [...c, it];
  }), []);

  const setQty = useCallback((id, q) =>
    setItems((c) =>
      c.map((x) =>
        x.variantId === id
          ? { ...x, quantity: Math.max(1, Math.min(100, q)) }
          : x
      )
    ), []);

  const remove = useCallback((id) =>
    setItems((c) => c.filter((x) => x.variantId !== id)), []);

  const clear = useCallback(() => setItems([]), []);

  // Separate Buy Now checkout item
  const setBuyNow = useCallback((item) => {
    if (!item?.variantId) return;
    setBuyNowItem(item);
  }, []);

  const clearBuyNow = useCallback(() => {
    setBuyNowItem(null);
  }, []);

  const value = useMemo(() => ({
    items,
    add,
    setQty,
    remove,
    clear,
    count: items.reduce((s, i) => s + i.quantity, 0),
    total: items.reduce((s, i) => s + i.price * i.quantity, 0),

    buyNowItem,
    setBuyNow,
    clearBuyNow
  }), [
    items,
    add,
    setQty,
    remove,
    clear,
    buyNowItem,
    setBuyNow,
    clearBuyNow
  ]);

  return (
    <CartCtx.Provider value={value}>
      {children}
    </CartCtx.Provider>
  );
}

// ---------- wishlist ----------

const WishlistCtx = createContext(null);
export const useWishlist = () => useContext(WishlistCtx);

const WISHLIST_KEY = "vaanavil_wishlist";

function getSavedWishlist() {
  try {
    const data = JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(getSavedWishlist);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
    } catch {
      // private mode
    }
  }, [items]);

  const isWishlisted = useCallback((id) => {
    return items.some((item) => String(item.id) === String(id));
  }, [items]);

  const add = useCallback((product) => {
    if (!product?.id) return;

    setItems((current) => {
      const exists = current.some(
        (item) => String(item.id) === String(product.id)
      );

      if (exists) return current;

      return [...current, {
        id: product.id,
        slug: product.slug || "",
        name: product.name || "",
        image: product.image_url || product.image || "",
        price: product.price ?? null,
        pack_label: product.pack_label || "",
        added_at: new Date().toISOString()
      }];
    });
  }, []);

  const remove = useCallback((id) => {
    setItems((current) =>
      current.filter((item) => String(item.id) !== String(id))
    );
  }, []);

  const toggle = useCallback((product) => {
    if (!product?.id) return;

    setItems((current) => {
      const exists = current.some(
        (item) => String(item.id) === String(product.id)
      );

      if (exists) {
        return current.filter(
          (item) => String(item.id) !== String(product.id)
        );
      }

      return [...current, {
        id: product.id,
        slug: product.slug || "",
        name: product.name || "",
        image: product.image_url || product.image || "",
        price: product.price ?? null,
        pack_label: product.pack_label || "",
        added_at: new Date().toISOString()
      }];
    });
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const value = useMemo(() => ({
    items,
    count: items.length,
    add,
    remove,
    toggle,
    clear,
    isWishlisted
  }), [items, add, remove, toggle, clear, isWishlisted]);

  return (
    <WishlistCtx.Provider value={value}>
      {children}
    </WishlistCtx.Provider>
  );
}

// ---------- customer auth ----------

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    localStorage.getItem("vp_user_token") || ""
  );

  const [name, setName] = useState(() =>
    localStorage.getItem("vp_user_name") || ""
  );

  const login = (t, n) => {
    localStorage.setItem("vp_user_token", t);
    localStorage.setItem("vp_user_name", n || "");
    setToken(t);
    setName(n || "");
  };

  const logout = () => {
    localStorage.removeItem("vp_user_token");
    localStorage.removeItem("vp_user_name");
    setToken("");
    setName("");
  };

  return (
    <AuthCtx.Provider value={{ token, name, login, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}