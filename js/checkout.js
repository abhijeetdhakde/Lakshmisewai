<!DOCTYPE html>
<html lang="en" data-base="">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checkout | Lakshmi Sevai</title>
<meta name="description" content="Place your Lakshmi Sevai vermicelli order request.">
<meta name="theme-color" content="#D97706">
<meta name="robots" content="noindex, follow">
<link rel="icon" href="assets/icon.png" type="image/png">
<link rel="stylesheet" href="css/style.css">
<!-- SEO:START -->
<!-- SEO:END -->
</head>
<body>
<!-- HEADER:START -->
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="index.html" aria-label="Lakshmi Sevai - home"><img src="assets/logo.png" alt="Lakshmi Sevai" width="144" height="40"></a>
    <nav id="main-nav" class="main-nav" aria-label="Main navigation">
      <a href="index.html" data-i18n="nav.home">Home</a>
      <a href="products.html" data-i18n="nav.shop">Shop</a>
      <a href="wholesale.html" data-i18n="nav.wholesale">Wholesale</a>
      <a href="about.html" data-i18n="nav.about">About Us</a>
      <a href="contact.html" data-i18n="nav.contact">Contact</a>
      <a href="faq.html" data-i18n="nav.faq">FAQ</a>
    </nav>
    <div class="header-actions">
      <button class="lang-toggle" type="button" aria-label="हिन्दी में देखें">हिन्दी</button>
      <a class="btn wa sm header-wa" href="https://wa.me/918815917136?text=Hello%20Lakshmi%20Sevai%2C%20I%20would%20like%20to%20order%20vermicelli." target="_blank" rel="noopener"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3z"/></svg><span data-i18n="nav.wa">WhatsApp</span></a>
      <a class="cart-link" href="cart.html" aria-label="Shopping cart"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM1 2v2h2l3.6 7.6-1.4 2.4A2 2 0 0 0 7 17h12v-2H7.4l1.1-2h7.5a2 2 0 0 0 1.7-1l3.6-6.5A1 1 0 0 0 20.4 4H5.2l-.9-2H1z"/></svg><span class="cart-count" data-cart-count data-n="0">0</span></a>
    </div>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav" aria-label="Open menu"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg></button>
  </div>
</header>
<!-- HEADER:END -->
<main id="main">
<section class="page-head"><div class="container"><h1>Checkout</h1><p class="muted" style="margin:0">Your order request is sent to Lakshmi Sevai, who confirms it with you.</p></div></section>
<div class="container">
  <div id="checkout-issues"></div>
  <div id="checkout-empty" hidden><div class="card card-pad" style="text-align:center;margin:32px 0"><h2>Nothing to check out</h2><p class="muted">Your cart has no orderable items.</p><a class="btn" href="products.html">Continue Shopping</a></div></div>
  <div id="checkout-main" class="cart-layout" hidden>
    <form id="checkout-form" class="card card-pad" novalidate>
      <h2 style="font-size:1.4rem">Your details</h2>
      <div class="form-grid two">
        <div><label for="name">Full name <span class="req">*</span></label><input id="name" name="name" autocomplete="name" required><div class="field-error" id="err-name"></div></div>
        <div><label for="mobile">Mobile number <span class="req">*</span></label><input id="mobile" name="mobile" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit mobile number" required><div class="field-error" id="err-mobile"></div></div>
        <div class="full"><label for="email">Email (optional)</label><input id="email" name="email" type="email" autocomplete="email" placeholder="So we can email you the order details"><div class="field-error" id="err-email"></div></div>
        <div class="full"><label style="display:flex;gap:10px;align-items:flex-start;font-weight:400"><input type="checkbox" id="mkt" name="mkt" style="width:auto;margin-top:4px"><span>I am happy to receive offers and updates from Lakshmi Sevai on WhatsApp or email (optional).</span></label></div>
        <div class="full"><label for="address">Complete delivery address <span class="req" data-req="address">*</span></label><textarea id="address" name="address" autocomplete="street-address" required></textarea><div class="field-error" id="err-address"></div></div>
        <div><label for="city">City <span class="req" data-req="city">*</span></label><input id="city" name="city" autocomplete="address-level2" required><div class="field-error" id="err-city"></div></div>
        <div><label for="state">State <span class="req" data-req="state">*</span></label><select id="state" name="state" autocomplete="address-level1" required></select><div class="field-error" id="err-state"></div></div>
        <div><label for="pin">PIN code <span class="req" data-req="pin">*</span></label><input id="pin" name="pin" inputmode="numeric" maxlength="6" autocomplete="postal-code" required><div class="field-error" id="err-pin"></div></div>
      </div>
      <fieldset style="margin-top:18px"><legend>Payment method</legend><div id="pay-options"></div><div id="pay-info"></div></fieldset>
      <div style="margin-top:14px"><label for="notes">Special instructions (optional)</label><textarea id="notes" name="notes" maxlength="500"></textarea></div>
      <div class="hp" aria-hidden="true"><label for="website">Leave this field empty</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
      <p class="muted" style="font-size:.88rem">This is an order request. It becomes a confirmed order only after Lakshmi Sevai confirms it with you. Do not enter UPI PINs or banking passwords anywhere on this website.</p>
      <button id="place-order" class="btn block" type="submit">Place order request</button>
    </form>
    <aside id="order-summary" class="card card-pad summary" aria-label="Order summary"></aside>
  </div>
  <section id="confirmation" hidden aria-live="polite"></section>
