/**
 * Google Apps Script — Nawaknow Media (nawaknow.id@gmail.com)
 *
 * Cara pakai:
 * 1. Buka Google Sheet baru untuk Nawaknow Media.
 * 2. Klik menu Extensions > Apps Script.
 * 3. Paste seluruh kode ini, simpan, lalu jalankan `setupSheets()` sekali.
 * 4. Pasang Trigger (ikon jam) untuk menjalankan `syncPressReleasesFromGmail()` setiap 1 jam.
 * 5. Publish tab `WebFeed` ke Web sebagai CSV (File > Share > Publish to web > CSV),
 *    lalu masukkan URL CSV tersebut ke `.env.local` sebagai `NAWAKNOW_SHEET_CSV_URL=...`.
 */

const SHEET_NAME = "WebFeed";
const GMAIL_QUERY =
  '(subject:"Nowuknow_" OR subject:"Press Release" OR subject:"Rilis" OR subject:"Media Partner") newer_than:30d';

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Date",
      "Title",
      "Excerpt",
      "URL",
      "Category",
      "Source",
      "MessageId",
    ]);
  }
}

function extractFirstUrl(text) {
  const match = (text || "").match(/https?:\/\/[^\s)>\]]+/i);
  return match ? match[0] : "https://www.instagram.com/nawaknow/";
}

function syncPressReleasesFromGmail() {
  setupSheets();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME);

  const existingIds = new Set(
    sheet
      .getRange(2, 7, Math.max(sheet.getLastRow() - 1, 1), 1)
      .getValues()
      .flat()
      .filter(Boolean)
  );

  const threads = GmailApp.search(GMAIL_QUERY, 0, 20);
  threads.forEach((thread) => {
    const msg = thread.getMessages()[0];
    const msgId = msg.getId();
    if (existingIds.has(msgId)) return;

    const subject = msg.getSubject() || "Press Release";
    const date = msg.getDate().toISOString();
    const sender = msg.getFrom().replace(/<.*?>/g, "").trim() || "Email PR";
    const body = (msg.getPlainBody() || "").replace(/\s+/g, " ").trim();
    const excerpt = body.length > 160 ? body.slice(0, 157) + "..." : body;
    const link = extractFirstUrl(body);
    const category = /konser|gig|fest|tour|showcase/i.test(subject + " " + body)
      ? "Pendar Panggung Lokal"
      : "NawRELEASE!";

    sheet.appendRow([
      date,
      subject,
      excerpt,
      link,
      category,
      "Email PR (" + sender + ")",
      msgId,
    ]);
  });
}
