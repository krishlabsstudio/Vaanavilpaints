"""Dependency-free invoice PDF generator (admin only). Uses the built-in PDF Helvetica fonts, so no
extra packages are required. Non-Latin text (e.g. Tamil) cannot be drawn with core fonts and is shown
as '?'; the browser-printed invoice supports every script."""
from datetime import timedelta

_REG = dict(zip(" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~", [
    278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
    667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,
    556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584]))
_BLD = dict(zip(" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~", [
    278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,
    722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,
    556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]))

W, H, M = 595.0, 842.0, 40.0
BURG, GOLD, INK, MUTE, LINE = (0.39, 0.08, 0.18), (0.84, 0.68, 0.33), (0.13, 0.08, 0.10), (0.45, 0.40, 0.42), (0.88, 0.84, 0.85)

def _clean(s):
    return str("" if s is None else s).replace("\u20b9", "Rs.").replace("\r", " ").replace("\n", " ").encode("cp1252", "replace").decode("cp1252")

def tw(s, size, bold=False):
    t = _BLD if bold else _REG
    return sum(t.get(c, 556) for c in _clean(s)) * size / 1000.0

def wrap(s, size, width, bold=False):
    out = []
    for para in str("" if s is None else s).replace("\r", "").split("\n"):
        line = ""
        for word in para.split(" "):
            cand = (line + " " + word).strip()
            if tw(cand, size, bold) <= width or not line:
                line = cand
            else:
                out.append(line); line = word
        out.append(line)
    return [l for l in out if l != ""] or [""]

def inr(x):
    x = float(x or 0); neg = x < 0; x = abs(x)
    whole, frac = f"{x:.2f}".split(".")
    if len(whole) > 3:
        head, tail = whole[:-3], whole[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:]); head = head[:-2]
        if head: parts.insert(0, head)
        whole = ",".join(parts + [tail])
    return ("-" if neg else "") + f"Rs. {whole}.{frac}"

def _ist(dt):
    return (dt + timedelta(hours=5, minutes=30)).strftime("%d %b %Y, %I:%M %p IST") if dt else ""

def _hex(h):
    h = (h or "").lstrip("#")
    if len(h) in (6, 8):
        try: return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        except ValueError: return None
    return None

class _Doc:
    def __init__(self): self.pages = []; self.new_page()
    def new_page(self): self.pages.append([]); self.y = M
    @property
    def c(self): return self.pages[-1]
    def _col(self, rgb, stroke=False): return "%.3f %.3f %.3f %s" % (*rgb, "RG" if stroke else "rg")
    def rect(self, x, ytop, w, h, fill=None, stroke=None):
        if fill: self.c.append(self._col(fill))
        if stroke: self.c.append(self._col(stroke, True))
        self.c.append("%.2f %.2f %.2f %.2f re %s" % (x, H - ytop - h, w, h, "B" if fill and stroke else "f" if fill else "S"))
    def line(self, x1, ytop, x2, rgb=LINE, width=0.6):
        self.c.append(self._col(rgb, True)); self.c.append("%.2f w %.2f %.2f m %.2f %.2f l S" % (width, x1, H - ytop, x2, H - ytop))
    def text(self, x, ybase, s, size=10, bold=False, rgb=INK, align="l"):
        s = _clean(s)
        if align == "r": x -= tw(s, size, bold)
        elif align == "c": x -= tw(s, size, bold) / 2
        s = s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        self.c.append(self._col(rgb)); self.c.append("BT /%s %.1f Tf %.2f %.2f Td (%s) Tj ET" % ("F2" if bold else "F1", size, x, H - ybase, s))
    def render(self):
        objs = []
        n = len(self.pages)
        objs.append(b"<< /Type /Catalog /Pages 2 0 R >>")
        objs.append(("<< /Type /Pages /Kids [%s] /Count %d >>" % (" ".join("%d 0 R" % (5 + 2 * i) for i in range(n)), n)).encode())
        for name in ("Helvetica", "Helvetica-Bold"):
            objs.append(("<< /Type /Font /Subtype /Type1 /BaseFont /%s /Encoding /WinAnsiEncoding >>" % name).encode())
        for i, p in enumerate(self.pages):
            pg = 5 + 2 * i
            objs.append(("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents %d 0 R >>" % (pg + 1)).encode())
            body = "\n".join(p).encode("cp1252", "replace")
            objs.append(b"<< /Length %d >>\nstream\n" % len(body) + body + b"\nendstream")
        out = bytearray(b"%PDF-1.4\n"); offs = []
        for i, o in enumerate(objs, 1):
            offs.append(len(out)); out += b"%d 0 obj\n" % i + o + b"\nendobj\n"
        x = len(out)
        out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objs) + 1)
        for o in offs: out += b"%010d 00000 n \n" % o
        out += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF" % (len(objs) + 1, x)
        return bytes(out)

