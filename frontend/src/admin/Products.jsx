import Crud from "./Crud";

const SEO = [{ k: "seo_title", label: "SEO title" }, { k: "seo_description", label: "Meta description", type: "textarea" }];

// Admin product manager: search, category/status filters, image previews and pack-size variants.
export default function Products() {
  return <Crud title="Product" endpoint="products" urlPrefix="/products" thumb="image_url" hint="Pack sizes & prices are managed per product"
    serp={{ title: "seo_title", desc: "seo_description" }}
    blank={{ active: true, in_stock: true, featured: false, warranty_verified: false, classification: "", variants: [] }}
    searchKeys={["slug", "sku", "description"]}
    filters={[{ k: "category", label: "Category", options: "auto" }, { k: "active", label: "Visibility", options: [{ v: "true", l: "Visible" }, { v: "false", l: "Hidden" }] }, { k: "in_stock", label: "Stock", options: [{ v: "true", l: "In stock" }, { v: "false", l: "Out of stock" }] }]}
    cols={[
      { k: "name", label: "Product" }, { k: "category", label: "Category" }, { k: "classification", label: "Type" },
      { k: "variants", label: "Pack sizes & prices", fmt: (r) => (r.variants || []).length ? (r.variants || []).map((v) => `${v.label} ₹${Number(v.price).toLocaleString("en-IN")}`).join(" · ") : <span className="ax-mute">No packs</span> },
      { k: "in_stock", label: "Stock", badge: ["In stock", "Out"] }, { k: "active", label: "Status", badge: ["Visible", "Hidden"] },
    ]}
    fields={[
      { k: "name", label: "Name" }, { k: "slug", label: "Slug" },
      { k: "category_id", label: "Category", type: "select", optionsFrom: "categories", num: true },
      { k: "classification", label: "Classification", type: "select", options: ["interior", "exterior", "both", "primer"] },
      { k: "description", label: "Description", type: "textarea" },
      { k: "benefits", label: "Benefits (one per line, verified only)", type: "textarea" },
      { k: "usage_instructions", label: "Usage instructions (only if provided)", type: "textarea" },
      { k: "image_url", label: "Product image", type: "image" }, { k: "image_alt", label: "Image alt text" },
      { k: "warranty_text", label: "Warranty text" }, { k: "warranty_verified", label: "Warranty verified", type: "bool" },
      { k: "sku", label: "SKU" }, { k: "display_order", label: "Order", type: "number" },
      { k: "variants", label: "Pack sizes & prices", type: "variants" },
      { k: "in_stock", label: "In stock", type: "bool" }, { k: "active", label: "Visible on website", type: "bool" }, { k: "featured", label: "Featured", type: "bool" },
      ...SEO, { k: "canonical_url", label: "Canonical URL (optional)" },
    ]} />;
}
