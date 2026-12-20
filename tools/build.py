#!/usr/bin/env python3
"""
Lakshmi Sevai - static site builder (standard library only, Python 3.8+).

Run from the project folder:   python3 tools/build.py

What it does (safe to run as often as you like):
  1. Reads js/config.js and data/products.json
  2. Writes one static page per product size into product/  (needed for Google)
  3. Syncs the header and footer from index.html into every page
  4. Writes canonical / Open Graph tags and Organization schema into each page
  5. Writes sitemap.xml and robots.txt
  6. Writes the Google Merchant Center feeds: feed/merchant-feed.csv and .xml
  7. Fills the price list on products.html
  8. Prints a launch checklist of things still to fill in
"""
import csv, html, json, os, re, sys, datetime
from urllib.parse import quote, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
TODAY = datetime.date.today().isoformat()
WARN = []

# ------------------------------------------------------------------ load
def load_config():
    src = open("js/config.js", encoding="utf-8").read()
    lines = [l for l in src.splitlines() if not l.strip().startswith("//")]
    txt = "\n".join(lines)
    txt = txt[txt.index("{"): txt.rindex("}") + 1]
    txt = re.sub(r",(\s*[}\]])", r"\1", txt)
    return json.loads(txt)

CFG = load_config()
DATA = json.load(open("data/products.json", encoding="utf-8"))
BRAND = DATA.get("brand", "Lakshmi Sevai")
SITE = CFG["siteUrl"].rstrip("/")
SITE_PATH = urlparse(SITE).path.rstrip("/")
E = html.escape

def size_slug(size):
    return re.sub(r"[^a-z0-9]+", "", str(size).lower())

def variant_path(p, v):
    return f"product/{p['id']}-{size_slug(v['size'])}.html"

def abs_url(path):
    return SITE + "/" + path.lstrip("/") if path else SITE + "/"

def has_price(v):
    return isinstance(v.get("price"), (int, float)) and v["price"] > 0

AV_LD = {"in_stock": "InStock", "out_of_stock": "OutOfStock", "preorder": "PreOrder"}
AV_LABEL = {"in_stock": "In stock", "out_of_stock": "Out of stock", "preorder": "Pre-order"}
AV_FEED = {"in_stock": "in_stock", "out_of_stock": "out_of_stock", "preorder": "preorder"}

def money(n):
    return "\u20b9" + (f"{n:,.0f}" if float(n).is_integer() else f"{n:,.2f}")

def read(path):
    return open(path, encoding="utf-8").read()

def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)

# ------------------------------------------------------------------ layout sync
def block(text, name):
    m = re.search(rf"<!-- {name}:START -->.*?<!-- {name}:END -->", text, re.S)
    return m.group(0) if m else None

def replace_block(text, name, new):
    pat = re.compile(rf"<!-- {name}:START -->.*?<!-- {name}:END -->", re.S)
    return pat.sub(lambda _m: new, text, count=1)

def prefix_paths(fragment, prefix):
    """Make relative href/src values work from a sub-folder (product/)."""
    def fix(m):
        attr, val = m.group(1), m.group(2)
        if re.match(r"(https?:|//|#|mailto:|tel:|data:|\.\./|/)", val):
            return m.group(0)
        return f'{attr}="{prefix}{val}"'
    return re.sub(r'\b(href|src)="([^"]*)"', fix, fragment)

INDEX = read("index.html")
HEADER = block(INDEX, "HEADER")
FOOTER = block(INDEX, "FOOTER")
if not HEADER or not FOOTER:
    sys.exit("index.html is missing the HEADER/FOOTER marker comments.")

# ------------------------------------------------------------------ SEO block
def meta_of(text):
    t = re.search(r"<title>(.*?)</title>", text, re.S)
    d = re.search(r'<meta name="description" content="(.*?)"', text, re.S)
    return (t.group(1).strip() if t else BRAND), (d.group(1).strip() if d else "")

