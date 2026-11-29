import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLang, L } from "../components/shared";
import { useAuth } from "../store";
import { useSeo } from "../seo";
import { inr } from "../whatsapp";

export function Account() {
const lang = useLang();
const auth = useAuth();
const nav = useNavigate();

useSeo({
lang,
path: "/account",
title: "My Account | Vaanavil Paints",
noindex: true,
translated: false
});

const [orders, setOrders] = useState(null);
const [addresses, setAddresses] = useState(null);
const [addressErr, setAddressErr] = useState("");
const [err, setErr] = useState("");
const [active, setActive] = useState("overview");

useEffect(() => {
  if (!auth.token) {
    nav(L(lang, "/login"), {
      replace: true,
      state: { from: L(lang, "/account") }
    });
    return;
  }

  let cancelled = false;

  // Load orders
  api.get("/api/account/orders", auth.token)
    .then((data) => {
      if (!cancelled) setOrders(data);
    })
    .catch((e) => {
      if (cancelled) return;

      if (e.status === 401) {
        auth.logout();
        nav(L(lang, "/login"));
      } else {
        setErr(e.message);
      }
    });

  // Load saved addresses
  api.get("/api/account/addresses", auth.token)
    .then((data) => {
      if (!cancelled) {
        setAddresses(Array.isArray(data) ? data : []);
      }
    })
    .catch((e) => {
      if (!cancelled) {
        setAddresses([]);
        setAddressErr(e.message);
      }
    });

  return () => {
    cancelled = true;
  };
}, [auth.token]);

const logout = () => {
auth.logout();
nav(L(lang, ""));
};

const menu = [
{ id: "overview", icon: "⌂", label: "Dashboard" },
{ id: "profile", icon: "♙", label: "My Profile" },
{ id: "orders", icon: "▤", label: "My Orders" },
{ id: "wishlist", icon: "♡", label: "My Wishlist" },
{ id: "addresses", icon: "⌖", label: "Saved Addresses" },
{ id: "colours", icon: "◉", label: "My Colour Ideas" }
];

const totalOrders = orders?.length || 0;

const orderCount = (status) =>
orders?.filter(
(o) => String(o.status || "").toLowerCase() === status
).length || 0;

return (
<div className="vp-account">
<div className="vp-account-container">

    <div className="vp-breadcrumb">
      <Link to={L(lang, "")}>Home</Link>
      <span> / </span>
      <span>My Account</span>
    </div>

    <div className="vp-welcome">
      <div>
        <span className="vp-welcome-label">
          VAANAVIL PAINTS · MY ACCOUNT
        </span>

        <h1>
          Welcome back, {auth.name || "Customer"}!
        </h1>

        <p>
          Your home, your colours, your style.
          Manage your orders and discover beautiful colours.
        </p>
      </div>

      <div className="vp-welcome-decoration">V</div>
    </div>

    <div className="vp-account-layout">

      <aside className="vp-sidebar">

        <div className="vp-user-card">
          <div className="vp-avatar">
            {(auth.name || "U").charAt(0).toUpperCase()}
          </div>

          <div>
            <small>Hello,</small>
            <h3>{auth.name || "Customer"}</h3>
          </div>
        </div>

        <div className="vp-menu-title">
          ACCOUNT MENU
        </div>

        <nav className="vp-account-menu">
          {menu.map((item) => (
            <button
              key={item.id}
              className={
                active === item.id ? "active" : ""
              }
              onClick={() => setActive(item.id)}
            >
              <span className="vp-menu-icon">
                {item.icon}
              </span>

              <span>{item.label}</span>

              <span className="vp-menu-arrow">›</span>
            </button>
          ))}
        </nav>

        <button className="vp-logout" onClick={logout}>
          <span>↪</span> Log Out
        </button>

      </aside>

      <main className="vp-account-main">

        {active === "overview" && (
          <>
            <div className="vp-section-heading">
              <div>
                <h2>My Dashboard</h2>
                <p>Here’s an overview of your account.</p>
              </div>
            </div>

            <div className="vp-stats-grid">

              <div className="vp-stat-card">
                <div className="vp-stat-icon gold">▤</div>
                <div>
                  <span>Total Orders</span>
                  <strong>
                    {orders === null ? "—" : totalOrders}
                  </strong>
                </div>
              </div>

              <div className="vp-stat-card">
                <div className="vp-stat-icon burgundy">♡</div>
                <div>
                  <span>Wishlist</span>
                  <strong>0</strong>
                </div>
              </div>

              <div className="vp-stat-card">
                <div className="vp-stat-icon green">✓</div>
                <div>
                  <span>Delivered</span>
                  <strong>
                    {orders === null
                      ? "—"
                      : orderCount("delivered")}
                  </strong>
                </div>
              </div>

            </div>

            <div className="vp-content-card">
              <div className="vp-card-heading">
                <div>
                  <h3>Recent Orders</h3>
                  <p>Track your latest paint purchases.</p>
                </div>

                <button
                  className="vp-text-button"
                  onClick={() => setActive("orders")}
                >
                  View All →
                </button>
              </div>

              {err && <div className="msg">{err}</div>}

              {orders === null ? (
                <div className="vp-loading">
                  Loading your orders...
                </div>
              ) : orders.length === 0 ? (
                <div className="vp-empty">
                  <div className="vp-empty-icon">🛍️</div>

                  <h3>
                    Your colour journey starts here!
                  </h3>

                  <p>
                    You haven’t placed any orders yet.
                    Explore our paints and find your perfect shade.
                  </p>

                  <Link
                    className="vp-primary-button"
                    to={L(lang, "/products")}
                  >
                    Explore Paints
                  </Link>
                </div>
              ) : (
                <div className="vp-orders-list">
                  {orders.slice(0, 3).map((o) => (
                    <div
                      className="vp-order-item"
                      key={o.id}
                    >
                      <div className="vp-order-symbol">▤</div>

                      <div className="vp-order-details">
                        <strong>{o.order_number}</strong>

                        <span>
                          {new Date(
                            o.created_at
                          ).toLocaleDateString("en-IN")}
                        </span>

                        <small>
                          {o.items
                            .map(
                              (i) =>
                                `${i.product_name} × ${i.quantity}`
                            )
                            .join(", ")}
                        </small>
                      </div>

                      <div className="vp-order-right">
                        <strong>{inr(o.total)}</strong>
                        <span className="vp-order-status">
                          {o.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="vp-promo-card">
              <div>
                <span>MAKE YOUR HOME BEAUTIFUL</span>

                <h3>
                  Find the perfect colour for every corner.
                </h3>

                <p>
                  Explore inspiring colour combinations for your home.
                </p>

                <Link to={L(lang, "/colour-combinations")}>
                  Explore Colour Ideas →
                </Link>
              </div>

              <div className="vp-colour-dots">
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
          </>
        )}

        {active === "profile" && (
          <div className="vp-content-card">
            <div className="vp-section-heading">
              <div>
                <h2>My Profile</h2>
                <p>Your account information.</p>
              </div>
            </div>

            <div className="vp-profile-info">
              <div className="vp-profile-avatar">
                {(auth.name || "U").charAt(0).toUpperCase()}
              </div>

              <div>
                <span>Full Name</span>
                <h3>{auth.name || "Customer"}</h3>
              </div>
            </div>

            <div className="vp-info-note">
              Your profile information is linked to your Vaanavil Paints account.
            </div>
          </div>
        )}

        {active === "orders" && (
          <div className="vp-content-card">
            <div className="vp-section-heading">
              <div>
                <h2>My Orders</h2>
                <p>All your orders in one place.</p>
              </div>
            </div>

            {err && <div className="msg">{err}</div>}

            {orders === null ? (
              <div className="vp-loading">
                Loading orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="vp-empty">
                <div className="vp-empty-icon">🛍️</div>
                <h3>No orders yet</h3>
                <p>Your paint orders will appear here.</p>

                <Link
                  className="vp-primary-button"
                  to={L(lang, "/products")}
                >
                  Shop Now
                </Link>
              </div>
            ) : (
              <div className="vp-orders-list">
                {orders.map((o) => (
                  <div
                    className="vp-order-item"
                    key={o.id}
                  >
                    <div className="vp-order-symbol">▤</div>

                    <div className="vp-order-details">
                      <strong>{o.order_number}</strong>

                      <span>
                        {new Date(
                          o.created_at
                        ).toLocaleDateString("en-IN")}
                      </span>

                      <small>
                        {o.items
                          .map(
                            (i) =>
                              `${i.product_name} (${i.pack_label}) × ${i.quantity}`
                          )
                          .join(", ")}
                      </small>
                    </div>

                    <div className="vp-order-right">
                      <strong>{inr(o.total)}</strong>
                      <span className="vp-order-status">
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {active === "addresses" && (
  <div className="vp-content-card">

    <div className="vp-section-heading">
      <div>
        <h2>Saved Addresses</h2>
        <p>Manage your delivery addresses.</p>
      </div>

      <Link
        className="vp-primary-button"
        to={L(lang, "/checkout")}
      >
        + Add Address
      </Link>
    </div>

    {addressErr && (
      <div className="msg" role="alert">
        {addressErr}
      </div>
    )}

    {addresses === null ? (
      <div className="vp-loading">
        Loading saved addresses...
      </div>
    ) : addresses.length === 0 ? (
      <div className="vp-empty">

        <div className="vp-empty-icon">⌖</div>

        <h3>No saved addresses</h3>

        <p>
          You haven't saved any delivery addresses yet.
          Add an address during checkout.
        </p>

        <Link
          className="vp-primary-button"
          to={L(lang, "/checkout")}
        >
          Add Your First Address
        </Link>

      </div>
    ) : (
      <div className="vp-address-list">

        {addresses.map((address) => (
          <div
            key={address.id}
            className="vp-content-card"
            style={{
              marginBottom: 14,
              border: "1px solid #e5e5e5",
              borderRadius: 12,
              padding: 20
            }}
          >

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap"
              }}
            >

              <h3>{address.name}</h3>

              {address.is_default && (
                <span
                  style={{
                    background: "#f5e8c8",
                    color: "#805b16",
                    padding: "5px 12px",
                    borderRadius: 20,
                    fontSize: 12
                  }}
                >
                  Default Address
                </span>
              )}

            </div>

            <p>
              <strong>Phone:</strong> {address.phone}
            </p>

            <p>
              <strong>Address:</strong> {address.address}
            </p>

            <p>
              <strong>City:</strong> {address.city}
            </p>

            <p>
              <strong>PIN Code:</strong> {address.pincode}
            </p>

          </div>
        ))}

      </div>
    )}

  </div>
)}

      </main>
    </div>
  </div>
</div>

);
}