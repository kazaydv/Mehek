/**
 * Mehek order form → Google Sheet
 * Sheet columns: Date & Time | Name | Number | Email | Address | Package | Price | Notes / gift message | Site
 * The header row is created automatically if it's missing.
 *
 * After pasting: Save → Deploy → Manage deployments → ✏️ Edit → Version: New version →
 * Execute as: Me → Who has access: Anyone → Deploy.
 */

const SHEET_ID = '1xXG3ut65NnqQXycG5QNrpKJ5UoN_DnIqVI7MinZv-6w';   // "Mehek Orders"
const HEADERS = ['Date & Time', 'Name', 'Number', 'Email', 'Address', 'Package', 'Price', 'Notes / gift message', 'Site'];

// Prices are set here, on the server, so nobody can change them from the browser.
const PRICES = { '1 box (3 ties)': 449, '2 boxes (6 ties)': 799, '3 boxes (9 ties)': 1099 };
const FREE_DELIVERY_FROM = 600;
const DELIVERY_FEE = 59;
const SCENTS = ['Gulab (rose)', 'Lavender', 'Osmanthus', 'Mix'];
const PAYMENTS = ['Cash on Delivery', 'UPI'];

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.website) return reply({ ok: true });                     // spam bot filled the hidden field

    const price = PRICES[p.pack];
    if (!price) return reply({ ok: false, error: 'Unknown pack: ' + p.pack });
    if (SCENTS.indexOf(p.scent) < 0) return reply({ ok: false, error: 'Unknown scent: ' + p.scent });
    if (PAYMENTS.indexOf(p.payment) < 0) return reply({ ok: false, error: 'Unknown payment: ' + p.payment });
    const phone = String(p.phone || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(phone)) return reply({ ok: false, error: 'Invalid phone number' });

    const total = price + (price >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE);
    const address = [clean(p.address), clean(p.city)].filter(String).join(', ') + (p.pincode ? ' - ' + clean(p.pincode) : '');

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = getSheet();
      sheet.appendRow([
        new Date(),                         // Date & Time
        clean(p.name),                      // Name
        "'" + phone,                        // Number (kept as text)
        clean(p.email),                     // Email (optional — blank if they skipped it)
        address,                            // Address
        p.pack + ' · ' + p.scent,           // Package
        total,                              // Price (₹, incl. delivery)
        clean(p.notes),                     // Notes / gift message
        clean(p.source) || 'direct'         // Site (ad / where they came from)
      ]);
      const row = sheet.getLastRow();
      sheet.getRange(row, 1).setNumberFormat('dd-mmm-yyyy hh:mm am/pm');
      sheet.getRange(row, 7).setNumberFormat('₹#,##0');
    } finally {
      lock.releaseLock();
    }
    return reply({ ok: true, orderId: p.orderId });
  } catch (err) {
    console.error(err);                     // see Apps Script → Executions
    return reply({ ok: false, error: String(err && err.message || err) });
  }
}

// Opening the /exec URL in a browser checks the connection and sets up the header row.
function doGet() {
  try {
    const sheet = getSheet();
    return reply({ ok: true, message: 'Mehek order form is connected.', sheet: sheet.getParent().getName() });
  } catch (err) {
    return reply({ ok: false, error: 'Script is live but cannot open the sheet: ' + (err && err.message || err) });
  }
}

// First tab of the sheet, with the header row guaranteed.
function getSheet() {
  const sheet = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  ensureHeader(sheet);
  return sheet;
}

function ensureHeader(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 0) {
    const width = Math.max(sheet.getLastColumn(), HEADERS.length);
    const current = sheet.getRange(1, 1, 1, width).getValues()[0].map(String);
    const matches = HEADERS.every((h, i) => current[i] === h) && current.slice(HEADERS.length).every(v => v === '');
    if (matches) return;                    // header already correct
    if (lastRow > 1) return;                // orders exist under a different header: don't touch them
    sheet.getRange(1, 1, 1, width).clearContent();   // only an old header, no orders: replace it
  }
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sheet.setFrozenRows(1);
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