def seo_block(path, title, desc, image, kind="website", extra=""):
    url = abs_url("" if path == "index.html" else path)
    out = [
        "<!-- SEO:START -->",
        f'<link rel="canonical" href="{E(url)}">',
        f'<meta property="og:type" content="{kind}">',
        f'<meta property="og:site_name" content="{E(BRAND)}">',
        f'<meta property="og:title" content="{title}">',
        f'<meta property="og:description" content="{desc}">',
        f'<meta property="og:url" content="{E(url)}">',
        f'<meta property="og:image" content="{E(abs_url(image))}">',
        '<meta property="og:locale" content="en_IN">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{title}">',
        f'<meta name="twitter:description" content="{desc}">',
        f'<meta name="twitter:image" content="{E(abs_url(image))}">',
    ]
    if path == "index.html":
        if CFG.get("googleSiteVerification"):
            out.append(f'<meta name="google-site-verification" content="{E(CFG["googleSiteVerification"])}">')
        else:
            out.append('<!-- Google Search Console: set googleSiteVerification in js/config.js and re-run build.py -->')
        org = {
            "@context": "https://schema.org", "@type": "Organization", "name": BRAND, "url": abs_url(""),
            "logo": abs_url("assets/icon.png"), "telephone": "+" + CFG["whatsappNumber"],
            "address": {"@type": "PostalAddress", "addressLocality": "Bhadugaon, Harda", "addressRegion": "Madhya Pradesh", "addressCountry": "IN"},
            "areaServed": "IN",
        }
        if CFG.get("fullAddress"):
            org["address"]["streetAddress"] = CFG["fullAddress"]
        if CFG.get("pinCode"):
            org["address"]["postalCode"] = CFG["pinCode"]
        if CFG.get("email"):
            org["email"] = CFG["email"]
        site = {"@context": "https://schema.org", "@type": "WebSite", "name": BRAND, "url": abs_url("")}
        out.append(f'<script type="application/ld+json">{json.dumps(org, ensure_ascii=False)}</script>')
        out.append(f'<script type="application/ld+json">{json.dumps(site, ensure_ascii=False)}</script>')
    if extra:
        out.append(extra)
    out.append("<!-- SEO:END -->")
    return "\n".join(out)

