// Single source for every WhatsApp link. The number comes from admin settings (default 919655846582).
export const DEFAULT_WA_NUMBER = "919655846582";

export function normaliseNumber(n) {
  const d = String(n || "").replace(/\D/g, "");
  if (d.length === 10) return "91" + d;
  return d.length >= 11 ? d : DEFAULT_WA_NUMBER;
}
export function waUrl(number, message) {
  return `https://wa.me/${normaliseNumber(number)}?text=${encodeURIComponent(message)}`;
}
export function openWhatsApp(number, message) {
  window.open(waUrl(number, message), "_blank", "noopener,noreferrer");
}
const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
const line = (label, v) => (v ? `${label}: ${v}\n` : "");

export const GENERAL_MESSAGE = "Vanakkam Vaanavil Paints!\n\nI found your website and would like to know more about your paint products and services.\n\nPlease contact me.\n\nThank you.";

export function orderMessage({ name, phone, items, address, notes }) {
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  let m = "Vanakkam Vaanavil Paints!\n\nI would like to place an order.\n\n" + line("Customer Name", name) + line("Phone", phone) + "\n";
  items.forEach((i, idx) => {
    m += (items.length > 1 ? `Item ${idx + 1}\n` : "") + `Product: ${i.productName}\nPack Size: ${i.label}\nQuantity: ${i.quantity}\nPrice per Pack: ${inr(i.price)}\n`;
    m += items.length > 1 ? `Subtotal: ${inr(i.price * i.quantity)}\n\n` : `Total Amount: ${inr(i.price * i.quantity)}\n\n`;
  });
  if (items.length > 1) m += `Total Amount: ${inr(total)}\n\n`;
  m += line("Delivery Address", address) + (address ? "\n" : "") + line("Additional Notes", notes) + (notes ? "\n" : "");
  return m + "Please confirm product availability and order booking.\n\nThank you.";
}
export function productMessage({ name, label, price, url }) {
  if (!label) return `Vanakkam Vaanavil Paints!\n\nI would like to enquire about this paint product.\n\nProduct Name: ${name}\n\nProduct Link: ${url}\n\nPlease share more details about this product, pack sizes and availability.\n\nThank you.`;
  return `Vanakkam Vaanavil Paints!\n\nI would like to enquire about this paint product.\n\nProduct Name: ${name}\nPack Size: ${label}\nPrice: ${inr(price)}\n\nProduct Link: ${url}\n\nPlease share more details about this product and its availability.\n\nThank you.`;
}
export function serviceMessage(f) {
  return "Vanakkam Vaanavil Paints!\n\nI would like to enquire about your painting services.\n\n" + line("Customer Name", f.name) + line("Phone", f.phone) + "\n" +
    line("Service Type", f.service_type) + line("House Type", f.house_type) + (f.area_sqft ? `Approximate Area: ${f.area_sqft} sq.ft\n` : "") +
    line("Location", f.location) + line("Preferred Date", f.preferred_date) + "\n" + (f.message ? `Additional Details: ${f.message}\n\n` : "") +
    "Please contact me regarding the painting service.\n\nThank you.";
}
export { inr };
