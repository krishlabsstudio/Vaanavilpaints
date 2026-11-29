import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLang, useT, L, Crumbs, WhatsAppButton } from "../components/shared";
import { useCart, useAuth } from "../store";
import { useSeo } from "../seo";
import { inr, orderMessage } from "../whatsapp";

export default function Checkout() {
  const lang = useLang();
  const t = useT();
  const c = useCart();
  const auth = useAuth();
  const nav = useNavigate();

  // Buy Now item இருந்தால் அதை மட்டும் checkout-ல் பயன்படுத்தும்.
  // இல்லையென்றால் normal cart products பயன்படுத்தும்.
  const isBuyNow = Boolean(c.buyNowItem);
  const orderItems = isBuyNow ? [c.buyNowItem] : c.items;

  const orderTotal = orderItems.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );

  const [f, setF] = useState({
    name: auth.name || "",
    phone: "",
    address: "",
    notes: ""
  });

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [showAddAddress, setShowAddAddress] = useState(false);

  const [newAddress, setNewAddress] = useState({
    name: auth.name || "",
    phone: "",
    address: "",
    city: "",
    pincode: "",
    is_default: false
  });

  const [addressBusy, setAddressBusy] = useState(false);

  const [st, setSt] = useState({
    busy: false,
    err: "",
    done: null
  });

  useSeo({
    lang,
    path: "/checkout",
    title: "Checkout | Vaanavil Paints",
    noindex: true,
    translated: false
  });

  // Login compulsory
  useEffect(() => {
    if (!auth.token) {
      nav(L(lang, "/login"), {
        replace: true,
        state: { from: L(lang, "/checkout") }
      });
    }
  }, [auth.token, lang, nav]);

  // Load saved addresses from account
  useEffect(() => {
    if (!auth.token) return;

    api.get("/api/account/addresses", auth.token)
      .then((data) => {
        setAddresses(data);

        if (data.length > 0) {
          const defaultAddress =
            data.find((a) => a.is_default) || data[0];

          setSelectedAddress(String(defaultAddress.id));

          setF((prev) => ({
            ...prev,
            name: defaultAddress.name,
            phone: defaultAddress.phone,
            address: [
              defaultAddress.address,
              defaultAddress.city,
              defaultAddress.pincode
            ].filter(Boolean).join(", ")
          }));
        } else {
          setShowAddAddress(true);
        }
      })
      .catch((e) => {
        setSt((prev) => ({
          ...prev,
          err: e.message
        }));
      });
  }, [auth.token]);

  const set = (key) => (e) => {
    setF((prev) => ({
      ...prev,
      [key]: e.target.value
    }));
  };

  const setNew = (key) => (e) => {
    const value =
      key === "is_default" ? e.target.checked : e.target.value;

    setNewAddress((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const selectAddress = (address) => {
    setSelectedAddress(String(address.id));

    setF((prev) => ({
      ...prev,
      name: address.name,
      phone: address.phone,
      address: [
        address.address,
        address.city,
        address.pincode
      ].filter(Boolean).join(", ")
    }));
  };

  // Save new address to account
  const saveAddress = async (e) => {
    e.preventDefault();

    setAddressBusy(true);
    setSt((prev) => ({ ...prev, err: "" }));

    try {
      const saved = await api.post(
        "/api/account/addresses",
        newAddress,
        auth.token
      );

      setAddresses((prev) => [saved, ...prev]);
      selectAddress(saved);

      setShowAddAddress(false);

      setNewAddress({
        name: auth.name || "",
        phone: "",
        address: "",
        city: "",
        pincode: "",
        is_default: false
      });
    } catch (e) {
      setSt((prev) => ({
        ...prev,
        err: e.message
      }));
    } finally {
      setAddressBusy(false);
    }
  };

  const waItems = orderItems.map((i) => ({
    productName: i.productName,
    label: i.label,
    price: i.price,
    quantity: i.quantity,
    colourName: i.colourName || "",
    shadeCode: i.shadeCode || "",
    colourHex: i.colourHex || ""
  }));

  const submit = async (e) => {
    e.preventDefault();

    if (!auth.token) {
      nav(L(lang, "/login"), {
        state: { from: L(lang, "/checkout") }
      });
      return;
    }

    if (!orderItems.length) {
      setSt({
        busy: false,
        err: "Your cart is empty.",
        done: null
      });
      return;
    }

    if (!selectedAddress) {
      setSt({
        busy: false,
        err: "Please select or add a delivery address.",
        done: null
      });
      return;
    }

    setSt({
      busy: true,
      err: "",
      done: null
    });

    try {
      const r = await api.post(
        "/api/orders",
        {
          ...f,
          items: orderItems.map((i) => ({
            variant_id: i.variantId,
            quantity: i.quantity,
            colour_name: i.colourName || "",
            shade_code: i.shadeCode || "",
            colour_hex: i.colourHex || ""
          }))
        },
        auth.token
      );

      // Buy Now என்றால் Buy Now item மட்டும் clear செய்யும்.
      // Normal checkout என்றால் Cart மட்டும் clear செய்யும்.
      if (isBuyNow) {
        c.clearBuyNow();
      } else {
        c.clear();
      }

      setSt({
        busy: false,
        err: "",
        done: r
      });
    } catch (e) {
      setSt({
        busy: false,
        err: e.message,
        done: null
      });
    }
  };

  if (!auth.token) {
    return (
      <div className="container s">
        <h1>Login required</h1>
        <p>Please login to continue checkout.</p>
        <Link className="btn" to={L(lang, "/login")}>
          Login
        </Link>
      </div>
    );
  }

  if (st.done) {
    return (
      <div className="container s">
        <h1>Order received</h1>

        <div className="msg ok" role="status">
          Your order has been saved.
          Order number: <strong>{st.done.order_number}</strong>
          {" "}· Total {inr(st.done.total)}.
        </div>

        <p>
          Vaanavil Paints will contact you on {f.phone} to confirm
          availability and delivery. This is not a payment; no online
          payment is taken on this website.
        </p>

        <Link className="btn" to={L(lang, "/products")}>
          Continue shopping
        </Link>
      </div>
    );
  }

  if (!orderItems.length) {
    return (
      <div className="container s">
        <h1>Checkout</h1>
        <p>
          Your cart is empty.
          <Link to={L(lang, "/products")}> Browse products</Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <Crumbs
        lang={lang}
        items={[
          { name: t("home"), path: "" },
          { name: t("cart"), path: "/cart" },
          { name: "Checkout", path: "/checkout" }
        ]}
      />

      <section className="s" style={{ paddingTop: 0 }}>
        <div className="container two">

          <form className="form" onSubmit={submit}>
            <h1>Checkout</h1>

            <h2>Delivery address</h2>

            {addresses.length > 0 && (
              <div className="address-list">
                {addresses.map((address) => (
                  <label
                    key={address.id}
                    className="address-card"
                    style={{
                      display: "block",
                      border: "1px solid #ddd",
                      borderRadius: 10,
                      padding: 14,
                      marginBottom: 12
                    }}
                  >
                    <input
                      type="radio"
                      name="deliveryAddress"
                      checked={selectedAddress === String(address.id)}
                      onChange={() => selectAddress(address)}
                    />

                    <strong style={{ marginLeft: 8 }}>
                      {address.name}
                    </strong>

                    {address.is_default && (
                      <span className="muted"> · Default</span>
                    )}

                    <p>{address.phone}</p>

                    <p>
                      {address.address}
                      {address.city ? `, ${address.city}` : ""}
                      {address.pincode ? ` - ${address.pincode}` : ""}
                    </p>
                  </label>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn"
              onClick={() => setShowAddAddress((prev) => !prev)}
            >
              {showAddAddress ? "Cancel" : "+ Add New Address"}
            </button>

            {showAddAddress && (
              <div style={{ marginTop: 18 }}>
                <h3>Add new address</h3>

                <label>
                  Name
                  <input
                    required
                    minLength={2}
                    value={newAddress.name}
                    onChange={setNew("name")}
                  />
                </label>

                <label>
                  Phone
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    value={newAddress.phone}
                    onChange={setNew("phone")}
                  />
                </label>

                <label>
                  Address
                  <textarea
                    required
                    minLength={5}
                    value={newAddress.address}
                    onChange={setNew("address")}
                  />
                </label>

                <label>
                  City
                  <input
                    required
                    value={newAddress.city}
                    onChange={setNew("city")}
                  />
                </label>

                <label>
                  PIN Code
                  <input
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={newAddress.pincode}
                    onChange={setNew("pincode")}
                  />
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={newAddress.is_default}
                    onChange={setNew("is_default")}
                  />
                  {" "}Set as default address
                </label>

                <button
                  type="button"
                  className="btn"
                  disabled={addressBusy}
                  onClick={(e) => {
                    const form = e.currentTarget.closest(".form");

                    if (form) {
                      const inputs = form.querySelectorAll(
                        "input[required], textarea[required]"
                      );

                      for (const input of inputs) {
                        if (!input.checkValidity()) {
                          input.reportValidity();
                          return;
                        }
                      }
                    }

                    saveAddress({
                      preventDefault: () => {}
                    });
                  }}
                >
                  {addressBusy ? "Saving address…" : "Save address"}
                </button>
              </div>
            )}

            <label>
              Notes (optional)
              <textarea
                value={f.notes}
                onChange={set("notes")}
              />
            </label>

            {st.err && (
              <div className="msg" role="alert">
                {st.err}
              </div>
            )}

            <button
              className="btn"
              disabled={st.busy || !selectedAddress}
            >
              {st.busy ? "Placing order…" : "Place order"}
            </button>

            <WhatsAppButton
              message={orderMessage({ ...f, items: waItems })}
              onBefore={() => {
                if (!f.name || !f.phone || !f.address) {
                  setSt({
                    busy: false,
                    err: "Select or add a delivery address first.",
                    done: null
                  });
                  return false;
                }
              }}
            >
              WhatsApp order booking
            </WhatsAppButton>

            <p className="note">
              “Place order” saves your order on our server. WhatsApp opens
              a message for you to review and send yourself; it is not an
              order until Vaanavil Paints confirms it.
            </p>
          </form>

          <div>
            <h2>Order summary</h2>

            {isBuyNow && (
              <p className="muted">Buy Now – Single product order</p>
            )}

            <table className="t">
              <tbody>
                {orderItems.map((i) => (
                  <tr key={i.variantId}>
                    <td>
                      {i.productName}
                      <br />

                      <span className="muted">
                        {i.label} × {i.quantity}
                      </span>

                      {i.colourName && (
                        <>
                          <br />
                          <span className="muted">
                            Colour: {i.colourName}
                          </span>
                        </>
                      )}

                      {i.shadeCode && (
                        <>
                          <br />
                          <span className="muted">
                            Shade Code: {i.shadeCode}
                          </span>
                        </>
                      )}

                      {i.colourHex && (
                        <>
                          <br />
                          <span className="muted">
                            Hex: {i.colourHex}
                          </span>
                        </>
                      )}
                    </td>

                    <td>{inr(i.price * i.quantity)}</td>
                  </tr>
                ))}

                <tr>
                  <th>Total</th>
                  <th>{inr(orderTotal)}</th>
                </tr>
              </tbody>
            </table>
          </div>

        </div>
      </section>
    </>
  );
}