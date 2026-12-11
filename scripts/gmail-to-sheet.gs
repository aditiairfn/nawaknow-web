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

function detectCategory(subject, body) {
  const titleText = (subject || "").toLowerCase();
  const leadText = (body || "").slice(0, 350).toLowerCase();

  const releasePattern =
    /\b(single|album|ep|mini\s+album|lagu\s+baru|rilis\s+lagu|music\s+video|video\s+musik|mv|debut|track|remix)\b/i;
  const stagePattern =
    /\b(konser|gigs?|festival|fest|tur\b|tour\b|showcase|lineup|line-up|tiket|ticket|panggung|jadwal\s+manggung|live\s+in)\b/i;

  if (stagePattern.test(titleText)) {
    return "Pendar Panggung Lokal";
  }
  if (releasePattern.test(titleText)) {
    return "NawRELEASE!";
  }
  if (stagePattern.test(leadText) && !releasePattern.test(leadText)) {
    return "Pendar Panggung Lokal";
  }
  return "NawRELEASE!";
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
    const category = detectCategory(subject, body);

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
