/* Lakshmi Sevai - product data, cards, listing and dynamic product page */
(function () {
  'use strict';
  var LS = window.LS;
  var AV = {
    in_stock: { label: 'In stock', cls: 'in', ld: 'InStock' },
    out_of_stock: { label: 'Out of stock', cls: 'out', ld: 'OutOfStock' },
    preorder: { label: 'Pre-order', cls: 'pre', ld: 'PreOrder' }
  };
  LS.AV = AV;
  var cache = null;

  LS.sizeSlug = function (size) { return String(size).toLowerCase().replace(/[^a-z0-9]+/g, ''); };
  LS.variantUrl = function (p, v) { return 'product/' + p.id + '-' + LS.sizeSlug(v.size) + '.html'; };

  LS.loadProducts = function () {
    if (cache) return cache;
    cache = fetch(LS.base + 'data/products.json').then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      d.bySku = {};
      d.products.forEach(function (p) {
        p.variants.forEach(function (v) { v.product = p; d.bySku[v.sku] = v; });
      });
      return d;
    });
    return cache;
  };
  /* Live stock from the Google Sheet "Inventory" tab (through the same Apps Script URL as orders).
     Never blocks or breaks the site: if it is slow or fails, products.json values are used. */
  var invCache = null;
  LS.loadInventory = function (data) {
    if (invCache) return invCache;
    var url = LS.cfg && LS.cfg.orderEndpoint;
    if (!url || LS.cfg.inventorySync === false) { invCache = Promise.resolve(data); return invCache; }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 5000);
    invCache = fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 'action=inventory', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || j.ok !== true || !j.items) return data;
        Object.keys(j.items).forEach(function (sku) {
          var v = data.bySku[sku], it = j.items[sku];
          if (!v || !it) return;
          v.stock = typeof it.stock === 'number' ? it.stock : null;
          if (AV[it.availability]) v.availability = it.availability;
        });
        data.inventoryLive = true;
        return data;
      })
      .catch(function () { return data; })
      .then(function (d) { if (timer) clearTimeout(timer); return d; });
    return invCache;
  };
  /* highest quantity a customer may order for this size */
  LS.maxQty = function (v) { return v && typeof v.stock === 'number' ? Math.max(0, Math.min(99, v.stock)) : 99; };

  LS.showLoadError = function (el) {
    if (el) el.innerHTML = '<div class="notice err"><strong>Products could not be loaded.</strong>' +
      'If you opened this file directly from your computer, run a local server (see README) or use the live website. ' +
      '<a href="' + LS.waLink('Hello Lakshmi Sevai, I would like to order vermicelli.') + '">Order on WhatsApp</a></div>';
  };

  function hasPrice(v) { return typeof v.price === 'number' && v.price > 0; }
  function priceHtml(v) {
    return hasPrice(v) ? '<span class="price">' + LS.money(v.price) + '</span>' : '<span class="price none">Price on request</span>';
  }
  function availHtml(v) {
    var a = AV[v.availability] || AV.in_stock;
    var few = v.availability === 'in_stock' && typeof v.stock === 'number' && v.stock > 0 && v.stock <= 5 ? ' - only ' + v.stock + ' left' : '';
    return '<span class="avail ' + a.cls + '">' + a.label + few + '</span>';
  }
  function canBuy(v) { return hasPrice(v) && v.availability !== 'out_of_stock'; }
  LS.canBuy = canBuy;

  LS.enquiryText = function (p, v, url) {
    return 'Hello Lakshmi Sevai, I would like to enquire about ' + p.name + ' (' + v.size + ', SKU ' + v.sku + ').' +
      (url ? '\n' + url : '');
  };

  /* ---------- product card ---------- */
  function cardHtml(p) {
    var v = p.variants[0];
    var sizes = p.variants.map(function (x, i) {
      return '<li><button type="button" class="size-chip" data-size-sku="' + LS.esc(x.sku) + '" aria-pressed="' + (i === 0) + '">' + LS.esc(x.size) + '</button></li>';
    }).join('');
    return '<article class="card product-card" data-pid="' + LS.esc(p.id) + '" data-sku="' + LS.esc(v.sku) + '">' +
      '<a class="pimg" href="' + LS.base + LS.variantUrl(p, v) + '" data-role="link"><img src="' + LS.base + LS.esc(p.image) + '" alt="' + LS.esc(p.imageAlt || p.name) + '" loading="lazy" width="800" height="800"></a>' +
      '<div class="pbody"><span class="tag">' + LS.esc(p.category) + '</span>' +
      '<h3><a href="' + LS.base + LS.variantUrl(p, v) + '" data-role="link">' + LS.esc(p.name) + '</a></h3>' +
      (p.hindiName ? '<p class="hname" lang="hi">' + LS.esc(p.hindiName) + '</p>' : '') +
      '<p class="muted" style="margin:0;font-size:.92rem">' + LS.esc(p.shortDescription) + '</p>' +
      '<ul class="sizes" aria-label="Pack size">' + sizes + '</ul>' +
      '<div data-role="price">' + priceHtml(v) + '</div><div data-role="avail">' + availHtml(v) + '</div>' +
      '<div class="pactions">' +
      '<button class="btn sm" data-add-to-cart data-role="add" data-sku="' + LS.esc(v.sku) + '"' + (canBuy(v) ? '' : ' disabled') + '><span data-i18n="btn.add">Add to Cart</span></button>' +
      '<button class="btn sm outline" data-add-to-cart data-buy-now data-role="buy" data-sku="' + LS.esc(v.sku) + '"' + (canBuy(v) ? '' : ' disabled') + '><span data-i18n="btn.buy">Buy Now</span></button>' +
      '<a class="btn sm wa outline" data-role="wa" target="_blank" rel="noopener" href="' + LS.waLink(LS.enquiryText(p, v)) + '">' + LS.waIcon + '<span data-i18n="btn.enquire">WhatsApp Enquiry</span></a>' +
      '</div></div></article>';
  }

  function bindCards(root, data) {
    root.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-size-sku]');
      if (!chip) return;
      var card = chip.closest('.product-card');
      var v = data.bySku[chip.getAttribute('data-size-sku')];
      var p = v.product;
      card.setAttribute('data-sku', v.sku);
      card.querySelectorAll('[data-size-sku]').forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      card.querySelector('[data-role=price]').innerHTML = priceHtml(v);
      card.querySelector('[data-role=avail]').innerHTML = availHtml(v);
      card.querySelectorAll('[data-add-to-cart]').forEach(function (b) {
        b.setAttribute('data-sku', v.sku);
        if (canBuy(v)) b.removeAttribute('disabled'); else b.setAttribute('disabled', '');
      });
      card.querySelectorAll('[data-role=link]').forEach(function (a) { a.href = LS.base + LS.variantUrl(p, v); });
      card.querySelector('[data-role=wa]').href = LS.waLink(LS.enquiryText(p, v));
    });
  }

  function renderGrid(el, list, data) {
    el.innerHTML = list.map(cardHtml).join('');
    bindCards(el, data);
    if (LS.applyLang) LS.applyLang();
  }

  /* ---------- home + listing pages ---------- */
  function initHome(data) {
    var tiles = document.getElementById('collection-tiles');
    if (tiles) {
      tiles.innerHTML = data.products.map(function (p) {
        return '<a class="card cat-tile" href="' + LS.base + 'products.html?category=' + encodeURIComponent(p.category) + '">' +
          '<img src="' + LS.base + LS.esc(p.image) + '" alt="' + LS.esc(p.imageAlt || p.name) + '" loading="lazy" width="800" height="800">' +
          '<div class="t"><h3>' + LS.esc(p.name) + '</h3>' + (p.hindiName ? '<div class="muted" lang="hi">' + LS.esc(p.hindiName) + '</div>' : '') +
          '<span>Shop ' + LS.esc(p.name) + ' \u2192</span></div></a>';
      }).join('');
    }
    var best = document.getElementById('bestsellers');
    if (best) {
      var list = data.products.filter(function (p) { return p.bestseller; });
      if (!list.length) list = data.products.slice(0, 2);
      renderGrid(best, list, data);
    }
  }

  function initListing(data) {
    var grid = document.getElementById('product-grid');
    if (!grid) return;
    var filters = document.getElementById('category-filters');
    var cats = [];
    data.products.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
    var current = new URLSearchParams(location.search).get('category') || 'All';
    if (current !== 'All' && cats.indexOf(current) < 0) current = 'All';
    function draw() {
      var list = current === 'All' ? data.products : data.products.filter(function (p) { return p.category === current; });
      renderGrid(grid, list, data);
      if (filters) filters.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-cat') === current ? 'true' : 'false');
      });
    }
    if (filters) {
      filters.innerHTML = ['All'].concat(cats).map(function (c) {
        return '<button type="button" class="size-chip" data-cat="' + LS.esc(c) + '" aria-pressed="false">' + LS.esc(c) + '</button>';
      }).join('');
      filters.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cat]'); if (!b) return;
        current = b.getAttribute('data-cat');
        var u = new URL(location.href);
        if (current === 'All') u.searchParams.delete('category'); else u.searchParams.set('category', current);
        history.replaceState(null, '', u);
        draw();
      });
    }
    draw();
  }

  /* ---------- dynamic product page (product.html) ---------- */
  function initDetail(data) {
    var root = document.getElementById('product-detail');
    if (!root) return;
    var q = new URLSearchParams(location.search);
    var p = data.products.filter(function (x) { return x.id === q.get('id'); })[0] || data.products[0];
    var wanted = q.get('size');
    var v = p.variants.filter(function (x) { return wanted && LS.sizeSlug(x.size) === LS.sizeSlug(wanted); })[0] || p.variants[0];
    document.title = p.name + ' ' + v.size + ' | Lakshmi Sevai';
    var sizes = p.variants.map(function (x) {
      return '<li><a class="size-chip" href="?id=' + encodeURIComponent(p.id) + '&size=' + encodeURIComponent(LS.sizeSlug(x.size)) + '"' + (x.sku === v.sku ? ' aria-current="true"' : '') + '>' + LS.esc(x.size) + '</a></li>';
    }).join('');
    var a = AV[v.availability] || AV.in_stock;
    root.innerHTML =
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="products.html">Shop</a> / ' + LS.esc(p.name) + '</nav>' +
      '<div class="pd-grid"><div class="pd-media"><img src="' + LS.esc(p.image) + '" alt="' + LS.esc(p.imageAlt || p.name) + '" width="800" height="800"></div>' +
      '<div class="pd-info"><span class="tag">' + LS.esc(p.category) + '</span>' +
      '<h1>' + LS.esc(p.name) + ' ' + LS.esc(v.size) + '</h1>' + (p.hindiName ? '<p lang="hi" class="muted">' + LS.esc(p.hindiName) + '</p>' : '') +
      '<p>' + priceHtml(v) + '</p><p>' + availHtml(v) + '</p>' +
      '<ul class="sizes" aria-label="Pack size">' + sizes + '</ul><p></p>' +
      '<p>' + LS.esc(p.description) + '</p>' +
      '<div class="btn-row" style="align-items:center"><div class="qty"><button type="button" data-qty-minus aria-label="Decrease quantity">\u2212</button><input id="qty" type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-qty-plus aria-label="Increase quantity">+</button></div></div><p></p>' +
      '<div class="btn-row"><button class="btn" data-add-to-cart data-sku="' + LS.esc(v.sku) + '"' + (canBuy(v) ? '' : ' disabled') + '>Add to Cart</button>' +
      '<button class="btn outline" data-add-to-cart data-buy-now data-sku="' + LS.esc(v.sku) + '"' + (canBuy(v) ? '' : ' disabled') + '>Buy Now</button>' +
      '<a class="btn wa" target="_blank" rel="noopener" href="' + LS.waLink(LS.enquiryText(p, v, location.href)) + '">' + LS.waIcon + 'WhatsApp Enquiry</a></div>' +
      '<table class="spec"><tbody>' +
      '<tr><th>SKU</th><td>' + LS.esc(v.sku) + '</td></tr><tr><th>Category</th><td>' + LS.esc(p.category) + '</td></tr>' +
      '<tr><th>Net weight</th><td>' + LS.esc(v.size) + '</td></tr><tr><th>Ingredients</th><td>' + LS.esc(p.ingredients) + '</td></tr>' +
      '<tr><th>Packaging</th><td>' + LS.esc(p.packaging) + ' Net weight ' + LS.esc(v.size) + '.</td></tr>' +
      '<tr><th>Brand</th><td>' + LS.esc(data.brand) + '</td></tr><tr><th>Availability</th><td>' + a.label + '</td></tr></tbody></table>' +
      '<p class="muted" style="font-size:.9rem">See <a href="shipping-policy.html">Shipping &amp; Delivery</a> and <a href="return-policy.html">Returns &amp; Refunds</a>.</p>' +
      '</div></div>';
  }

  /* Static product pages (product/*.html) are generated by tools/build.py.
     Refresh price, stock and button state from data/products.json so the page
     is always correct, even if products.json changed after the last build. */
  function refreshStatic(data) {
    var root = document.getElementById('product-main');
    if (!root) return;
    var v = data.bySku[root.getAttribute('data-sku')];
    if (!v) return;
    var q = function (k) { return root.querySelector('[data-live="' + k + '"]'); };
    var el = q('price'); if (el) el.innerHTML = priceHtml(v);
    el = q('avail'); if (el) el.innerHTML = availHtml(v);
    el = q('avail-text'); if (el) el.textContent = (AV[v.availability] || AV.in_stock).label;
    // show every size's price on its chip, so customers can compare before clicking
    root.querySelectorAll('.size-chip[data-sku]').forEach(function (chip) {
      var x = data.bySku[chip.getAttribute('data-sku')];
      if (!x) return;
      var label = chip.getAttribute('data-size') || x.size;
      chip.textContent = label;
      if (typeof x.price === 'number') {
        var sp = document.createElement('span');
        sp.className = 'chip-price';
        sp.textContent = ' \u00B7 ' + LS.money(x.price);
        chip.appendChild(sp);
      }
    });
    root.querySelectorAll('[data-add-to-cart]').forEach(function (b) {
      if (canBuy(v)) b.removeAttribute('disabled'); else b.setAttribute('disabled', '');
    });
    var qty = document.getElementById('qty');
    if (qty) qty.max = Math.max(1, LS.maxQty(v));
    // keep the Schema.org Product data consistent with the live stock
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (sc) {
      try {
        var j = JSON.parse(sc.textContent);
        if (j && j['@type'] === 'Product' && j.sku === v.sku && j.offers) {
          j.offers.availability = 'https://schema.org/' + (AV[v.availability] || AV.in_stock).ld;
          sc.textContent = JSON.stringify(j);
        }
      } catch (e) {}
    });
  }

  /* refresh product cards (home, shop) after live stock arrives */
  function refreshCards(data) {
    document.querySelectorAll('.product-card[data-sku]').forEach(function (card) {
      var v = data.bySku[card.getAttribute('data-sku')];
      if (!v) return;
      var av = card.querySelector('[data-role=avail]'); if (av) av.innerHTML = availHtml(v);
      card.querySelectorAll('[data-add-to-cart]').forEach(function (b) {
        if (canBuy(v)) b.removeAttribute('disabled'); else b.setAttribute('disabled', '');
      });
    });
  }

  LS.onReady(function () {
    var needs = document.getElementById('product-main') || document.getElementById('bestsellers') || document.getElementById('collection-tiles') ||
      document.getElementById('product-grid') || document.getElementById('product-detail');
    if (!needs) return;
    LS.loadProducts().then(function (data) {
      initHome(data); initListing(data); initDetail(data); refreshStatic(data);
      // then apply live stock (if an order endpoint is configured)
      LS.loadInventory(data).then(function (d) {
        if (!d.inventoryLive) return;
        refreshCards(d); refreshStatic(d);
        if (document.getElementById('product-detail')) initDetail(d);
      });
    }).catch(function () {
      ['bestsellers', 'collection-tiles', 'product-grid', 'product-detail'].forEach(function (id) {
        var el = document.getElementById(id); if (el) LS.showLoadError(el);
      });
    });
  });
})();
