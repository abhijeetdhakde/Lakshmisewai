/* Google Tag Manager — shared across pages that load this file. */
(function(w,d,s,l,i){
  w[l]=w[l]||[];
  w[l].push({'gtm.start': new Date().getTime(), event:'gtm.js'});
  var first=d.getElementsByTagName(s)[0], script=d.createElement(s), layer=l!=='dataLayer'?'&l='+l:'';
  script.async=true;
  script.src='https://www.googletagmanager.com/gtm.js?id='+i+layer;
  first.parentNode.insertBefore(script,first);
})(window,document,'script','dataLayer','GTM-53XW552F');
/* Lakshmi Sevai - shared helpers, header, language toggle, WhatsApp, forms */
(function () {
  'use strict';
  var LS = (window.LS = window.LS || {});
  var CFG = (LS.cfg = window.LS_CONFIG || {});
  LS.base = document.documentElement.getAttribute('data-base') || '';

  // Deferred scripts run while readyState is "interactive", before DOMContentLoaded.
  // Wait for DOMContentLoaded so every script has registered its helpers first.
  var domReady = document.readyState === 'complete';
  document.addEventListener('DOMContentLoaded', function () { domReady = true; });
  LS.onReady = function (fn) {
    if (domReady) fn();
    else document.addEventListener('DOMContentLoaded', fn);
  };
  LS.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  LS.money = function (n) {
    if (n == null || isNaN(n)) return '';
    var whole = Math.abs(n - Math.round(n)) < 0.005;
    return '\u20B9' + Number(n).toLocaleString('en-IN', {
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2
    });
  };
  LS.waLink = function (text) {
    var url = 'https://wa.me/' + (CFG.whatsappNumber || '918815917136');
    return text ? url + '?text=' + encodeURIComponent(text) : url;
  };
  LS.toast = function (html, ms) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.innerHTML = html;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || 3500);
  };

  var WA_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3z"/></svg>';
  LS.waIcon = WA_ICON;

  /* ---------- Hindi / English labels ---------- */
  var HI = {
    'nav.home': 'होम', 'nav.shop': 'उत्पाद', 'nav.wholesale': 'थोक ऑर्डर', 'nav.about': 'हमारे बारे में',
    'nav.contact': 'संपर्क करें', 'nav.faq': 'सामान्य प्रश्न', 'nav.wa': 'व्हाट्सऐप',
    'hero.title': 'पारंपरिक स्वाद, बेहतरीन गुणवत्ता की सेवई',
    'hero.text': 'लक्ष्मी सेवई की बेहतरीन गुणवत्ता वाली सेवई खोजें। रोज़ के भोजन और खास मौकों के लिए उपयुक्त।',
    'hero.shop': 'अभी खरीदें', 'hero.wa': 'व्हाट्सऐप पर ऑर्डर करें',
    'sec.collection': 'हमारी सेवई का संग्रह', 'sec.bestselling': 'सबसे ज़्यादा बिकने वाले उत्पाद',
    'sec.why': 'लक्ष्मी सेवई क्यों चुनें?', 'sec.process': 'हमारी निर्माण प्रक्रिया',
    'sec.wholesale': 'थोक और बल्क ऑर्डर', 'sec.quality': 'गुणवत्ता और स्वच्छता',
    'sec.reviews': 'ग्राहक समीक्षाएँ', 'sec.faq': 'अक्सर पूछे जाने वाले प्रश्न',
    'sec.contact': 'संपर्क और व्हाट्सऐप पूछताछ',
    'btn.add': 'कार्ट में जोड़ें', 'btn.buy': 'अभी खरीदें', 'btn.enquire': 'व्हाट्सऐप पर पूछें',
    'btn.details': 'विवरण देखें', 'btn.cart': 'कार्ट देखें', 'btn.checkout': 'चेकआउट करें',
    'btn.continue': 'खरीदारी जारी रखें', 'btn.wholesale': 'थोक पूछताछ (व्हाट्सऐप)',
    'foot.products': 'उत्पाद', 'foot.policies': 'नीतियाँ', 'foot.contact': 'संपर्क'
  };
  LS.t = function (key, en) {
    return localStorage.getItem('ls_lang') === 'hi' && HI[key] ? HI[key] : en;
  };
  function applyLang() {
    var hi = false;
    try { hi = localStorage.getItem('ls_lang') === 'hi'; } catch (e) {}
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.textContent);
      var k = el.getAttribute('data-i18n');
      el.textContent = hi && HI[k] ? HI[k] : el.getAttribute('data-en');
    });
    document.documentElement.setAttribute('lang', hi ? 'hi' : 'en');
    var btn = document.querySelector('.lang-toggle');
    if (btn) { btn.textContent = hi ? 'English' : 'हिन्दी'; btn.setAttribute('aria-label', hi ? 'Switch to English' : 'हिन्दी में देखें'); }
  }
  LS.applyLang = applyLang;

  /* ---------- Header ---------- */
  function initHeader() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('main-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    var here = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('#main-nav a').forEach(function (a) {
      var target = (a.getAttribute('href') || '').split('/').pop().split('#')[0];
      if (target === here || (here.indexOf('product') === 0 && target === 'products.html')) a.setAttribute('aria-current', 'page');
    });
    var lt = document.querySelector('.lang-toggle');
    if (lt) lt.addEventListener('click', function () {
      var cur = 'en';
      try { cur = localStorage.getItem('ls_lang') === 'hi' ? 'hi' : 'en'; localStorage.setItem('ls_lang', cur === 'hi' ? 'en' : 'hi'); } catch (e) {}
      applyLang();
      document.dispatchEvent(new Event('ls:lang'));
    });
    applyLang();
  }

  /* ---------- Floating WhatsApp button ---------- */
  function initFloat() {
    if (document.querySelector('.wa-float')) return;
    var a = document.createElement('a');
    a.className = 'wa-float';
    a.href = LS.waLink('Hello Lakshmi Sevai, I have a question.');
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'Chat with Lakshmi Sevai on WhatsApp');
    a.innerHTML = WA_ICON + '<span>WhatsApp</span>';
    document.body.appendChild(a);
  }

  /* ---------- Footer details from config ---------- */
  function initFooter() {
    var y = document.querySelector('[data-year]');
    if (y) y.textContent = new Date().getFullYear();
    var reg = document.getElementById('reg-info');
    if (reg) {
      var r = CFG.registrations || {}, parts = ['Government registered business'];
      if (r.udyam) parts.push('Udyam Reg. No.: ' + LS.esc(r.udyam));
      if (r.fssai) parts.push('FSSAI Lic. No.: ' + LS.esc(r.fssai));
      reg.innerHTML = parts.join('<br>');
    }
    // Optional details: shown only when filled in js/config.js
    document.querySelectorAll('[data-cfg-show]').forEach(function (el) {
      var k = el.getAttribute('data-cfg-show');
      if (!CFG[k]) return;
      el.hidden = false;
      var a = el.querySelector('[data-cfg-mail]');
      if (a) { a.textContent = CFG[k]; a.href = 'mailto:' + CFG[k]; }
      var s = el.querySelector('[data-cfg-text]');
      if (s) s.textContent = CFG[k];
    });
    document.querySelectorAll('[data-cfg-address]').forEach(function (el) {
      el.textContent = CFG.fullAddress ? CFG.fullAddress + (CFG.pinCode ? ' - ' + CFG.pinCode : '') : CFG.addressLine;
    });
    // Free Google Maps link and optional embedded map (no API key needed)
    var addr = CFG.fullAddress ? CFG.fullAddress + (CFG.pinCode ? ' ' + CFG.pinCode : '') : (CFG.addressLine || '');
    document.querySelectorAll('[data-directions]').forEach(function (a) {
      if (addr) a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Lakshmi Sevai, ' + addr);
    });
    var box = document.getElementById('map-box');
    if (box && CFG.mapEmbedUrl) {
      var raw = String(CFG.mapEmbedUrl), mm = raw.match(/src\s*=\s*"([^"]+)"/);
      var url = (mm ? mm[1] : raw).trim().replace(/&amp;/g, '&');
      if (/^https:\/\/www\.google\.com\/maps\/embed\?/.test(url)) {
        var f = document.createElement('iframe');
        f.src = url; f.title = 'Map showing the location of Lakshmi Sevai';
        f.width = '100%'; f.height = '360'; f.style.border = '0'; f.loading = 'lazy';
        f.referrerPolicy = 'no-referrer-when-downgrade'; f.allowFullscreen = true;
        box.appendChild(f); box.hidden = false;
      }
    }
  }

  /* ---------- Analytics (only if an ID is configured) ---------- */
  function initAnalytics() {
    var id = CFG.analyticsId;
    if (!id || !/^G-[A-Z0-9]+$/i.test(id)) return;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id);
  }

  /* ---------- Reviews (real reviews only, from data/reviews.json) ---------- */
  function initReviews() {
    var box = document.getElementById('reviews-list');
    if (!box) return;
    fetch(LS.base + 'data/reviews.json').then(function (r) { return r.json(); }).then(function (d) {
      var list = (d && d.reviews) || [];
      if (!list.length) return; // keep the static empty-state message
      box.className = 'grid cols-3';
      box.innerHTML = list.map(function (r) {
        var n = Math.max(0, Math.min(5, Number(r.rating) || 0));
        return '<figure class="card review" style="margin:0"><div class="stars" aria-label="' + n + ' out of 5">' +
          '\u2605'.repeat(n) + '\u2606'.repeat(5 - n) + '</div><blockquote style="margin:8px 0">' + LS.esc(r.text) +
          '</blockquote><figcaption><strong>' + LS.esc(r.name) + '</strong>' + (r.date ? ' <span class="muted">· ' + LS.esc(r.date) + '</span>' : '') + '</figcaption></figure>';
      }).join('');
    }).catch(function () {});
  }

  /* ---------- Enquiry forms: saved + emailed (fallback: WhatsApp) ---------- */
  function val(form, name) { var el = form.elements[name]; return el ? String(el.value || '').trim() : ''; }
  function submitEnquiry(form, kind, fields, waLines) {
    var btn = form.querySelector('button[type=submit]'), label = btn ? btn.textContent : '';
    var waUrl = LS.waLink(waLines.join('\n'));
    function fallback(msg) {
      var d = document.createElement('div'); d.className = 'notice err'; d.style.marginTop = '12px';
      d.innerHTML = LS.esc(msg) + ' <a class="btn wa sm" target="_blank" rel="noopener" href="' + waUrl + '">Send on WhatsApp instead</a>';
      var old = form.querySelector('.enq-msg'); if (old) old.remove();
      d.className += ' enq-msg'; form.appendChild(d);
    }
    if (!CFG.orderEndpoint) { window.open(waUrl, '_blank', 'noopener'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl && setTimeout(function () { ctrl.abort(); }, 20000);
    fields.kind = 'enquiry'; fields.form = kind;
    fetch(CFG.orderEndpoint, { method: 'POST', body: JSON.stringify(fields), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || j.ok !== true) throw new Error((j && j.error) || 'Could not send.');
        form.innerHTML = '<h2 style="font-size:1.4rem">Thank you, ' + LS.esc(fields.name) + '</h2>' +
          '<p><span class="status-pill ok">Enquiry received</span> &nbsp; Reference: <span class="copy-id">' + LS.esc(j.enquiryId) + '</span></p>' +
          '<p>We have emailed a confirmation to <strong>' + LS.esc(fields.email) + '</strong> (please also check your spam folder). We will contact you shortly.</p>' +
          '<p><a class="btn wa" target="_blank" rel="noopener" href="' + waUrl + '">Also message us on WhatsApp</a></p>';
        window.scrollTo(0, Math.max(0, form.getBoundingClientRect().top + window.pageYOffset - 100));
      })
      .catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = label; }
        fallback((err && err.name === 'AbortError') ? 'This is taking too long.' : (err && err.message) || 'We could not send your enquiry online.');
      })
      .finally(function () { if (timer) clearTimeout(timer); });
  }
  function initForms() {
    var wf = document.getElementById('wholesale-form');
    if (wf) wf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!wf.reportValidity()) return;
      var lines = ['*Wholesale / bulk enquiry - Lakshmi Sevai*',
        'Enquiry type: ' + val(wf, 'type'), 'Name: ' + val(wf, 'name'),
        'Business name: ' + (val(wf, 'business') || '-'), 'Mobile: ' + val(wf, 'mobile'), 'Email: ' + val(wf, 'email'),
        'City / State: ' + val(wf, 'city'), 'Product(s): ' + (val(wf, 'products') || '-'),
        'Quantity required: ' + val(wf, 'quantity'), 'Details: ' + (val(wf, 'message') || '-')];
      submitEnquiry(wf, 'wholesale', { type: val(wf, 'type'), name: val(wf, 'name'), business: val(wf, 'business'), mobile: val(wf, 'mobile'),
        email: val(wf, 'email'), city: val(wf, 'city'), products: val(wf, 'products'), quantity: val(wf, 'quantity'), message: val(wf, 'message') }, lines);
    });
    var cf = document.getElementById('contact-form');
    if (cf) cf.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!cf.reportValidity()) return;
      var lines = ['*Enquiry - Lakshmi Sevai*', 'Name: ' + val(cf, 'name'), 'Mobile: ' + val(cf, 'mobile'), 'Email: ' + val(cf, 'email'),
        'Topic: ' + val(cf, 'topic'), 'Message: ' + val(cf, 'message')];
      submitEnquiry(cf, 'contact', { name: val(cf, 'name'), mobile: val(cf, 'mobile'), email: val(cf, 'email'), topic: val(cf, 'topic'), message: val(cf, 'message') }, lines);
    });
  }

  /* ---------- Cart badge ---------- */
  LS.updateBadge = function () {
    var n = LS.cart ? LS.cart.count() : 0;
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = n; el.setAttribute('data-n', n);
    });
  };

  LS.onReady(function () {
    initHeader(); initFloat(); initFooter(); initAnalytics(); initReviews(); initForms();
    LS.updateBadge();
  });
  document.addEventListener('ls:cart', LS.updateBadge);
})();