def build_invoice_pdf(d):
    """d: dict from admin._order_full (order, customer, items, payment, company, subtotal, other_charges, total)."""
    doc = _Doc(); co = d["company"]; o = d["order"]; cu = d["customer"]; pay = d["payment"]
    def header():
        doc.rect(0, 0, W, 78, fill=BURG); doc.rect(0, 78, W, 3, fill=GOLD)
        doc.text(M, 40, co.get("business_name") or "Vaanavil Paints", 20, True, (1, 1, 1))
        doc.text(M, 58, "Paint products & home painting", 9, False, (0.93, 0.85, 0.65))
        doc.text(W - M, 38, "INVOICE", 22, True, GOLD, "r"); doc.text(W - M, 56, o["order_number"], 10, True, (1, 1, 1), "r")
        doc.y = 104
    header()
    # company + meta
    y = doc.y; doc.text(M, y, "FROM", 8, True, MUTE)
    y += 14
    for l in wrap(co.get("address") or "", 9, 230):
        doc.text(M, y, l, 9); y += 12
    for l in [("Phone: " + ", ".join(x for x in (co.get("phone_primary"), co.get("phone_company")) if x)) if (co.get("phone_primary") or co.get("phone_company")) else "",
              ("Email: " + co["email"]) if co.get("email") else ""]:
        if l: doc.text(M, y, l, 9); y += 12
    left_end = y
    rx = W - M; y = doc.y
    rows = [("Invoice date", _ist(d["generated_at"])), ("Order date", _ist(o["created_at"])), ("Order status", o["status"])]
    if pay.get("status"): rows.append(("Payment status", pay["status"]))
    if pay.get("method"): rows.append(("Payment method", pay["method"]))
    if pay.get("reference"): rows.append(("Payment ref.", pay["reference"]))
    for k, v in rows:
        doc.text(rx - 170, y, k, 9, False, MUTE); doc.text(rx, y, v, 9, True, INK, "r"); y += 14
    doc.y = max(left_end, y) + 14
    doc.line(M, doc.y, W - M); doc.y += 18
    # bill to
    doc.text(M, doc.y, "BILL TO", 8, True, MUTE); y = doc.y + 15
    doc.text(M, y, cu["name"], 11, True); y += 14
    for l in [cu.get("phone") and "Phone: " + cu["phone"], cu.get("email") and "Email: " + cu["email"]]:
        if l: doc.text(M, y, l, 9); y += 12
    for l in wrap(cu.get("address") or "", 9, 300):
        doc.text(M, y, l, 9); y += 12
    loc = ", ".join(x for x in (cu.get("city"), cu.get("district"), cu.get("state")) if x)
    if cu.get("pincode"): loc = (loc + " - " if loc else "PIN ") + cu["pincode"]
    if loc: doc.text(M, y, loc, 9); y += 12
    doc.y = y + 12
    # table
    cols = {"n": M + 8, "name": M + 30, "pack": 330, "qty": 395, "unit": 470, "amt": W - M - 8}
    def thead():
        doc.rect(M, doc.y, W - 2 * M, 22, fill=BURG)
        by = doc.y + 15
        doc.text(cols["n"], by, "#", 8.5, True, (1, 1, 1)); doc.text(cols["name"], by, "ITEM", 8.5, True, (1, 1, 1))
        doc.text(cols["pack"], by, "PACK", 8.5, True, (1, 1, 1)); doc.text(cols["qty"], by, "QTY", 8.5, True, (1, 1, 1), "r")
        doc.text(cols["unit"], by, "UNIT PRICE", 8.5, True, (1, 1, 1), "r"); doc.text(cols["amt"], by, "AMOUNT", 8.5, True, (1, 1, 1), "r")
        doc.y += 22
    thead()
    for i, it in enumerate(d["items"], 1):
        name_lines = wrap(it["product_name"] or "Product", 10, 285 - 30, True)
        colour = ""
        if it.get("colour_name") or it.get("shade_code"):
            colour = "Colour: " + (it.get("colour_name") or "") + (f" (Shade {it['shade_code']})" if it.get("shade_code") else "")
        h = 10 + 13 * len(name_lines) + (13 if colour else 0) + 4
        if doc.y + h > H - 150:
            doc.new_page(); header(); thead()
        top = doc.y; by = top + 15
        doc.text(cols["n"], by, str(i), 9, False, MUTE)
        for l in name_lines:
            doc.text(cols["name"], by, l, 10, True); by += 13
        if colour:
            sw = _hex(it.get("colour_hex"))
            x0 = cols["name"]
            if sw: doc.rect(x0, by - 8, 9, 9, fill=sw, stroke=LINE); x0 += 13
            doc.text(x0, by, colour, 8.5, False, MUTE)
        mid = top + 15
        doc.text(cols["pack"], mid, it.get("pack_label") or "-", 9)
        doc.text(cols["qty"], mid, str(it["quantity"] or 0), 9, False, INK, "r")
        doc.text(cols["unit"], mid, inr(it["unit_price"]), 9, False, INK, "r")
        doc.text(cols["amt"], mid, inr(it["subtotal"]), 9, True, INK, "r")
        doc.y = top + h; doc.line(M, doc.y, W - M)
    # totals
    if doc.y + 110 > H - 60:
        doc.new_page(); header()
    y = doc.y + 20; lx = 380
    doc.text(lx, y, "Subtotal", 10, False, MUTE); doc.text(W - M - 8, y, inr(d["subtotal"]), 10, False, INK, "r"); y += 16
    if abs(d["other_charges"]) >= 0.005:
        doc.text(lx, y, "Other charges", 10, False, MUTE); doc.text(W - M - 8, y, inr(d["other_charges"]), 10, False, INK, "r"); y += 16
    doc.rect(lx - 10, y - 4, W - M - lx + 10, 28, fill=(0.99, 0.96, 0.88), stroke=GOLD)
    doc.text(lx, y + 14, "TOTAL", 11, True, BURG); doc.text(W - M - 8, y + 14, inr(d["total"]), 12, True, BURG, "r")
    y += 46
    if o.get("notes"):
        doc.text(M, y, "CUSTOMER NOTES", 8, True, MUTE); y += 13
        for l in wrap(o["notes"], 9, W - 2 * M)[:6]:
            doc.text(M, y, l, 9); y += 12
    fy = H - 40
    doc.line(M, fy - 14, W - M)
    doc.text(W / 2, fy, "Thank you for choosing " + (co.get("business_name") or "Vaanavil Paints") + ". This is a computer-generated invoice.", 8.5, False, MUTE, "c")
    return doc.render()
