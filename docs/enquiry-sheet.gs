/**
 * ANLYTICS enquiry tracker: a private Google Sheet that receives every
 * website enquiry as a new row, with a status column Alish updates by hand.
 * Free, private to your Google account, no database to run.
 *
 * Setup (about 10 minutes, full steps in docs/SETUP.md, section "Enquiry tracker"):
 *   1. Create a Google Sheet, then Extensions > Apps Script.
 *   2. Replace the editor contents with this file and save.
 *   3. Project Settings > Script properties > add ENQUIRY_WEBHOOK_SECRET
 *      with a long random value (the same value goes into Vercel).
 *   4. Run the "setup" function once and accept the permission prompt.
 *   5. Deploy > New deployment > Web app: Execute as "Me",
 *      Who has access "Anyone". Copy the web app URL into Vercel as
 *      ENQUIRY_WEBHOOK_URL.
 *
 * "Anyone" only means the URL accepts requests: without the secret every
 * request is refused, and the sheet itself stays private to you.
 */

const SHEET_NAME = "Enquiries";
const STATUSES = ["New", "Contacted", "Qualified", "Proposal sent", "Accepted", "Closed"];

// [header, field in the website's JSON] - the order of the columns.
const COLUMNS = [
  ["Received", "receivedAt"],
  ["Reference", "ref"],
  ["Status", "status"],
  ["Type", "label"],
  ["Company", "company"],
  ["Name", "name"],
  ["Position", "position"],
  ["Email", "email"],
  ["Service", "service"],
  ["Company size", "size"],
  ["Timeline", "timeline"],
  ["Current tools", "tools"],
  ["Message", "message"],
  ["Details", "details"],
  ["Language", "locale"],
  ["Page", "page"],
  ["Next step", null],
  ["Notes", null],
];

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "invalid json" });
  }
  const secret = PropertiesService.getScriptProperties().getProperty("ENQUIRY_WEBHOOK_SECRET");
  if (!secret || body.secret !== secret) return reply({ ok: false, error: "forbidden" });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = sheetOrSetup();
    // The website may retry: never add the same reference twice.
    const last = sheet.getLastRow();
    if (last > 1) {
      const refs = sheet.getRange(2, 2, last - 1, 1).getValues().map((r) => r[0]);
      if (refs.indexOf(body.ref) !== -1) return reply({ ok: true, duplicate: true });
    }
    const row = COLUMNS.map(([, key]) => {
      if (!key) return "";
      if (key === "receivedAt") return body.receivedAt ? new Date(body.receivedAt) : new Date();
      return safe(body[key]);
    });
    sheet.appendRow(row);
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

/** Run once from the editor: creates the sheet, headers, status dropdown and colours. */
function setup() {
  sheetOrSetup();
}

function sheetOrSetup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (sheet) return sheet;
  sheet = book.insertSheet(SHEET_NAME, 0);
  sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS.map(([h]) => h)]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(2);
  sheet.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm");
  sheet.getRange("M:N").setWrap(true);
  sheet.setColumnWidths(1, COLUMNS.length, 140);
  sheet.setColumnWidth(13, 360);

  const status = sheet.getRange(2, 3, sheet.getMaxRows() - 1, 1);
  status.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  const colour = (text, bg) =>
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text).setBackground(bg).setRanges([status]).build();
  sheet.setConditionalFormatRules([
    colour("New", "#d9f3f6"),
    colour("Contacted", "#fff4d6"),
    colour("Qualified", "#e6f0ff"),
    colour("Proposal sent", "#efe6ff"),
    colour("Accepted", "#ddf5e3"),
    colour("Closed", "#eeeeee"),
  ]);
  return sheet;
}

/** Text from the website, made safe for a spreadsheet: never runs as a formula. */
function safe(value) {
  if (value === undefined || value === null) return "";
  const text = String(value).slice(0, 5000);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
