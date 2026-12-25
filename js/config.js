// ============================================================
//  LAKSHMI SEVAI - SITE SETTINGS
//  Edit the values below. Keep the quotes and commas.
//  Only full-line // comments are allowed in this file
//  (tools/build.py reads it too).
//  After changing siteUrl / shipping, run: python3 tools/build.py
// ============================================================
window.LS_CONFIG = {
  "siteName": "Lakshmi Sevai",

  // Final public address of the website, with no trailing slash.
  // GitHub Pages example: https://YOUR-USERNAME.github.io/lakshmi-sevai
  // Custom domain example: https://www.yourdomain.in
  "siteUrl": "https://abhijeetdhakde.github.io/Lakshmisewai/",

  // WhatsApp number in international format, digits only.
  "whatsappNumber": "918815917136",
  "phoneDisplay": "+91 88159 17136",

  // Unknown details are left blank on purpose. Fill in only what is true.
  "email": "lakshamisewai@gmail.com",
  "addressLine": "Bhadugaon, Harda, Madhya Pradesh, India",
  "fullAddress": "0206 kirar Mohallah Bhadugaon Rahatgaom Harda",
  "pinCode": "461228",
  "businessHours": "Monday to Sunday 8 AM - 6 PM",
  "mapEmbedUrl": "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d4959.044943129199!2d77.32665367637186!3d22.336553779660775!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x397d9b41859b198d%3A0x8735b93b963aaa0!2sLakshmi%20sevai!5e1!3m2!1sen!2sin!4v1798174306099!5m2!1sen!2sin",

  // Verified registration numbers only. Leave blank if unsure.
  "registrations": {
    "udyam": "",
    "fssai": ""
  },

  // Shipping. flatRate: number in INR, or null if charges are decided per order.
  // freeAboveAmount: order subtotal (INR) above which shipping is free, or null.
  "shipping": {
    "flatRate": 70,
    "freeAboveAmount": null,
    "note": "Shipping charges and delivery time are confirmed by Lakshmi Sevai for your location."
  },

  // Payment options shown at checkout. Set to false anything you do not offer.
  // No online payment gateway is used. UPI is a manual arrangement.
  "payments": {
    "cashOnDelivery": true,
    "cashOnCollection": true,
    "upi": {
      "enabled": true,
      // Your real UPI ID, e.g. name@bank. Leave blank until you have it.
      "upiId": "8815917136@ybl",
      "payeeName": "Lakshmi Sevai",
      // Optional path to your UPI QR image, e.g. assets/upi-qr.png
     "qrImage": "",
"showUpiId": true
    }
  },

  // Order submission endpoint (see README, "Order endpoint").
  // Example: a Google Apps Script web app URL. Leave blank to disable
  // online submission (checkout then offers only the WhatsApp handoff).
  "orderEndpoint": "https://script.google.com/macros/s/AKfycbxHCd32HNG87jmtpkRJa4zFSaZJwYEo0fNU85n3E9yzfoSp3EZJpxPRTYPHfk_BbAvslg/exec",

  // Google Analytics 4 measurement ID such as G-XXXXXXXXXX. Blank = off.
  "analyticsId": "G-BR0VS1MQJR",

  // Google Search Console HTML-tag verification code (content value only).
  // Blank = off. Run build.py after setting it.
  "googleSiteVerification": ""
};
