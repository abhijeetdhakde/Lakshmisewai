#!/usr/bin/env python3
"""
Lakshmi Sevai - copy live stock from your Google Sheet into data/products.json, then rebuild.

Why: the Google Merchant Center feed and the product pages (Schema.org data) are generated from
data/products.json. When the Inventory tab says a size is out of stock (or back in stock), run
this so the feed and the pages say the same thing as the sheet.

Usage (from the project folder):
    python3 tools/sync_inventory.py            # update products.json and rebuild the site files
    python3 tools/sync_inventory.py --dry-run  # only show what would change

Needs the order endpoint (orderEndpoint in js/config.js) to be set up. Standard library only.
After it runs, upload the changed files (data/products.json, product/, feed/, sitemap.xml) to GitHub.
"""
import json, os, re, shutil, subprocess, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
DRY = "--dry-run" in sys.argv


def load_config():
    src = open("js/config.js", encoding="utf-8").read()
    txt = "\n".join(l for l in src.splitlines() if not l.strip().startswith("//"))
    txt = txt[txt.index("{"): txt.rindex("}") + 1]
    return json.loads(re.sub(r",(\s*[}\]])", r"\1", txt))


def main():
    url = (load_config().get("orderEndpoint") or "").strip()
    if not url:
        sys.exit("orderEndpoint is empty in js/config.js - nothing to sync from.")
    full = url + ("&" if "?" in url else "?") + "action=inventory"
    try:
        with urllib.request.urlopen(urllib.request.Request(full, headers={"User-Agent": "lakshmi-sevai-sync"}), timeout=30) as r:
            data = json.loads(r.read().decode("utf-8"))
    except (urllib.error.URLError, ValueError) as e:
        sys.exit(f"Could not read the inventory from your sheet: {e}")
    if not data.get("ok"):
        sys.exit("The sheet replied with an error: " + str(data.get("error")))
    items = data.get("items") or {}
    if not items:
        sys.exit("The Inventory tab is empty or missing. See README: 'Inventory and orders in Google Sheets'.")

    catalog = json.load(open("data/products.json", encoding="utf-8"))
    changes, unknown = [], set(items)
    for p in catalog["products"]:
        for v in p["variants"]:
            row = items.get(v["sku"])
            unknown.discard(v["sku"])
            if not row:
                continue
            new = row.get("availability")
            if new in ("in_stock", "out_of_stock", "preorder") and new != v.get("availability"):
                changes.append(f'{v["sku"]}  {p["name"]} {v["size"]}:  {v.get("availability")}  ->  {new}')
                v["availability"] = new
    for sku in sorted(unknown):
        print(f"  note: SKU {sku} is in the sheet but not in products.json (ignored)")
    if not changes:
        print("Already in sync - no availability changes.")
        return
    print("Changes:")
    for c in changes:
        print("  " + c)
    if DRY:
        print("(dry run - nothing written)")
        return
    shutil.copyfile("data/products.json", "data/products.json.bak")
    with open("data/products.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("Saved data/products.json (backup: data/products.json.bak). Rebuilding...")
    subprocess.check_call([sys.executable, os.path.join("tools", "build.py")])
    print("\nNow upload the changed files to GitHub: data/products.json, product/, feed/, sitemap.xml")


if __name__ == "__main__":
    main()