# ------------------------------------------------------------------ product pages
def product_page(p, v):
    path = variant_path(p, v)
    name = f"{p['name']} {v['size']}"
    title = f"{name} - Buy Online | {BRAND}"
    desc = f"{p['name']} {v['size']} by {BRAND}. {p['shortDescription']} Ingredients: {p['ingredients']}"
    desc = desc[:300]
    img_url = abs_url(p["image"])
    avail = AV_LABEL.get(v.get("availability"), "In stock")
    priced = has_price(v)

    ld = {
        "@context": "https://schema.org", "@type": "Product", "name": name, "image": [img_url],
        "description": p["description"], "sku": v["sku"], "brand": {"@type": "Brand", "name": BRAND},
        "category": p["category"], "url": abs_url(path),
        "weight": {"@type": "QuantitativeValue", "value": v["weightGrams"], "unitCode": "GRM"},
    }
    if v.get("gtin"): ld["gtin"] = str(v["gtin"])
    if v.get("mpn"): ld["mpn"] = str(v["mpn"])
    if priced:
        ld["offers"] = {
            "@type": "Offer", "url": abs_url(path), "priceCurrency": "INR", "price": f"{v['price']:.2f}",
            "availability": "https://schema.org/" + AV_LD.get(v.get("availability"), "InStock"),
            "itemCondition": "https://schema.org/NewCondition",
            "seller": {"@type": "Organization", "name": BRAND},
        }
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": abs_url("")},
        {"@type": "ListItem", "position": 2, "name": "Shop", "item": abs_url("products.html")},
        {"@type": "ListItem", "position": 3, "name": name, "item": abs_url(path)}]}
    extra = (f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n'
             f'<script type="application/ld+json">{json.dumps(crumbs, ensure_ascii=False)}</script>')

    sizes = "".join(
        f'<li><a class="size-chip" data-sku="{E(x["sku"])}" data-size="{E(x["size"])}" href="{p["id"]}-{size_slug(x["size"])}.html"' + (' aria-current="true"' if x is v else "") + f'>{E(x["size"])}' + (f' <span class="chip-price">&middot; {money(x["price"])}</span>' if isinstance(x.get("price"), (int, float)) else "") + '</a></li>'
        for x in p["variants"])
    price_html = (f'<span class="price">{money(v["price"])}</span>' if priced
                  else '<span class="price none">Price on request</span>')
    can_buy = priced and v.get("availability") != "out_of_stock"
    dis = "" if can_buy else " disabled"
    enquiry = f"Hello Lakshmi Sevai, I would like to enquire about {name} (SKU {v['sku']}). {abs_url(path)}"
    wa_link = f"https://wa.me/{CFG['whatsappNumber']}?text={quote(enquiry)}"
    wa_icon = re.search(r'<svg class="icon".*?</svg>', HEADER.split("header-wa")[1], re.S).group(0)

    body = f'''
<div class="container">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a> / <a href="../products.html">Shop</a> / <a href="../products.html?category={quote(p["category"])}">{E(p["category"])}</a> / {E(name)}</nav>
  <div class="pd-grid" id="product-main" data-sku="{E(v["sku"])}">
    <div class="pd-media"><img src="../{E(p["image"])}" alt="{E(p.get("imageAlt") or p["name"])}" width="800" height="800" fetchpriority="high"></div>
    <div class="pd-info">
      <span class="tag">{E(p["category"])}</span>
      <h1>{E(name)}</h1>
      {f'<p lang="hi" class="muted">{E(p["hindiName"])}</p>' if p.get("hindiName") else ""}
      <p data-live="price">{price_html}</p>
      <p data-live="avail"><span class="avail {"in" if v.get("availability")=="in_stock" else ("out" if v.get("availability")=="out_of_stock" else "pre")}">{avail}</span></p>
      <ul class="sizes" aria-label="Pack size">{sizes}</ul>
      <p></p>
      <p>{E(p["description"])}</p>
      <div class="btn-row" style="align-items:center"><div class="qty"><button type="button" data-qty-minus aria-label="Decrease quantity">&minus;</button><input id="qty" type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-qty-plus aria-label="Increase quantity">+</button></div></div>
      <p></p>
      <div class="btn-row">
        <button class="btn" data-add-to-cart data-sku="{E(v["sku"])}"{dis}><span data-i18n="btn.add">Add to Cart</span></button>
        <button class="btn outline" data-add-to-cart data-buy-now data-sku="{E(v["sku"])}"{dis}><span data-i18n="btn.buy">Buy Now</span></button>
        <a class="btn wa" target="_blank" rel="noopener" href="{E(wa_link)}">{wa_icon}<span data-i18n="btn.enquire">WhatsApp Enquiry</span></a>
      </div>
      <p class="muted order-note" style="font-size:.9rem">After placing your order, please send us a message on WhatsApp so we can confirm it.</p>
      <table class="spec"><tbody>
        <tr><th>SKU</th><td>{E(v["sku"])}</td></tr>
        <tr><th>Category</th><td>{E(p["category"])}</td></tr>
        <tr><th>Net weight</th><td>{E(v["size"])}</td></tr>
        <tr><th>Ingredients</th><td>{E(p["ingredients"])}</td></tr>
        <tr><th>Packaging</th><td>{E(p["packaging"])} Net weight {E(v["size"])}.</td></tr>
        <tr><th>Brand</th><td>{E(BRAND)}</td></tr>
        <tr><th>Availability</th><td data-live="avail-text">{avail}</td></tr>
        <tr><th>Sold by</th><td>{E(BRAND)}, Bhadugaon, Harda, Madhya Pradesh, India</td></tr>
      </tbody></table>
      <p class="muted" style="font-size:.9rem">See <a href="../shipping-policy.html">Shipping &amp; Delivery</a> and <a href="../return-policy.html">Returns &amp; Refunds</a>. Payment options (shown at checkout): Cash on Delivery where offered, Cash on Collection, and manual UPI.</p>
    </div>
  </div>
</div>'''
    js = "\n".join(f'<script src="../js/{s}.js" defer></script>' for s in ["config", "main", "products", "cart"])
    seo = seo_block(path, E(title), E(desc), p["image"], kind="product", extra=extra)
    page = f'''<!DOCTYPE html>
<html lang="en" data-base="../">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="theme-color" content="#D97706">
<link rel="icon" href="../assets/icon.png" type="image/png">
<link rel="stylesheet" href="../css/style.css">
{seo}
</head>
<body>
{prefix_paths(HEADER, "../")}
<main id="main">{body}
</main>
{prefix_paths(FOOTER, "../")}
{js}
</body>
</html>
'''
    write(path, page)
    return path

