/* Lakshmi Sevai - checkout: validation, order submission to a configurable endpoint, WhatsApp handoff */
(function () {
  'use strict';
  var LS = window.LS, CFG = LS.cfg;
  var PAY = CFG.payments || {};
  var $ = function (id) { return document.getElementById(id); };

  var METHODS = [];
  if (PAY.cashOnDelivery) METHODS.push({ id: 'cod', label: 'Cash on Delivery', hint: 'Pay in cash when the order is delivered.', delivery: true });
  if (PAY.cashOnCollection) METHODS.push({ id: 'collection', label: 'Cash on Collection', hint: 'Collect from Lakshmi Sevai (Bhadugaon, Harda) and pay in cash.', delivery: false });
  if (PAY.upi && PAY.upi.enabled) METHODS.push({ id: 'upi', label: 'UPI (manual payment arrangement)', hint: 'You pay by UPI yourself after the order is confirmed. Not processed by this website.', delivery: true });
  // Offline options. Both are on unless switched off with false in js/config.js.
  if (PAY.upiOnCollection !== false && PAY.upi && PAY.upi.enabled) METHODS.push({ id: 'upiCollection', label: 'Pay by UPI on collection', hint: 'Collect from Lakshmi Sevai (Bhadugaon, Harda) and pay by UPI at the time of collection.', delivery: false });
  if (PAY.payLaterInvoice !== false) METHODS.push({ id: 'invoice', label: 'Pay later - invoice (wholesale / regular customers)', hint: 'Request an invoice and pay later. Subject to approval by Lakshmi Sevai; terms are agreed with you.', delivery: true });

  var STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
    'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand',
    'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha',
    'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

  var data, details, form;

  function method() {
    var c = form.querySelector('input[name=payment]:checked');
    return METHODS.filter(function (m) { return c && m.id === c.value; })[0] || METHODS[0];
  }
  function newOrderId() {
    var d = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return 'LS-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  function drawSummary() {
    var m = method();
    var t = LS.totals(details.subtotal, m && !m.delivery ? 'collection' : 'delivery');
    var rows = details.lines.filter(function (l) { return !l.blocked; }).map(function (l) {
      return '<div class="sum-row"><span>' + LS.esc(l.p.name + ' ' + l.v.size) + ' \u00D7 ' + l.qty + '</span><span>' + LS.money(l.total) + '</span></div>';
    }).join('');
    $('order-summary').innerHTML = '<h2 style="font-size:1.4rem">Order summary</h2>' + rows +
      '<div class="sum-row" style="border-top:1px solid var(--line);margin-top:6px"><span>Subtotal</span><strong>' + LS.money(t.subtotal) + '</strong></div>' +
      '<div class="sum-row"><span>Shipping</span><strong>' + LS.esc(t.shipping.label) + '</strong></div>' +
      '<div class="sum-row total"><span>Final total</span><span>' + LS.esc(LS.totalLabel(t)) + '</span></div>' +
      (t.shipping.amount === null ? '<p class="muted" style="font-size:.85rem">Shipping charges will be confirmed by Lakshmi Sevai for your location.</p>' : '') +
      '<p><a href="cart.html">\u2190 Edit cart</a></p>';
    return t;
  }

  function drawPayInfo() {
    var m = method(), box = $('pay-info'), u = PAY.upi || {};
    var html = '';
    if (m.id === 'upi') {
      if (u.upiId) {
        // The UPI ID / static QR are not shown here. After the order request is
        // placed, the customer gets a payment button and a QR with the exact amount.
        // (Set "showUpiId": true in config.js payments.upi to also show the ID.)
        html = '<div class="upi-box"><strong>Pay by UPI</strong><br>After you place the order request, a payment button and a QR code with the exact amount will appear on the next screen.' +
          '<br><small>This website does not process or verify payments. Lakshmi Sevai confirms receipt manually. Never share your UPI PIN, OTP or banking passwords.</small></div>';
      } else {
        html = '<div class="upi-box">UPI payment details will be shared by Lakshmi Sevai after your order is received. This website does not process or verify payments. Never share your UPI PIN, OTP or banking passwords with anyone.</div>';
      }
    } else if (m.id === 'collection' || m.id === 'upiCollection') {
      html = '<div class="upi-box">You will collect the order from Lakshmi Sevai, ' + LS.esc(CFG.addressLine || '') + '. Collection time is arranged with the business.' +
        (m.id === 'upiCollection' ? ' You pay by UPI when you collect. Payment is checked by Lakshmi Sevai manually.' : '') + '</div>';
    } else if (m.id === 'invoice') {
      html = '<div class="upi-box"><strong>Pay later by invoice</strong><br>Your order request will include an invoice. Paying later is <strong>subject to approval by Lakshmi Sevai</strong>, who will contact you to agree the payment terms before the order is confirmed.</div>';
    }
    box.innerHTML = html;
  }

  function toggleAddressRequired() {
    var needs = method().delivery;
    ['address', 'city', 'state', 'pin'].forEach(function (id) {
      var el = $(id); el.required = needs;
      var star = form.querySelector('[data-req="' + id + '"]'); if (star) star.hidden = !needs;
    });
  }

  function setErr(id, msg) {
    var el = $(id), er = $('err-' + id);
    if (!el) return;
    el.classList.toggle('invalid', !!msg);
    if (er) er.textContent = msg || '';
  }

  function validate() {
    var m = method(), ok = true, first = null;
    function chk(id, bad, msg) { var v = bad; setErr(id, v ? msg : ''); if (v && !first) first = $(id); if (v) ok = false; }
    var name = $('name').value.trim();
    var mob = $('mobile').value.replace(/[\s-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
    chk('name', name.length < 2, 'Please enter your name.');
    chk('mobile', !/^[6-9]\d{9}$/.test(mob), 'Enter a valid 10-digit Indian mobile number.');
    var em = $('email') ? $('email').value.trim() : '';
    chk('email', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em), 'Please enter a valid email address.');
    if (m.delivery) {
      chk('address', $('address').value.trim().length < 10, 'Please enter your complete delivery address.');
      chk('city', $('city').value.trim().length < 2, 'Please enter your city.');
      chk('state', !$('state').value, 'Please select your state.');
      chk('pin', !/^[1-9]\d{5}$/.test($('pin').value.trim()), 'Enter a valid 6-digit PIN code.');
    } else {
      ['address', 'city', 'state', 'pin'].forEach(function (id) { setErr(id, ''); });
    }
    if (first) first.focus();
    return ok ? mob : null;
  }

  function buildOrder(mob, t) {
    var m = method();
    return {
      orderId: newOrderId(),
      createdAt: new Date().toISOString(),
      site: location.origin + location.pathname.replace(/checkout\.html$/, ''),
      customer: {
        name: $('name').value.trim(), mobile: mob, address: m.delivery ? $('address').value.trim() : '',
        city: $('city').value.trim(), state: $('state').value, pin: $('pin').value.trim(),
        email: $('email') ? $('email').value.trim() : '',
        marketingOk: !!($('mkt') && $('mkt').checked)
      },
      items: details.lines.filter(function (l) { return !l.blocked; }).map(function (l) {
        return { sku: l.sku, name: l.p.name, size: l.v.size, quantity: l.qty, unitPrice: l.unit, lineTotal: l.total };
      }),
      subtotal: t.subtotal, shipping: t.shipping.amount, shippingNote: t.shipping.label, total: t.total,
      totalNote: t.shipping.amount === null ? 'Shipping to be confirmed' : '',
      paymentMethod: m.label, paymentId: m.id, upiReference: ($('upiRef') && $('upiRef').value.trim()) || '',
      instructions: $('notes').value.trim(), currency: 'INR'
    };
  }

  function waTextFor(order, t) {
    var c = order.customer;
    return LS.orderText(details, t, { name: c.name, mobile: c.mobile, address: c.address, city: c.city, state: c.state, pin: c.pin, notes: order.instructions }, order.paymentMethod, order.orderId);
  }

  /* ---------- UPI: free deep link + QR (no gateway; payment is confirmed manually) ---------- */
  function upiConfigured() {
    var u = PAY.upi || {};
    return !!(u.enabled && /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(String(u.upiId || '').trim()));
  }
  var IS_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  var IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  var UPI_APPS = [
    { name: 'Google Pay', logo: 'assets/upi/gpay.png', prefix: IS_IOS ? 'gpay://upi/pay?' : 'tez://upi/pay?' },
    { name: 'PhonePe', logo: 'assets/upi/phonepe.png', prefix: 'phonepe://pay?' },
    { name: 'Paytm', logo: 'assets/upi/paytm.png', prefix: 'paytmmp://pay?' },
    { name: 'Other UPI app', logo: '', prefix: 'upi://pay?' }
  ];
  function upiUrl(order, t, prefix) {
    var u = PAY.upi || {};
    var q = 'pa=' + String(u.upiId).trim() +
      '&pn=' + encodeURIComponent(u.payeeName || 'Lakshmi Sevai') +
      (t.shipping.amount !== null ? '&am=' + t.total.toFixed(2) : '') +
      '&cu=INR&tn=' + encodeURIComponent('Order ' + order.orderId);
    return (prefix || 'upi://pay?') + q;
  }
  function loadQr(cb) {
    if (window.qrcode) return cb();
    var sc = document.createElement('script');
    sc.src = LS.base + 'js/qrcode.js';
    sc.onload = cb;
    sc.onerror = function () { cb(); };
    document.head.appendChild(sc);
  }
  function upiBlock(order, t) {
    var amountKnown = t.shipping.amount !== null;
    var u = PAY.upi || {};
    var payWa = LS.waLink('Hello Lakshmi Sevai, I have paid by UPI for order ' + order.orderId + '.\nAmount: ' + (amountKnown ? LS.money(t.total) : '________') +
      '\nUPI transaction ID: ________\n(I will send the payment screenshot here.)');
    return '<div class="notice" id="upi-pay" style="border-color:var(--primary)"><strong>Pay by UPI</strong>' +
      (amountKnown
        ? '<p style="margin:4px 0">Amount to pay: <strong>' + LS.money(t.total) + '</strong> &middot; Order ref: <span class="copy-id">' + LS.esc(order.orderId) + '</span></p>'
        : '<p style="margin:4px 0">The total includes shipping that Lakshmi Sevai will confirm. <strong>Please wait for the final amount before paying.</strong></p>') +
      (amountKnown
        ? (IS_MOBILE
            ? '<p style="margin:8px 0 6px"><strong>Choose your UPI app</strong></p><div class="upi-grid">' +
              UPI_APPS.map(function (a) {
                return '<a class="upi-app' + (a.logo ? '' : ' other') + '" href="' + LS.esc(upiUrl(order, t, a.prefix)) + '" aria-label="Pay with ' + LS.esc(a.name) + '">' +
                  (a.logo ? '<img src="' + LS.base + a.logo + '" alt="' + LS.esc(a.name) + '" width="140" height="36">' : '<span class="upi-other"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 3v12h10V5H7zm5 14.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>Other UPI app</span>') + '</a>';
              }).join('') + '</div>' +
              '<p class="muted" style="font-size:.88rem;margin:0 0 8px">The button opens that app with the amount and order reference filled in. If your app does not open, or the app declines the payment, scan the QR code below from another phone or contact us on WhatsApp.</p>'
            : '<p class="muted" style="font-size:.88rem;margin:8px 0">Scan the QR code below with GPay, PhonePe, Paytm or any UPI app on your phone. The amount and order reference are filled in.</p>') +
          '<div id="upi-qr" style="width:200px;max-width:100%;background:#fff;padding:8px;border-radius:10px;border:1px solid var(--line)"></div>'
        : '') +
      (u.showUpiId === true ? '<p style="margin:10px 0 0">UPI ID: <span class="copy-id">' + LS.esc(u.upiId) + '</span>' + (u.payeeName ? ' (' + LS.esc(u.payeeName) + ')' : '') + '</p>' : '') +
      '<p style="margin:10px 0 8px"><span class="status-pill pending">Payment pending</span></p>' +
      '<p class="muted" style="font-size:.88rem;margin:0 0 8px">This website cannot see or verify your payment. After paying, send the transaction ID or screenshot on WhatsApp. Lakshmi Sevai marks the order as paid only after checking its own account. Never share your UPI PIN or OTP with anyone.</p>' +
      '<a class="btn wa outline" target="_blank" rel="noopener" href="' + payWa + '">' + LS.waIcon + 'I have paid - tell Lakshmi Sevai</a></div>';
  }
  function drawQr(order, t) {
    var box = $('upi-qr');
    if (!box || t.shipping.amount === null) return;
    loadQr(function () {
      if (!window.qrcode) { box.parentNode.removeChild(box); return; }
      try {
        var qr = window.qrcode(0, 'M');
        qr.addData(upiUrl(order, t));
        qr.make();
        box.innerHTML = qr.createSvgTag({ scalable: true, margin: 0 });
        var svg = box.querySelector('svg');
        if (svg) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'UPI QR code to pay ' + LS.money(t.total)); svg.style.width = '100%'; svg.style.height = 'auto'; }
      } catch (e) { box.parentNode.removeChild(box); }
    });
  }


  /* ---------- Invoice (layout follows a standard business invoice; print / save as PDF) ---------- */
  var TERMS = {
    cod: ['Due on Delivery', 'On delivery'],
    collection: ['Due on Collection', 'On collection'],
    upiCollection: ['Due on Collection', 'On collection'],
    upi: ['Due on Receipt', 'On receipt'],
    invoice: [null, 'As agreed with Lakshmi Sevai']
  };
  function invDate(d) {
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function invoiceHtml(order, t, kind) {
    var I = CFG.invoice || {}, c = order.customer;
    var sellerAddr = CFG.fullAddress ? CFG.fullAddress + (CFG.pinCode ? ' - ' + CFG.pinCode : '') : (CFG.addressLine || '');
    var ids = [];
    if (I.gstin) ids.push('GSTIN: ' + I.gstin);
    if (CFG.registrations && CFG.registrations.udyam) ids.push('Udyam Reg. No.: ' + CFG.registrations.udyam);
    if (CFG.registrations && CFG.registrations.fssai) ids.push('FSSAI Lic. No.: ' + CFG.registrations.fssai);
    var seller = '<strong class="inv-name">' + LS.esc(CFG.siteName || 'Lakshmi Sevai') + '</strong>' +
      '<div>' + LS.esc(sellerAddr) + '</div><div>India</div>' +
      '<div>Phone / WhatsApp: ' + LS.esc(CFG.phoneDisplay || '+91 88159 17136') + '</div>' +
      (CFG.email ? '<div>' + LS.esc(CFG.email) + '</div>' : '') +
      ids.map(function (x) { return '<div>' + LS.esc(x) + '</div>'; }).join('');
    var tm = TERMS[order.paymentId] || ['Due on Receipt', 'On receipt'];
    var terms = tm[0] || I.payLaterTerms || 'As agreed with Lakshmi Sevai';
    var when = new Date(order.createdAt || Date.now());
    var status = kind === 'received' ? 'Order request received' : 'Order request - not yet sent to Lakshmi Sevai';
    var billAddr = [c.address, c.city, c.state, c.pin].filter(Boolean).join(', ');
    var ship = c.address ? LS.esc(billAddr) : 'Collection from Lakshmi Sevai<br>' + LS.esc(sellerAddr);
    var rows = order.items.map(function (i, n) {
      var line = details.lines.filter(function (l) { return l.sku === i.sku; })[0];
      var desc = line ? line.p.shortDescription : '';
      return '<tr><td class="c">' + (n + 1) + '</td><td><strong>' + LS.esc(i.name + ' ' + i.size) + '</strong><div class="inv-sub">' + LS.esc(desc) + ' SKU: ' + LS.esc(i.sku) + '</div></td>' +
        '<td class="r">' + i.quantity + ' Pack</td><td class="r">' + LS.money(i.unitPrice) + '</td><td class="r">' + LS.money(i.lineTotal) + '</td></tr>';
    }).join('');
    var totalTxt = LS.totalLabel(t);
    var taxRate = typeof I.taxRatePercent === 'number' && I.taxRatePercent > 0 ? I.taxRatePercent : 0;
    var taxLine = taxRate ? '<tr><td>Includes GST @ ' + taxRate + '%</td><td class="r">' + LS.money(Math.round(t.total * taxRate / (100 + taxRate) * 100) / 100) + '</td></tr>' : '';
    var tc = I.terms || 'This invoice is for an order request. The order is confirmed only after Lakshmi Sevai confirms availability, shipping and payment with you. Payments are checked manually. See the Return and Refund Policy on our website.';
    return '<div class="invoice-sheet" id="invoice">' +
      '<div class="inv-top"><div class="inv-seller">' + seller + '</div><div class="inv-title"><div class="inv-word">INVOICE</div><div class="inv-status">' + LS.esc(status) + '</div></div></div>' +
      '<div class="inv-meta"><table><tbody>' +
      '<tr><td>Invoice#</td><td>: <strong>' + LS.esc(order.orderId) + '</strong></td></tr>' +
      '<tr><td>Invoice Date</td><td>: <strong>' + LS.esc(invDate(when)) + '</strong></td></tr>' +
      '<tr><td>Terms</td><td>: <strong>' + LS.esc(terms) + '</strong></td></tr>' +
      '<tr><td>Due Date</td><td>: <strong>' + LS.esc(tm[1] === 'On receipt' ? invDate(when) : tm[1]) + '</strong></td></tr>' +
      '<tr><td>Payment</td><td>: <strong>' + LS.esc(order.paymentMethod) + '</strong></td></tr>' +
      '</tbody></table></div>' +
      '<div class="inv-addr"><div><div class="inv-lbl">Bill To</div><strong>' + LS.esc(c.name) + '</strong><div>Mobile: ' + LS.esc(c.mobile) + '</div>' + (billAddr ? '<div>' + LS.esc(billAddr) + '</div>' : '') + '</div>' +
      '<div><div class="inv-lbl">Ship To</div><div>' + ship + '</div></div></div>' +
      '<div class="table-wrap"><table class="inv-items"><thead><tr><th class="c">#</th><th>Item &amp; Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="inv-bottom"><div class="inv-thanks"><p>Thanks for your business.</p><p class="inv-sub"><strong>Terms &amp; Conditions</strong><br>' + LS.esc(tc) + '</p>' +
      (order.instructions ? '<p class="inv-sub"><strong>Instructions:</strong> ' + LS.esc(order.instructions) + '</p>' : '') + '</div>' +
      '<div class="inv-totals"><table><tbody>' +
      '<tr><td>Sub Total</td><td class="r">' + LS.money(t.subtotal) + '</td></tr>' +
      '<tr><td>Shipping</td><td class="r">' + LS.esc(t.shipping.label) + '</td></tr>' +
      '<tr class="inv-grand"><td>Total</td><td class="r">' + LS.esc(totalTxt) + '</td></tr>' +
      taxLine +
      '<tr class="inv-grand"><td>Balance Due</td><td class="r">' + LS.esc(totalTxt) + '</td></tr>' +
      '</tbody></table></div></div>' +
      '<div class="inv-qr"><div class="inv-qr-title">Loved our sevai? Please review us</div><div class="inv-qr-row">' +
      '<figure><img src="assets/qr/google-profile.jpg" alt="Lakshmi Sevai on Google" width="120"><figcaption>Our Google Business Profile</figcaption></figure>' +
      '<figure><img src="assets/qr/google-review.png" alt="Review on Google" width="120"><figcaption>Review us on Google</figcaption></figure>' +
      '<figure><img src="assets/qr/justdial-review.png" alt="Review on JustDial" width="120"><figcaption>Review us on JustDial</figcaption></figure>' +
      '</div></div></div>';
  }
  function printInvoice() {
    document.body.classList.add('print-invoice');
    var done = function () { document.body.classList.remove('print-invoice'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
  }

  function showResult(kind, order, t, errMsg) {
    var pills = {
      received: '<span class="status-pill ok">Order request received</span>',
      local: '<span class="status-pill pending">Not submitted yet</span>',
      failed: '<span class="status-pill err">Submission failed</span>'
    };
    var msg = {
      received: '<p>Your order request has been recorded. <strong>It is not final until Lakshmi Sevai confirms availability, shipping and payment with you.</strong> Keep your order reference for any follow-up.</p><p class="muted" style="font-size:.9rem">Please check your email <strong>spam/junk folder</strong> for the confirmation mail and any further updates.</p>',
       local: '<div class="notice warn"><strong>This order has not been sent to the business.</strong>Online order submission is not set up on this website yet. Please send the order on WhatsApp below. A WhatsApp message is an order request, not a confirmed order.</div>',
      failed: '<div class="notice err"><strong>We could not submit your order online.</strong>' + LS.esc(errMsg || 'Please try again, or send the order on WhatsApp.') + ' Your cart has been kept.</div>'
    };
    var c = order.customer;
    var items = order.items.map(function (i) { return '<tr><td>' + LS.esc(i.name + ' ' + i.size) + '</td><td>' + i.quantity + '</td><td>' + LS.money(i.lineTotal) + '</td></tr>'; }).join('');
    var addr = [c.address, c.city, c.state, c.pin].filter(Boolean).join(', ') || 'Collection from Lakshmi Sevai';
    $('checkout-main').hidden = true;
    var box = $('confirmation');
    box.hidden = false;
    box.innerHTML = '<div class="card card-pad no-print" style="max-width:760px;margin:24px auto 24px"><h2>' + (kind === 'received' ? 'Thank you, ' + LS.esc(c.name) : 'Order summary') + '</h2>' +
      '<p>' + pills[kind] + ' &nbsp; Order ref: <span class="copy-id">' + LS.esc(order.orderId) + '</span></p>' + msg[kind] +
      '<div class="table-wrap"><table class="price-table"><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>' + items + '</tbody></table></div>' +
      '<div class="sum-row"><span>Subtotal</span><strong>' + LS.money(order.subtotal) + '</strong></div>' +
      '<div class="sum-row"><span>Shipping</span><strong>' + LS.esc(order.shippingNote) + '</strong></div>' +
      '<div class="sum-row total"><span>Final total</span><span>' + LS.esc(LS.totalLabel(t)) + '</span></div>' +
      '<p><strong>Payment method:</strong> ' + LS.esc(order.paymentMethod) + '<br><strong>Delivery address:</strong> ' + LS.esc(addr) + '<br><strong>Mobile:</strong> ' + LS.esc(c.mobile) +
      (order.instructions ? '<br><strong>Instructions:</strong> ' + LS.esc(order.instructions) : '') + '</p>' +
      (order.paymentId === 'upi' && kind !== 'failed' && upiConfigured() ? upiBlock(order, t) : '') +
      '<div class="btn-row"><a class="btn wa" target="_blank" rel="noopener" href="' + LS.waLink(waTextFor(order, t)) + '">' + LS.waIcon + (kind === 'received' ? 'Also send details on WhatsApp' : 'Send order on WhatsApp') + '</a>' +
      (kind === 'failed' ? '<button class="btn" type="button" id="retry">Try again</button><a class="btn outline" href="cart.html">Edit cart</a>' : '<a class="btn outline" href="products.html">Continue Shopping</a>') +
      (kind === 'received' ? '<a class="btn outline" href="track-order.html?id=' + encodeURIComponent(order.orderId) + '">Track your order</a>' : '') +
      (kind !== 'failed' ? '<button class="btn outline" type="button" id="print-invoice">Download invoice (PDF)</button>' : '') + '</div></div>' +
      (kind !== 'failed' ? '<div class="invoice-wrap"><h2 class="no-print" style="font-size:1.3rem">Your invoice</h2><p class="muted no-print" style="font-size:.9rem">Tap "Download invoice (PDF)" and choose "Save as PDF" in the print window.</p>' + invoiceHtml(order, t, kind) + '</div>' : '');
    window.scrollTo(0, 0);
    if (order.paymentId === 'upi' && kind !== 'failed' && upiConfigured()) drawQr(order, t);
    var pi = $('print-invoice');
    if (pi) pi.addEventListener('click', printInvoice);
    var r = $('retry');
    if (r) r.addEventListener('click', function () { box.hidden = true; $('checkout-main').hidden = false; });
  }

  function submitOrder(order, t) {
    var url = CFG.orderEndpoint;
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 20000);
    return fetch(url, { method: 'POST', body: JSON.stringify(order), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('Server replied ' + r.status); return r.json(); })
      .then(function (j) { if (!j || j.ok !== true) throw new Error((j && j.error) || 'The order service did not confirm receipt.'); return j; })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  function onSubmit(e) {
    e.preventDefault();
    if ($('website').value) return; // honeypot
    var mob = validate();
    if (!mob) return;
    var t = drawSummary();
    var order = buildOrder(mob, t);
    var btn = $('place-order');
    if (!CFG.orderEndpoint) { showResult('local', order, t); return; }
    btn.disabled = true; btn.textContent = 'Submitting\u2026';
    submitOrder(order, t).then(function (j) {
      if (j.orderId) order.orderId = String(j.orderId);
      try { localStorage.setItem('ls_last_order', JSON.stringify(order)); } catch (x) {}
      LS.cart.clear();
      showResult('received', order, t);
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = 'Place order request';
      showResult('failed', order, t, err && err.name === 'AbortError' ? 'The request timed out.' : (err && err.message));
    });
  }

  function init() {
    form = $('checkout-form');
    if (!form) return;
    LS.loadProducts().then(function (d) { return LS.loadInventory(d); }).then(function (d) {
      data = d; details = LS.cartDetails(d);
      if (!details.lines.some(function (l) { return !l.blocked; })) {
        $('checkout-main').hidden = true; $('checkout-empty').hidden = false; return;
      }
      $('state').innerHTML = '<option value="">Select state</option>' + STATES.map(function (s) {
        return '<option' + (s === 'Madhya Pradesh' ? ' selected' : '') + '>' + s + '</option>';
      }).join('');
      if (!METHODS.length) { $('pay-options').innerHTML = '<div class="notice warn">No payment method is enabled. Please order on WhatsApp.</div>'; $('place-order').disabled = true; }
      $('pay-options').innerHTML = METHODS.map(function (m, i) {
        return '<label class="radio-opt"><input type="radio" name="payment" value="' + m.id + '"' + (i === 0 ? ' checked' : '') + '><span>' + m.label + '<small>' + m.hint + '</small></span></label>';
      }).join('');
      if (details.issues.length) $('checkout-issues').innerHTML = '<div class="notice warn"><strong>Please note</strong>' + details.issues.map(LS.esc).join('<br>') + '</div>';
      form.addEventListener('change', function (e) {
        if (e.target.name === 'payment') { drawPayInfo(); toggleAddressRequired(); drawSummary(); }
      });
      form.addEventListener('submit', onSubmit);
      form.querySelectorAll('input,select,textarea').forEach(function (el) { el.addEventListener('input', function () { setErr(el.id, ''); }); });
      drawPayInfo(); toggleAddressRequired(); drawSummary();
      $('checkout-main').hidden = false;
    }).catch(function () { LS.showLoadError($('checkout-issues')); });
  }
  LS.onReady(init);
})();
