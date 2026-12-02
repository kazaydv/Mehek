/**
 * Mehek order form → Google Sheet
 * Paste this into the "Mehek Orders" sheet: Extensions → Apps Script → replace Code.gs → Save → Deploy.
 * Then run setupHeaders() once (pick it in the function dropdown and press Run) — it writes
 * the header row below if row 1 is empty, so Email and the gift message always land in their own columns.
 * Columns (row 1): Timestamp | Order ID | Name | Phone | Email | Address | City | Pincode | Pack |
 *                  Scent | Quantity | Price (₹) | Delivery (₹) | Total (₹) | Payment | Notes / gift message | Source | Status
 *
 * The form sends Email (optional field) and Notes / gift message (the "Note or gift message" field)
 * with every order, and doPost writes both into the sheet — nothing on the landing page needs to change.
 */

// Prices are set here, on the server, so nobody can change them from the browser.
const PRICES = { '1 box (3 ties)': 449, '2 boxes (6 ties)': 799, '3 boxes (9 ties)': 1099 };
const FREE_DELIVERY_FROM = 600;
const DELIVERY_FEE = 59;
const SCENTS = ['Gulab (rose)', 'Lavender', 'Osmanthus', 'Mix'];
const PAYMENTS = ['Cash on Delivery', 'UPI'];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return reply({ ok: true });              // spam bot filled the hidden field

  const price = PRICES[p.pack];
  if (!price || SCENTS.indexOf(p.scent) < 0 || PAYMENTS.indexOf(p.payment) < 0) {
    return reply({ ok: false, error: 'bad order' });
  }
  const phone = String(p.phone || '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) return reply({ ok: false, error: 'bad phone' });

  const delivery = price >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    sheet.appendRow([
      new Date(),
      clean(p.orderId),
      clean(p.name),
      "'" + phone,                      // keep as text so the number isn't reformatted
      clean(p.email),
      clean(p.address),
      clean(p.city),
      "'" + clean(p.pincode),
      p.pack,
      p.scent,
      1,
      price,
      delivery,
      price + delivery,
      p.payment,
      clean(p.notes),
      clean(p.source),
      'New'
    ]);
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true, orderId: p.orderId });
}

// Run once after pasting this file: writes the header row (row 1) if it is empty.
// Email is column E, Notes / gift message is column Q.
function setupHeaders() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getRange(1, 1).getValue()) return;   // headers already there, do nothing
  sheet.getRange(1, 1, 1, 18).setValues([[
    'Timestamp', 'Order ID', 'Name', 'Phone', 'Email', 'Address', 'City', 'Pincode', 'Pack',
    'Scent', 'Quantity', 'Price (₹)', 'Delivery (₹)', 'Total (₹)', 'Payment',
    'Notes / gift message', 'Source', 'Status'
  ]]);
}

// Opening the web-app URL in a browser shows this, so you can check it's live.
function doGet() {
  return reply({ ok: true, message: 'Mehek order form is connected.' });
}

// Trim, cap length, and stop text that starts with = + - @ from running as a spreadsheet formula.
function clean(v) {
  let s = String(v == null ? '' : v).trim().slice(0, 500);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