# ------------------------------------------------------------------ run
def main():
    # 1. product pages
    for f in os.listdir("product") if os.path.isdir("product") else []:
        if f.endswith(".html"):
            os.remove(os.path.join("product", f))
    os.makedirs("product", exist_ok=True)
    variant_rows = []
    seen_sku = set()
    for p in DATA["products"]:
        for v in p["variants"]:
            if v["sku"] in seen_sku:
                WARN.append(f"Duplicate SKU {v['sku']} - every size needs a unique SKU.")
            seen_sku.add(v["sku"])
            path = product_page(p, v)
            variant_rows.append((p, v, path))
    print(f"  product pages: {len(variant_rows)}")

    # 2. root pages: sync header/footer, SEO block, base tag, price list
    root_pages = sorted(f for f in os.listdir(".") if f.endswith(".html"))
    for f in root_pages:
        t = read(f)
        if f != "index.html":
            t = replace_block(t, "HEADER", HEADER)
            t = replace_block(t, "FOOTER", FOOTER)
        if "<!-- BASE:START -->" in t:
            t = replace_block(t, "BASE", f'<!-- BASE:START --><base href="{SITE}/"><!-- BASE:END -->')
        title, desc = meta_of(t)
        if 'name="robots" content="noindex' in t:
            t = replace_block(t, "SEO", "<!-- SEO:START -->\n<!-- SEO:END -->")
        else:
            t = replace_block(t, "SEO", seo_block(f, title, desc, "assets/hero.jpg", extra=_keep_extra(t)))
        if f == "products.html":
            t = replace_block(t, "CATALOG", catalog_table(variant_rows))
        write(f, t)

    # 3. sitemap + robots
    public = [f for f in root_pages if 'name="robots" content="noindex' not in read(f)]
    urls = []
    for f in public:
        urls.append((abs_url("" if f == "index.html" else f), "1.0" if f == "index.html" else "0.7"))
    for p, v, path in variant_rows:
        urls.append((abs_url(path), "0.8"))
    sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, pr in urls:
        sm.append(f"  <url><loc>{E(u)}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>")
    sm.append("</urlset>\n")
    write("sitemap.xml", "\n".join(sm))
    robots = ["User-agent: *", "Allow: /", f"Disallow: {SITE_PATH}/cart.html", f"Disallow: {SITE_PATH}/checkout.html",
              f"Disallow: {SITE_PATH}/product.html", "", f"Sitemap: {SITE}/sitemap.xml", ""]
    write("robots.txt", "\n".join(robots))

    # 4. Merchant feeds
    write_feeds(variant_rows)
    write_inventory_seed(variant_rows)
    checklist(variant_rows)

def _keep_extra(t):
    """Keep page-specific JSON-LD (e.g. FAQ) that lives outside the SEO block."""
    return ""

def catalog_table(rows):
    out = ['<!-- CATALOG:START -->', '<div class="table-wrap"><table class="price-table"><thead><tr><th>Product</th><th>Pack size</th><th>SKU</th><th>Price (INR)</th><th>Availability</th></tr></thead><tbody>']
    for p, v, path in rows:
        price = money(v["price"]) if has_price(v) else "Price on request"
        out.append(f'<tr><td><a href="{path}">{E(p["name"])}</a></td><td>{E(v["size"])}</td><td>{E(v["sku"])}</td><td>{price}</td><td>{AV_LABEL.get(v.get("availability"), "In stock")}</td></tr>')
    out.append("</tbody></table></div>\n  <!-- CATALOG:END -->")
    return "\n".join(out)

# ------------------------------------------------------------------ Merchant feed
def feed_shipping():
    s = CFG.get("shipping") or {}
    if isinstance(s.get("flatRate"), (int, float)):
        return f"IN:::{s['flatRate']:.2f} INR"
    return ""

FEED_FIELDS = ["id", "title", "description", "link", "image_link", "availability", "price", "condition", "brand",
               "gtin", "mpn", "identifier_exists", "shipping", "item_group_id", "google_product_category", "product_type"]

def feed_rows(rows):
    out = []
    for p, v, path in rows:
        if not has_price(v):
            continue
        r = {
            "id": v["sku"],
            "title": f"{BRAND} {p['name']} Vermicelli {v['size']}"[:150],
            "description": f"{p['description']} Ingredients: {p['ingredients']} Net weight: {v['size']}."[:5000],
            "link": abs_url(path), "image_link": abs_url(p["image"]),
            "availability": AV_FEED.get(v.get("availability"), "in_stock"),
            "price": f"{v['price']:.2f} INR", "condition": "new", "brand": BRAND,
            "gtin": str(v.get("gtin", "") or ""), "mpn": str(v.get("mpn", "") or ""),
            "shipping": feed_shipping(), "item_group_id": p["id"],
            "google_product_category": "Food, Beverages & Tobacco > Food Items > Pasta & Noodles",
            "product_type": f"Vermicelli > {p['category']}",
        }
        r["identifier_exists"] = "" if (r["gtin"] or r["mpn"]) else "no"
        out.append(r)
    return out

