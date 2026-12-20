/* Lakshmi Sevai - shopping cart (localStorage), cart page, shared order maths */
(function () {
  'use strict';
  var LS = window.LS, CFG = LS.cfg;
  var KEY = 'ls_cart_v1';

  function read() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return x && x.sku && x.qty > 0; }) : [];
    } catch (e) { return []; }
  }
  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    document.dispatchEvent(new Event('ls:cart'));
  }
  function clampQty(n) { n = Math.floor(Number(n) || 1); return Math.max(1, Math.min(99, n)); }

  LS.cart = {
    items: read,
    count: function () { return read().reduce(function (s, i) { return s + i.qty; }, 0); },
    add: function (sku, qty) {
      var items = read(), hit = items.filter(function (i) { return i.sku === sku; })[0];
      if (hit) hit.qty = clampQty(hit.qty + qty); else items.push({ sku: sku, qty: clampQty(qty) });
      write(items);
    },
    setQty: function (sku, qty) {
      var items = read();
      items.forEach(function (i) { if (i.sku === sku) i.qty = clampQty(qty); });
      write(items);
    },
    remove: function (sku) { write(read().filter(function (i) { return i.sku !== sku; })); },
    clear: function () { write([]); }
  };

  /* Resolve cart items against the live product data. Prices always come from products.json. */
  LS.cartDetails = function (data) {
    var lines = [], issues = [], subtotal = 0;
    LS.cart.items().forEach(function (it) {
      var v = data.bySku[it.sku];
      if (!v) { issues.push('An item in your cart is no longer sold and was left out.'); return; }
      var p = v.product;
      if (!LS.canBuy(v)) {
        issues.push(p.name + ' ' + v.size + (v.availability === 'out_of_stock' ? ' is currently out of stock.' : ' has no price set yet.'));
        lines.push({ sku: v.sku, v: v, p: p, qty: it.qty, unit: v.price, total: 0, blocked: true });
        return;
      }
      var qty = Math.min(it.qty, LS.maxQty(v));
      if (qty < it.qty) {
        issues.push('Only ' + qty + ' of ' + p.name + ' ' + v.size + ' available. We changed the quantity in your cart.');
        LS.cart.setQty(v.sku, qty);
      }
      var total = Math.round(v.price * qty * 100) / 100;
      subtotal += total;
      lines.push({ sku: v.sku, v: v, p: p, qty: qty, unit: v.price, total: total });
    });
    return { lines: lines, issues: issues, subtotal: Math.round(subtotal * 100) / 100 };
  };

  /* Shipping: returns { amount: number|null, label }. null = to be confirmed. */
  LS.shipping = function (subtotal, method) {
    if (method === 'collection') return { amount: 0, label: 'Free (collection from Lakshmi Sevai)' };
    var s = CFG.shipping || {};
    if (typeof s.freeAboveAmount === 'number' && subtotal >= s.freeAboveAmount) return { amount: 0, label: 'Free' };
    if (typeof s.flatRate === 'number') return { amount: s.flatRate, label: LS.money(s.flatRate) };
    return { amount: null, label: 'To be confirmed' };
  };
  LS.totals = function (subtotal, method) {
    var sh = LS.shipping(subtotal, method);
    return { subtotal: subtotal, shipping: sh, total: Math.round((subtotal + (sh.amount || 0)) * 100) / 100 };
  };
  LS.totalLabel = function (t) {
    return LS.money(t.total) + (t.shipping.amount === null ? ' + shipping' : '');
  };

  /* Formatted WhatsApp message for an order request (customer may be empty on the cart page). */
  LS.orderText = function (d, t, customer, payLabel, ref) {
    var L = ['*Order request - Lakshmi Sevai*'];
    if (ref) L.push('Order ref: ' + ref);
    if (customer && customer.name) L.push('Name: ' + customer.name);
    if (customer && customer.mobile) L.push('Mobile: ' + customer.mobile);
    L.push('', '*Items*');
    d.lines.filter(function (l) { return !l.blocked; }).forEach(function (l, i) {
      L.push((i + 1) + '. ' + l.p.name + ' ' + l.v.size + ' (' + l.v.sku + ') x ' + l.qty + ' = ' + LS.money(l.total));
    });
    L.push('', 'Subtotal: ' + LS.money(t.subtotal), 'Shipping: ' + t.shipping.label, '*Total: ' + LS.totalLabel(t) + '*');
    if (customer) {
      var addr = [customer.address, customer.city, customer.state, customer.pin].filter(Boolean).join(', ');
      L.push('', 'Delivery address: ' + (addr || 'Not provided / collection'));
    }
    L.push('Preferred payment: ' + (payLabel || 'To be discussed'));
    if (customer && customer.notes) L.push('Notes: ' + customer.notes);
    L.push('', '(This is an order request. It is confirmed only after Lakshmi Sevai replies.)');
    return L.join('\n');
  };

  /* ---------- add to cart / buy now (works on every page) ---------- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add-to-cart]');
    if (!btn || btn.hasAttribute('disabled')) return;
    var sku = btn.getAttribute('data-sku');
    var qtyEl = document.getElementById('qty');
    var qty = qtyEl && btn.closest('.pd-info') ? clampQty(qtyEl.value) : 1;
    var buyNow = btn.hasAttribute('data-buy-now');
    LS.loadProducts().then(function (d) { return LS.loadInventory(d); }).then(function (data) {
      var v = data.bySku[sku];
      if (!v || !LS.canBuy(v)) { LS.toast('This item cannot be ordered online right now. Please enquire on WhatsApp.'); return; }
      var inCart = LS.cart.items().filter(function (i) { return i.sku === sku; })[0];
      var have = inCart ? inCart.qty : 0, max = LS.maxQty(v), note = '';
      if (have + qty > max) {
        qty = max - have;
        note = ' Only ' + max + ' available, so we added ' + qty + '.';
        if (qty <= 0) { LS.toast('Only ' + max + ' available' + (have ? ' (you already have ' + have + ' in your cart)' : '') + '.' + ' <a href="' + LS.base + 'cart.html">View cart</a>'); return; }
      }
      LS.cart.add(sku, qty);
      if (buyNow) location.href = LS.base + 'checkout.html';
      else LS.toast(LS.esc(v.product.name + ' ' + v.size) + ' added to cart.' + note + ' <a href="' + LS.base + 'cart.html">View cart</a>', note ? 6000 : 3500);
    }).catch(function () { LS.toast('Could not load products. Please try again.'); });
  });

  /* quantity stepper on product pages */
  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-qty-minus],[data-qty-plus]');
    if (!m) return;
    var input = document.getElementById('qty');
    if (!input) return;
    input.value = clampQty((Number(input.value) || 1) + (m.hasAttribute('data-qty-plus') ? 1 : -1));
  });

  /* ---------- cart page ---------- */
  function renderCart(data) {
    var root = document.getElementById('cart-root');
    var d = LS.cartDetails(data);
    var live = d.lines.filter(function (l) { return !l.blocked; });
    if (!d.lines.length) {
      root.innerHTML = '<div class="card card-pad" style="text-align:center;padding:48px 20px"><h2>Your cart is empty</h2>' +
        '<p class="muted">Browse our vermicelli range and add your favourites.</p>' +
        '<a class="btn" href="products.html" data-i18n="btn.continue">Continue Shopping</a></div>';
      LS.applyLang(); return;
    }
    var t = LS.totals(d.subtotal, 'delivery');
    var rows = d.lines.map(function (l) {
      return '<div class="cart-line" data-sku="' + LS.esc(l.sku) + '">' +
        '<a href="' + LS.variantUrl(l.p, l.v) + '"><img src="' + LS.esc(l.p.image) + '" alt="' + LS.esc(l.p.imageAlt || l.p.name) + '" width="72" height="72"></a>' +
        '<div><h3><a href="' + LS.variantUrl(l.p, l.v) + '" style="color:inherit;text-decoration:none">' + LS.esc(l.p.name) + ' - ' + LS.esc(l.v.size) + '</a></h3>' +
        '<div class="muted" style="font-size:.88rem">SKU ' + LS.esc(l.sku) + (l.blocked ? ' · <strong style="color:var(--danger)">Unavailable for online order</strong>' : ' · ' + LS.money(l.unit) + ' each') + '</div>' +
        '<div class="row"><div class="qty"><button type="button" data-act="dec" aria-label="Decrease quantity">\u2212</button>' +
        '<input type="number" min="1" max="99" value="' + l.qty + '" data-act="set" aria-label="Quantity for ' + LS.esc(l.p.name + ' ' + l.v.size) + '"><button type="button" data-act="inc" aria-label="Increase quantity">+</button></div>' +
        '<strong>' + (l.blocked ? '' : LS.money(l.total)) + '</strong>' +
        '<button type="button" class="link-btn" data-act="remove">Remove</button></div></div></div>';
    }).join('');
    var waText = LS.orderText(d, t, null, null);
    root.innerHTML = '<div class="cart-layout"><section class="card card-pad" aria-label="Cart items"><h2 style="font-size:1.4rem">Your items</h2>' +
      (d.issues.length ? '<div class="notice warn"><strong>Please check your cart</strong>' + d.issues.map(LS.esc).join('<br>') + '</div>' : '') +
      rows + '<p style="margin-top:16px"><a href="products.html" data-i18n="btn.continue">Continue Shopping</a></p></section>' +
      '<aside class="card card-pad summary" aria-label="Order summary"><h2 style="font-size:1.4rem">Order summary</h2>' +
      '<div class="sum-row"><span>Subtotal</span><strong>' + LS.money(t.subtotal) + '</strong></div>' +
      '<div class="sum-row"><span>Shipping</span><strong>' + LS.esc(t.shipping.label) + '</strong></div>' +
      '<div class="sum-row total"><span>Final total</span><span>' + LS.esc(LS.totalLabel(t)) + '</span></div>' +
      '<p class="muted" style="font-size:.85rem">' + LS.esc((CFG.shipping && CFG.shipping.note) || '') + ' Choosing Cash on Collection removes the shipping charge.</p>' +
      '<div class="btn-row" style="flex-direction:column"><a class="btn block' + (live.length ? '' : '" aria-disabled="true') + '" href="checkout.html" data-i18n="btn.checkout">Proceed to Checkout</a>' +
      '<a class="btn wa outline block" target="_blank" rel="noopener" href="' + LS.waLink(waText) + '">' + LS.waIcon + 'Send cart on WhatsApp</a></div>' +
      '<p class="muted" style="font-size:.82rem;margin-top:10px">A WhatsApp message is an enquiry or order request, not a confirmed order.</p></aside></div>';
    LS.applyLang();
  }

  function initCartPage() {
    var root = document.getElementById('cart-root');
    if (!root) return;
    var data;
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var sku = b.closest('.cart-line').getAttribute('data-sku'), act = b.getAttribute('data-act');
      var cur = LS.cart.items().filter(function (i) { return i.sku === sku; })[0];
      if (act === 'remove') LS.cart.remove(sku);
      else if (act === 'inc') {
        var mx = LS.maxQty(data.bySku[sku]);
        if (cur && cur.qty >= mx) LS.toast('Only ' + mx + ' available.');
        else LS.cart.setQty(sku, (cur ? cur.qty : 1) + 1);
      }
      else if (act === 'dec') { if (cur && cur.qty <= 1) LS.cart.remove(sku); else LS.cart.setQty(sku, (cur ? cur.qty : 2) - 1); }
      else return;
      renderCart(data);
    });
    root.addEventListener('change', function (e) {
      var i = e.target.closest('[data-act=set]'); if (!i) return;
      var skuC = i.closest('.cart-line').getAttribute('data-sku');
      LS.cart.setQty(skuC, Math.min(Number(i.value) || 1, Math.max(1, LS.maxQty(data.bySku[skuC]))));
      renderCart(data);
    });
    LS.loadProducts().then(function (d) { return LS.loadInventory(d); }).then(function (d) { data = d; renderCart(d); }).catch(function () { LS.showLoadError(root); });
  }

  LS.onReady(initCartPage);
})();
