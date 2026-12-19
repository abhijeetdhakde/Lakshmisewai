/**
 * Lakshmi Sevai - free order endpoint using Google Sheets + Google Apps Script.
 *
 * What it does: receives the order request sent by checkout.html, saves one row
 * per order in a Google Sheet, optionally emails you, and replies {"ok": true}.
 * The website only shows "Order request received" when it gets that reply.
 *
 * SETUP (about 10 minutes, free) - full steps are in README.md:
 *  1. Create a new Google Sheet (name it e.g. "Lakshmi Sevai Orders").
 *  2. In the sheet: Extensions > Apps Script. Delete the sample code, paste this file.
 *  3. Set NOTIFY_EMAIL below (leave "" for no email).
 *  4. Deploy > New deployment > type "Web app".
 *       Execute as: Me      Who has access: Anyone
 *  5. Authorise when asked, then copy the Web app URL (ends in /exec).
 *  6. Paste that URL into js/config.js as "orderEndpoint".
 *
 * After you EDIT this script you must create a NEW deployment version
 * (Deploy > Manage deployments > Edit > New version) for changes to go live.
 */

var NOTIFY_EMAIL = "";           // e.g. "owner@example.com"; "" = no email
var SHEET_NAME   = "Orders";

var HEADERS = ["Received at", "Order ID", "Name", "Mobile", "Address", "City", "State", "PIN",
               "Items", "Subtotal (INR)", "Shipping", "Total (INR)", "Total note",
               "Payment method", "UPI reference", "Instructions", "Status", "Site"];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var order = JSON.parse(e.postData.contents);
    validate_(order);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }

    var items = order.items.map(function (i) {
      return i.name + " " + i.size + " (" + i.sku + ") x " + i.quantity + " = " + i.lineTotal;
    }).join("\n");
    var c = order.customer;

    sheet.appendRow([
      new Date(), clean_(order.orderId), clean_(c.name), "'" + clean_(c.mobile), clean_(c.address), clean_(c.city),
      clean_(c.state), "'" + clean_(c.pin), clean_(items), order.subtotal,
      order.shipping === null ? "To be confirmed" : order.shipping, order.total, clean_(order.totalNote),
      clean_(order.paymentMethod), clean_(order.upiReference), clean_(order.instructions),
      "New - awaiting confirmation", clean_(order.site)
    ]);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, "New order request " + order.orderId + " - Lakshmi Sevai",
        "Customer: " + c.name + "\nMobile: " + c.mobile + "\n\nItems:\n" + items +
        "\n\nTotal: " + order.total + (order.totalNote ? " (" + order.totalNote + ")" : "") +
        "\nPayment: " + order.paymentMethod +
        "\nAddress: " + [c.address, c.city, c.state, c.pin].join(", ") +
        "\nInstructions: " + (order.instructions || "-") +
        "\n\nThis is an order REQUEST. Contact the customer to confirm it.");
    }
    return json_({ ok: true, orderId: order.orderId });
  } catch (err) {
    return json_({ ok: false, error: "Order could not be saved." });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Visiting the URL in a browser shows that the endpoint is alive.
function doGet() {
  return json_({ ok: true, service: "Lakshmi Sevai order endpoint" });
}

function validate_(o) {
  if (!o || !o.orderId || !o.customer || !o.customer.name || !o.customer.mobile) throw new Error("bad order");
  if (!o.items || !o.items.length || o.items.length > 50) throw new Error("bad items");
  if (!/^[6-9]\d{9}$/.test(String(o.customer.mobile))) throw new Error("bad mobile");
}

// Stop spreadsheet formula injection from customer-typed text.
function clean_(v) {
  var s = String(v == null ? "" : v).slice(0, 1000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