def write_feeds(rows):
    fr = feed_rows(rows)
    os.makedirs("feed", exist_ok=True)
    with open("feed/merchant-feed.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FEED_FIELDS)
        w.writeheader()
        w.writerows(fr)
    x = ['<?xml version="1.0" encoding="UTF-8"?>', '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">', "<channel>",
         f"<title>{E(BRAND)}</title>", f"<link>{E(abs_url(''))}</link>", f"<description>{E(BRAND)} product feed</description>"]
    for r in fr:
        x.append("<item>")
        for k in FEED_FIELDS:
            if r[k] == "":
                continue
            if k == "shipping":
                price = r[k].split(":")[-1]
                x.append(f"<g:shipping><g:country>IN</g:country><g:price>{E(price)}</g:price></g:shipping>")
            else:
                x.append(f"<g:{k}>{E(str(r[k]))}</g:{k}>")
        x.append("</item>")
    x += ["</channel>", "</rss>", ""]
    write("feed/merchant-feed.xml", "\n".join(x))
    print(f"  merchant feed rows: {len(fr)} (sizes without a price are left out)")

def write_inventory_seed(rows):
    """CSV to import into the 'Inventory' tab of your Google Sheet (see README)."""
    os.makedirs("docs", exist_ok=True)
    with open("docs/inventory-seed.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["SKU", "Product", "Size", "Availability", "Stock qty", "Last updated"])
        for p, v, _ in rows:
            w.writerow([v["sku"], p["name"], v["size"], v.get("availability", "in_stock"), "", ""])
    print(f"  inventory seed: docs/inventory-seed.csv ({len(rows)} rows)")

# ------------------------------------------------------------------ launch checklist
def checklist(rows):
    todo = []
    if "YOUR-USERNAME" in SITE:
        todo.append("js/config.js: set siteUrl to your real website address (canonical URLs, sitemap and feed use it).")
    n_unpriced = sum(1 for _, v, _ in rows if not has_price(v))
    if n_unpriced:
        todo.append(f"data/products.json: {n_unpriced} pack size(s) have no price yet - customers cannot buy them online and they are left out of the Merchant feed.")
    ph = [p["id"] for p in DATA["products"] if p.get("imageIsPlaceholder", True)]
    if ph:
        todo.append("Product photos still placeholders: " + ", ".join(ph) + ". Replace the files in assets/products/ with real photos, then set imageIsPlaceholder to false.")
    if not CFG.get("orderEndpoint"):
        todo.append("js/config.js: orderEndpoint is empty - checkout cannot submit orders yet (WhatsApp handoff only). Merchant Center needs a working checkout. See README.")
    if CFG["payments"]["upi"].get("enabled") and not CFG["payments"]["upi"].get("upiId"):
        todo.append("js/config.js: UPI is enabled but upiId is empty - customers are told details will be shared after ordering.")
    if CFG["payments"].get("cashOnDelivery"):
        todo.append("js/config.js: Cash on Delivery is switched ON. Turn it off if you do not offer it.")
    if not (CFG["shipping"].get("flatRate") is not None):
        todo.append("js/config.js: no shipping rate set - the cart says 'To be confirmed' and the feed has no shipping value (set shipping in Merchant Center instead).")
    if not CFG.get("fullAddress"):
        todo.append("js/config.js: fullAddress / pinCode are empty (Merchant Center and customers need a complete business address).")
    if not CFG["registrations"].get("udyam") and not CFG["registrations"].get("fssai"):
        todo.append("js/config.js: add your verified Udyam and FSSAI numbers under registrations.")
    if not CFG.get("email"):
        todo.append("js/config.js: add a business email address if you have one (Merchant Center asks for contact details).")
    if not CFG.get("googleSiteVerification"):
        todo.append("js/config.js: googleSiteVerification is empty (needed to verify the site in Google Search Console).")
    if not CFG.get("analyticsId"):
        todo.append("js/config.js: analyticsId is empty (Google Analytics is off). Optional.")
    marks = {}
    for f in sorted(os.listdir(".")):
        if f.endswith(".html"):
            n = read(f).count('class="edit-me"')
            if n:
                marks[f] = n
    if marks:
        todo.append("Highlighted [EDIT: ...] placeholders to complete: " + ", ".join(f"{f} ({n})" for f, n in marks.items()))
    todo += WARN
    print("\nLaunch checklist" + (" - all clear!" if not todo else f" - {len(todo)} item(s):"))
    for t in todo:
        print("  [ ] " + t)

if __name__ == "__main__":
    print("Building Lakshmi Sevai site...")
    main()
    print("Done.")
