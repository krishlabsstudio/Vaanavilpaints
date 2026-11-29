import { fmtDate, fmtMoney } from "./ui";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hexOk = (h) => /^#?[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h || "");

/** Printable invoice built only from real order data (no invented tax/GST). */
export function invoiceHtml(d) {
  const { order: o, customer: c, payment: p, company: co, items } = d;
  const loc = [c.city, c.district, c.state].filter(Boolean).join(", ") + (c.pincode ? (c.city || c.district || c.state ? " - " : "PIN ") + c.pincode : "");
  const rows = items.map((it, i) => `<tr><td>${i + 1}</td><td><b>${esc(it.product_name)}</b>${it.category ? `<div class="m">${esc(it.category)}</div>` : ""}${(it.colour_name || it.shade_code) ? `<div class="m"><i class="sw" style="background:${hexOk(it.colour_hex) ? esc(it.colour_hex.startsWith("#") ? it.colour_hex : "#" + it.colour_hex) : "#fff"}"></i>Colour: ${esc(it.colour_name || "—")}${it.shade_code ? " (Shade " + esc(it.shade_code) + ")" : ""}</div>` : ""}</td><td>${esc(it.pack_label || "—")}</td><td class="r">${it.quantity}</td><td class="r">${fmtMoney(it.unit_price)}</td><td class="r"><b>${fmtMoney(it.subtotal)}</b></td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(o.order_number)}</title><style>
@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:13px/1.5 "Segoe UI",system-ui,Arial,sans-serif;color:#2a1a20;margin:0}
.hd{background:#64152f;color:#fff;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #d6ae55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hd h1{margin:0;font:700 22px Georgia,serif}.hd small{color:#ecd9a5}.hd .r{text-align:right}.hd .r b{font-size:24px;color:#d6ae55;display:block;letter-spacing:1px}
.g{display:flex;justify-content:space-between;gap:24px;margin:18px 0}.g>div{flex:1}h4{margin:0 0 4px;font-size:10px;letter-spacing:1.2px;color:#7b6a70;text-transform:uppercase}
table{width:100%;border-collapse:collapse;margin-top:6px}th{background:#64152f;color:#fff;text-align:left;font-size:10.5px;letter-spacing:.6px;padding:8px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
td{padding:9px 8px;border-bottom:1px solid #eadfe2;vertical-align:top}.r{text-align:right}.m{color:#7b6a70;font-size:11.5px}.sw{display:inline-block;width:11px;height:11px;border:1px solid #999;border-radius:50%;margin-right:5px;vertical-align:-1px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.tot{margin-left:auto;width:290px;margin-top:14px}.tot div{display:flex;justify-content:space-between;padding:3px 0;color:#7b6a70}.tot .t{background:#fbf3dc;border:1px solid #d6ae55;border-radius:8px;padding:8px 12px;color:#64152f;font-weight:800;font-size:15px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.ft{margin-top:26px;border-top:1px solid #eadfe2;padding-top:8px;text-align:center;color:#7b6a70;font-size:11px}tr{page-break-inside:avoid}
</style></head><body>
<div class="hd"><div><h1>${esc(co.business_name || "Vaanavil Paints")}</h1><small>Paint products &amp; home painting</small></div><div class="r"><b>INVOICE</b>${esc(o.order_number)}</div></div>
<div class="g"><div><h4>From</h4>${esc(co.address)}<br>${[co.phone_primary, co.phone_company].filter(Boolean).map(esc).join(", ")}${co.email ? "<br>" + esc(co.email) : ""}</div>
<div><h4>Bill to</h4><b>${esc(c.name)}</b><br>${c.phone ? "Phone: " + esc(c.phone) + "<br>" : ""}${c.email ? "Email: " + esc(c.email) + "<br>" : ""}${esc(c.address).replace(/\n/g, "<br>")}${loc ? "<br>" + esc(loc) : ""}</div>
<div><h4>Invoice details</h4>Order date: <b>${esc(fmtDate(o.created_at))}</b><br>Order status: <b>${esc(o.status)}</b>${p.status ? "<br>Payment status: <b>" + esc(p.status) + "</b>" : ""}${p.method ? "<br>Payment method: <b>" + esc(p.method) + "</b>" : ""}${p.reference ? "<br>Payment ref: <b>" + esc(p.reference) + "</b>" : ""}</div></div>
<table><thead><tr><th>#</th><th>ITEM</th><th>PACK</th><th class="r">QTY</th><th class="r">UNIT PRICE</th><th class="r">AMOUNT</th></tr></thead><tbody>${rows}</tbody></table>
<div class="tot"><div><span>Subtotal</span><span>${fmtMoney(d.subtotal)}</span></div>${Math.abs(d.other_charges) >= 0.005 ? `<div><span>Other charges</span><span>${fmtMoney(d.other_charges)}</span></div>` : ""}<div class="t"><span>TOTAL</span><span>${fmtMoney(d.total)}</span></div></div>
${o.notes ? `<h4 style="margin-top:18px">Customer notes</h4><div>${esc(o.notes)}</div>` : ""}
<div class="ft">Thank you for choosing ${esc(co.business_name || "Vaanavil Paints")}. This is a computer-generated invoice.</div></body></html>`;
}

export function printInvoice(d) {
  const f = document.createElement("iframe");
  f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(f);
  const w = f.contentWindow; w.document.open(); w.document.write(invoiceHtml(d)); w.document.close();
  let done = false;
  const go = () => { if (done) return; done = true; try { w.focus(); w.print(); } finally { setTimeout(() => f.remove(), 1500); } };
  f.onload = go; setTimeout(go, 400);
}

export async function downloadInvoicePdf(A, id, number) {
  const blob = await A.blob(`/api/admin/orders/${id}/invoice.pdf`);
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `invoice-${String(number).replace(/[^\w-]/g, "")}.pdf`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