</div>
</main>
<!-- FOOTER:START -->
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <a class="footer-logo" href="index.html"><img src="assets/logo.png" alt="Lakshmi Sevai" width="144" height="40" loading="lazy"></a>
        <p>Lakshmi Sevai is a vermicelli (sevai) manufacturer and seller based in Bhadugaon, Harda, Madhya Pradesh, India.</p>
      </div>
      <div>
        <h4 data-i18n="foot.products">Products</h4>
        <ul>
        <li><a href="products.html?category=Maida%20Sewai">Maida Sewai</a></li>
        <li><a href="products.html?category=Rawa%20Sewai">Rawa Sewai</a></li>
        <li><a href="products.html?category=Aata%20Maida%20Sevai">Aata Maida Sevai</a></li>
        <li><a href="products.html?category=Rawa%20Aata%20Sewai">Rawa Aata Sewai</a></li>
          <li><a href="wholesale.html">Wholesale &amp; bulk orders</a></li>
        </ul>
      </div>
      <div>
        <h4 data-i18n="foot.policies">Policies</h4>
        <ul>
          <li><a href="shipping-policy.html">Shipping &amp; Delivery</a></li>
          <li><a href="return-policy.html">Returns &amp; Refunds</a></li>
          <li><a href="privacy-policy.html">Privacy Policy</a></li>
          <li><a href="terms.html">Terms &amp; Conditions</a></li>
          <li><a href="faq.html">FAQ</a></li>
        </ul>
      </div>
      <div>
        <h4 data-i18n="foot.contact">Contact</h4>
        <ul>
          <li>Phone: <a href="tel:+918815917136">+91 88159 17136</a></li>
          <li>WhatsApp: <a href="https://wa.me/918815917136" target="_blank" rel="noopener">+91 88159 17136</a></li>
          <li data-cfg-show="email" hidden>Email: <a data-cfg-mail href="#"></a></li>
          <li><span data-cfg-address>Bhadugaon, Harda, Madhya Pradesh, India</span></li>
          <li id="reg-info">Government registered business</li>
        </ul>
      </div>
    </div>
    <p class="copyright">&copy; <span data-year>2026</span> Lakshmi Sevai. All rights reserved. Prices are in Indian Rupees (INR).</p>
  </div>
</footer>
<!-- FOOTER:END -->
<script src="js/config.js" defer></script>
<script src="js/main.js" defer></script>
<script src="js/products.js" defer></script>
<script src="js/cart.js" defer></script>
<script src="js/checkout.js" defer></script>
</body>
</html>
