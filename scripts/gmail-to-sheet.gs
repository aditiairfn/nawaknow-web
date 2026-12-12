const SHEET_NAME = "WebFeed";
const KURASI_WEB_SHEET_NAME = "KurasiWeb";
const DRAFT_SHEET_NAME = "DraftKurasi";
const SUBSCRIBERS_SHEET_NAME = "Subscribers";
const ADS_SHEET_NAME = "Ads";
const COVER_FOLDER_NAME = "Nawaknow Public Press Covers";
const GMAIL_QUERY =
  'in:anywhere -in:trash -in:spam -from:me (subject:("Nowuknow_" OR "Press Release" OR "Siaran Pers" OR "Rilis" OR "Media Partner" OR "Press Kit" OR "Lagu Baru" OR "New Single" OR "New Release" OR "Music Video" OR "Single" OR "Album" OR "Konser" OR "Showcase" OR "Festival" OR "Gigs" OR "Tour") OR "Press Kit" OR "Press Release" OR "Siaran Pers") newer_than:30d';

const RSS_FEEDS = [
  // Media Musik & Kultur Indonesia
  { name: "Pophariini", url: "https://pophariini.com/feed/", category: "NawaKNOW News", lang: "id" },
  { name: "Whiteboard Journal", url: "https://www.whiteboardjournal.com/feed/", category: "NawaKNOW News", lang: "id" },
  { name: "ParaPOP", url: "https://parapop.net/feed/", category: "NawaKNOW News", lang: "id" },
  { name: "Cultura Music", url: "https://cultura.id/music/feed/", category: "NawaKNOW News", lang: "id" },
  { name: "SoundCorners", url: "https://soundcorners.com/feed/", category: "NawaKNOW News", lang: "id" },
  // Media Musik Internasional (Auto-translate ke ID)
  { name: "NME Music", url: "https://www.nme.com/news/music/feed", category: "NawaKNOW News", lang: "en" },
  { name: "Pitchfork", url: "https://pitchfork.com/feed/feed-news/rss", category: "NawaKNOW News", lang: "en" },
  { name: "Consequence", url: "https://consequence.net/feed/", category: "NawaKNOW News", lang: "en" },
  { name: "Stereogum", url: "https://www.stereogum.com/feed/", category: "NawaKNOW News", lang: "en" },
  { name: "BrooklynVegan", url: "https://www.brooklynvegan.com/feed/", category: "NawaKNOW News", lang: "en" },
  { name: "Rolling Stone Music", url: "https://www.rollingstone.com/music/music-news/feed/", category: "NawaKNOW News", lang: "en" },
  { name: "Billboard", url: "https://www.billboard.com/feed/", category: "NawaKNOW News", lang: "en" },
  { name: "Spin", url: "https://www.spin.com/feed/", category: "NawaKNOW News", lang: "en" },
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Nawaknow Editorial")
    .addItem("Tarik Berita Lokal & Luar ke Draft", "syncLocalRssToDrafts")
    .addItem("Terbitkan Draft (Status = PUBLISH)", "publishApprovedDrafts")
    .addSeparator()
    .addItem("Sinkronkan Email PR Sekarang", "syncPressReleasesFromGmail")
    .addItem("Pasang Trigger Otomatis (Tiap 3 Jam)", "setupAutoSyncTriggers")
    .addItem("Bersihkan Berita Pendek (< 900 Karakter)", "cleanShortDrafts")
    .addItem("Bersihkan Berita Duplikat (Topik Sama)", "cleanDuplicateDrafts")
    .addItem("Siapkan Tab Iklan (Ads)", "setupAdsSheet_")
    .addToUi();
}

function setupAutoSyncTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach((t) => {
    const fn = t.getHandlerFunction();
    if (fn === "syncPressReleasesFromGmail" || fn === "syncLocalRssToDrafts") {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger("syncPressReleasesFromGmail")
    .timeBased()
    .everyHours(3)
    .create();
  ScriptApp.newTrigger("syncLocalRssToDrafts")
    .timeBased()
    .everyHours(3)
    .create();
  try {
    SpreadsheetApp.getUi().alert(
      "Trigger otomatis aktif! Email PR dan RSS akan di-sync otomatis setiap 3 jam."
    );
  } catch (e) {}
}

function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (sheet.getName() !== DRAFT_SHEET_NAME) return;
  if (e.range.getColumn() !== 1 || e.range.getRow() < 2) return;

  const val = String(e.value || "").trim().toUpperCase();
  if (val === "PUBLISH" || val === "PUBLISHED" || val === "SKIP" || val === "DRAFT" || e.range.getNumRows() > 1) {
    publishApprovedDrafts();
  }
}

function detectCategory_(title, body, fallback) {
  const titleText = String(title || "").toLowerCase();
  const leadText = String(body || "").slice(0, 350).toLowerCase();

  const newsPriorityPattern =
    /\b(meninggal|wafat|tutup\s+usia|berpulang|duka|belasungkawa|died|dies|death|passed\s+away|obituary|tribute|mengenang|penghargaan|award|awards|grammy|ami\s+awards|nominasi|pemenang|rekor|hall\s+of\s+fame|anniversary|dokumenter|documentary|memoar|memoir|bubar|hiatus|hengkang|keluar\s+dari|dipecat|gugatan|digugat|tuntutan|sengketa|hak\s+cipta|royalti|copyright|lawsuit|sued|ditangkap|arrested|penjara|sidang|skandal|kontroversi|boikot|klarifikasi|buka\s+suara|tanggapi|kritik|wawancara|interview|viral|akuisisi|katalog\s+musik|sakit|dirawat|kecelakaan|menikah|cerai)\b/i;
  if (newsPriorityPattern.test(titleText)) {
    return "NawaKNOW News";
  }

  const releasePattern =
    /\b(rilis|merilis|single|singel|album|ep\b|mini\s+album|lagu\s+baru|debut|meluncurkan|video\s+klip|musik\s+video|music\s+video|mv\b|track|remix)\b/i;
  const stagePattern =
    /\b(konser|panggung|gelaran|pertunjukan|festival|fest\b|gigs?|tour|tur|showcase|tiket|ticket|lineup|line-up|penutupan|jadwal\s+manggung|live\s+in)\b/i;

  if (stagePattern.test(titleText)) {
    return "Pendar Panggung Lokal";
  }
  if (releasePattern.test(titleText)) {
    return "NawRELEASE!";
  }
  if (newsPriorityPattern.test(leadText)) {
    return "NawaKNOW News";
  }
  if (stagePattern.test(leadText) && !releasePattern.test(leadText)) {
    return "Pendar Panggung Lokal";
  }
  if (releasePattern.test(leadText)) {
    return "NawRELEASE!";
  }
  return fallback || "NawaKNOW News";
}

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Date",
      "Title",
      "Excerpt",
      "URL",
      "Category",
      "Source",
      "MessageId",
      "FullBody",
      "ImageUrl",
    ]);
  } else {
    if (!sheet.getRange(1, 8).getValue()) sheet.getRange(1, 8).setValue("FullBody");
    if (!sheet.getRange(1, 9).getValue()) sheet.getRange(1, 9).setValue("ImageUrl");
  }
  return sheet;
}

function setupKurasiWebSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(KURASI_WEB_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(KURASI_WEB_SHEET_NAME);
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
      "FullBody",
      "ImageUrl",
      "ImageCredit",
    ]);
  } else if (!sheet.getRange(1, 10).getValue()) {
    sheet.getRange(1, 10).setValue("ImageCredit");
  }
  return sheet;
}

function setupDraftSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(DRAFT_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(DRAFT_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Status",
      "Date",
      "Title",
      "Excerpt",
      "URL",
      "Category",
      "Source",
      "MessageId",
      "FullBody",
      "ImageUrl",
      "ImageCredit",
    ]);
    const statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(["DRAFT", "PUBLISH", "PUBLISHED", "SKIP"], true)
      .build();
    sheet.getRange("A2:A500").setDataValidation(statusRule);

    const catRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(
        ["NawRELEASE!", "Pendar Panggung Lokal", "NawaKNOW News"],
        true
      )
      .build();
    sheet.getRange("F2:F500").setDataValidation(catRule);
  } else if (!sheet.getRange(1, 11).getValue()) {
    sheet.getRange(1, 11).setValue("ImageCredit");
  }
  return sheet;
}

function getOrCreateCoverFolder() {
  const folders = DriveApp.getFoldersByName(COVER_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  const folder = DriveApp.createFolder(COVER_FOLDER_NAME);
  folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return folder;
}

function extractDriveFolderId(text) {
  const match = (text || "").match(
    /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/i
  );
  return match ? match[1] : null;
}

function extractDriveFileId(text) {
  const match = (text || "").match(
    /drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/i
  );
  return match ? match[1] : null;
}

function findMediaKitAssets(folderId, depth) {
  const result = { imageFile: null, docText: "" };
  if (!folderId || depth > 2) return result;

  try {
    const folder = DriveApp.getFolderById(folderId);
    const files = folder.getFiles();
    const candidates = [];

    while (files.hasNext()) {
      const f = files.next();
      const mime = (f.getMimeType() || "").toLowerCase();
      const isImage =
        mime.indexOf("image/") === 0 ||
        /\.(jpe?g|png|webp)$/i.test(f.getName());

      if (isImage && f.getSize() > 3000) {
        candidates.push(f);
      } else if (!result.docText && mime === "application/vnd.google-apps.document") {
        try {
          result.docText = DocumentApp.openById(f.getId()).getBody().getText() || "";
        } catch (e) {}
      }
    }

    if (candidates.length > 0) {
      const preferred = candidates.find((f) =>
        /cover|artwork|art|foto|photo|press|poster/i.test(f.getName())
      );
      result.imageFile = preferred || candidates[0];
    }

    if (!result.imageFile || !result.docText) {
      const subs = folder.getFolders();
      while (subs.hasNext()) {
        const subRes = findMediaKitAssets(subs.next().getId(), depth + 1);
        if (!result.imageFile && subRes.imageFile) result.imageFile = subRes.imageFile;
        if (!result.docText && subRes.docText) result.docText = subRes.docText;
        if (result.imageFile && result.docText) break;
      }
    }
  } catch (e) {}

  return result;
}

function publishCoverBlob(blob, name) {
  const folder = getOrCreateCoverFolder();
  const copy = folder.createFile(blob.setName(name));
  copy.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return "https://drive.google.com/thumbnail?id=" + copy.getId() + "&sz=w1200";
}

function resolveCoverImage(msg, msgId, driveAssets) {
  try {
    if (driveAssets && driveAssets.imageFile) {
      return publishCoverBlob(
        driveAssets.imageFile.getBlob(),
        msgId + "-" + driveAssets.imageFile.getName()
      );
    }

    const atts = msg.getAttachments({
      includeInlineImages: true,
      includeAttachments: true,
    });
    const img = atts.find(
      (a) =>
        ((a.getContentType() || "").indexOf("image/") === 0 ||
          /\.(jpe?g|png|webp)$/i.test(a.getName() || "")) &&
        a.getSize() > 3000
    );
    if (img) {
      const ext = (img.getContentType().split("/")[1] || "jpg").split(";")[0];
      return publishCoverBlob(img.copyBlob(), msgId + "." + ext);
    }

    const rawAll = (msg.getPlainBody() || "") + "\n" + (msg.getBody() || "");
    const fileId = extractDriveFileId(rawAll);
    if (fileId) {
      const f = DriveApp.getFileById(fileId);
      if ((f.getMimeType() || "").indexOf("image/") === 0) {
        return publishCoverBlob(f.getBlob(), msgId + "-" + f.getName());
      }
    }

    const html = msg.getBody() || "";
    const imgTags = html.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/gi) || [];
    for (let i = 0; i < imgTags.length; i++) {
      const m = imgTags[i].match(/src=["'](https?:\/\/[^"']+)["']/i);
      if (m && !/track|pixel|open\.gif|spacer|logo|icon/i.test(m[1])) {
        return m[1];
      }
    }
  } catch (e) {}
  return "";
}

function extractPublicMediaUrl(text) {
  const matches = (text || "").match(/https?:\/\/[^\s)>\]]+/gi) || [];
  return (
    matches.find((u) =>
      /open\.spotify\.com|youtu\.be|youtube\.com|music\.apple\.com/i.test(u)
    ) || ""
  );
}

function stripHtmlToParagraphs(html) {
  return (html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|div|br|li|h[1-6])>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&#8217;|&#8216;/gi, "'")
    .replace(/&#8220;|&#8221;/gi, '"')
    .replace(/The post .*? appeared first on .*?\./gi, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildCleanBody(msg, driveDocText) {
  let raw = (driveDocText || "").trim();
  if (!raw) {
    raw = (msg.getPlainBody() || "").trim();
    if (!raw || raw.indexOf("can't display HTML emails") !== -1) {
      raw = stripHtmlToParagraphs(msg.getBody() || "");
    }
  }
  return raw
    .replace(/\[image:[^\]]*\]/gi, "")
    .replace(/https?:\/\/drive\.google\.com[^\s)>\]]*/gi, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 4000);
}

function normalizeTitleKey_(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/^\s*(\[[^\]]+\]|\([^)]+\))\s*/g, "")
    .replace(/^\s*(siaran pers|press release|press kit|rilis baru)\s*[-–:]+\s*/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function extractStoryTokens_(title) {
  const stopWords = new Set([
    "the", "and", "for", "with", "from", "that", "this", "into", "over", "after", "about",
    "new", "announces", "announce", "announced", "shares", "share", "shared", "releases",
    "release", "released", "reveals", "reveal", "drops", "drop", "watch", "listen", "hear",
    "dan", "yang", "untuk", "dengan", "dari", "pada", "ini", "itu", "akan", "baru", "resmi",
    "siap", "siapkan", "rilis", "merilis", "umumkan", "mengumumkan", "bagikan", "membagikan",
    "gelar", "menggelar", "hadirkan", "menghadirkan", "gandeng", "gaet", "lewat", "dalam",
    "single", "singel", "album", "lagu", "track", "konser", "festival", "tour", "tur", "video",
    "musik", "music", "klip", "live", "show", "first", "pertama", "resminya", "resmikan"
  ]);
  const words = String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  return Array.from(new Set(words));
}

function isDuplicateStory_(title, knownTokenSets, knownTitleKeys) {
  const key = normalizeTitleKey_(title);
  if (key && knownTitleKeys && knownTitleKeys.has(key)) return true;
  const tokens = extractStoryTokens_(title);
  if (tokens.length < 2) return false;
  for (let i = 0; i < knownTokenSets.length; i++) {
    const other = knownTokenSets[i];
    if (!other || other.length < 2) continue;
    let shared = 0;
    for (let k = 0; k < tokens.length; k++) {
      if (other.indexOf(tokens[k]) !== -1) shared++;
    }
    const minLen = Math.min(tokens.length, other.length);
    if (shared >= 3 || (shared >= 2 && minLen <= 2)) {
      return true;
    }
  }
  return false;
}

function syncPressReleasesFromGmail() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;

  try {
    const sheet = setupSheets();
    const lastRow = sheet.getLastRow();

    const existingIds = new Set(
      lastRow > 1
        ? sheet.getRange(2, 7, lastRow - 1, 1).getValues().flat().filter(Boolean)
        : []
    );

    const existingTitles = new Set(
      lastRow > 1
        ? sheet
            .getRange(2, 2, lastRow - 1, 1)
            .getValues()
            .flat()
            .map(normalizeTitleKey_)
            .filter(Boolean)
        : []
    );

    let addedCount = 0;
    const threads = GmailApp.search(GMAIL_QUERY, 0, 30);
    threads.forEach((thread) => {
      const msg = thread.getMessages()[0];
      const msgId = msg.getId();
      const subject = msg.getSubject() || "Press Release";
      const titleKey = normalizeTitleKey_(subject);

      if (existingIds.has(msgId)) return;
      if (titleKey && existingTitles.has(titleKey)) return;

      existingIds.add(msgId);
      if (titleKey) existingTitles.add(titleKey);

      const rawAll = (msg.getPlainBody() || "") + "\n" + (msg.getBody() || "");
      const driveAssets = findMediaKitAssets(extractDriveFolderId(rawAll), 0);
      let finalTitle = subject;
      let fullBody = buildCleanBody(msg, driveAssets.docText);
      let flatBody = fullBody.replace(/\s+/g, " ").trim();
      let customExcerpt = "";
      const senderName = msg.getFrom().replace(/<.*?>/g, "").trim() || "Email PR";

      const rewrittenPr = rewriteNewsWithGemini_(subject, fullBody, senderName);
      if (rewrittenPr) {
        finalTitle = String(rewrittenPr.title || subject).trim();
        fullBody = String(rewrittenPr.body || fullBody).trim().slice(0, 4000);
        flatBody = fullBody.replace(/\s+/g, " ").trim();
        customExcerpt = String(rewrittenPr.excerpt || "").trim();
      }

      sheet.appendRow([
        msg.getDate().toISOString(),
        finalTitle,
        customExcerpt || (flatBody.length > 180 ? flatBody.slice(0, 177) + "..." : flatBody),
        extractPublicMediaUrl(rawAll),
        detectCategory_(finalTitle, flatBody, "NawRELEASE!"),
        "Email PR (" + senderName + ")",
        msgId,
        fullBody,
        resolveCoverImage(msg, msgId, driveAssets),
      ]);
      addedCount++;
    });
    Logger.log("syncPressReleasesFromGmail: " + threads.length + " thread cocok, +" + addedCount + " baris baru.");
    try {
      SpreadsheetApp.getUi().alert("Sinkronkan Email PR selesai: " + threads.length + " email cocok, +" + addedCount + " masuk ke WebFeed.");
    } catch (e) {}
  } finally {
    lock.releaseLock();
  }
}

function passesEditorialFilter_(rawTitle, rawCleanBody, isoDate) {
  const titleLower = String(rawTitle || "").toLowerCase();
  const bodyText = String(rawCleanBody || "").trim();
  const leadLower = bodyText.slice(0, 600).toLowerCase();

  if (bodyText.length < 900) return false;

  const publishedMs = new Date(isoDate).getTime();
  if (!isNaN(publishedMs) && Date.now() - publishedMs > 14 * 24 * 60 * 60 * 1000) {
    return false;
  }

  const excludePattern =
    /\b(sponsored|advertorial|partner\s+content|promo|giveaway|quiz|deals?|discount|gift\s+guide|merch|podcast\s*:|watch\s*:|movie|film\s+review|box\s+office|tv\s+show|anime|video\s+game|gaming)\b/i;
  if (excludePattern.test(titleLower)) return false;

  const musicPattern =
    /\b(musik|music|band|musisi|musician|penyanyi|singer|rapper|dj|produser|producer|lagu|song|track|single|singel|album|ep|lp|rilis|release|merilis|konser|concert|festival|fest|gig|gigs|tur|tour|panggung|stage|lineup|tiket|ticket|soundtrack|vinyl|rekaman|label|indie|rock|pop|jazz|hip-hop|r&b|elektronik|electronic|punk|metal|folk|shoegaze|mv|music\s+video|grammy|spotify|billboard)\b/i;
  if (!musicPattern.test(titleLower) && !musicPattern.test(leadLower)) {
    return false;
  }

  return true;
}

function cleanWebNoiseParagraphs_(text) {
  const noisePattern =
    /\b(add\s+.+\s+to\s+google|view\s+this\s+post|lihat\s+postingan|share\s+(on|via)|bagikan\s+(di|melalui)|tagged\s*:|ditandai\s*:|get\s+the\s+.*\s+digest|dapatkan\s+ringkasan|sign\s+up\s+for|subscribe\s+to|newsletter|copyright|all\s+rights\s+reserved|cookie\s+policy|advertisement|read\s+more\s*:?)\b/i;

  return String(text || "")
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length >= 50 && !noisePattern.test(p))
    .join("\n\n")
    .slice(0, 4000);
}

function buildRewritePrompt_(rawTitle, rawBody, sourceName) {
  return [
    "Kamu adalah editor berita musik independen Nawaknow Media (bahasa Indonesia natural, tajam, informatif, tidak kaku).",
    "Tulis ulang berita berikut berdasarkan fakta-fakta intinya SAJA dengan sudut pandang redaksi Nawaknow (JANGAN menerjemahkan kata per kata dan JANGAN menyalin kalimat asli).",
    "Abaikan teks UI seperti nama fotografer, tombol share, tag, ajakan newsletter, atau tautan.",
    "Wajib sebutkan nama media sumber ('" + sourceName + "') secara natural di dalam salah satu paragraf (misal: 'Melansir laporan " + sourceName + "...'), tanpa menyertakan URL.",
    "Keluarkan HANYA JSON valid dengan keys: title, excerpt (maks 160 karakter), body (3-4 paragraf dipisah newline ganda).",
    "",
    "Judul asli: " + rawTitle,
    "",
    "Materi:",
    rawBody.slice(0, 3500),
  ].join("\n");
}

function parseRewriteJson_(text) {
  if (!text) return null;
  const cleaned = String(text)
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && parsed.title && parsed.body) return parsed;
  } catch (e) {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        if (parsed && parsed.title && parsed.body) return parsed;
      } catch (e2) {}
    }
  }
  return null;
}

function rewriteNewsWithClario_(prompt, diagOut) {
  const props = PropertiesService.getScriptProperties();
  const clarioKey = props.getProperty("CLARIO_API_KEY");
  if (!clarioKey) return null;

  const customModel = (props.getProperty("CLARIO_MODEL") || "").trim();
  const models = customModel
    ? [customModel]
    : ["clario/gemini-3.7-flash-auto", "clario/glm-5.3-flash-auto", "clario/minimax-m3.1-flash", "clario/claude-sonnet-5"];

  for (let i = 0; i < models.length; i++) {
    try {
      const res = UrlFetchApp.fetch("https://clariohub.id/v1/chat/completions", {
        method: "post",
        contentType: "application/json",
        headers: { Authorization: "Bearer " + clarioKey.trim() },
        muteHttpExceptions: true,
        payload: JSON.stringify({
          model: models[i],
          messages: [{ role: "user", content: prompt }],
          temperature: 0.4,
        }),
      });
      const code = res.getResponseCode();
      if (code !== 200) {
        const msg = "ClarioHub " + models[i] + " HTTP " + code + ": " + res.getContentText().slice(0, 200);
        Logger.log(msg);
        if (diagOut) diagOut.push(msg);
        continue;
      }
      const data = JSON.parse(res.getContentText() || "{}");
      const content =
        data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content;
      const parsed = parseRewriteJson_(content);
      if (parsed) return parsed;
      const parseMsg = "ClarioHub " + models[i] + " JSON invalid: " + String(content || "").slice(0, 150);
      Logger.log(parseMsg);
      if (diagOut) diagOut.push(parseMsg);
    } catch (e) {
      const errMsg = "ClarioHub " + models[i] + " error: " + e;
      Logger.log(errMsg);
      if (diagOut) diagOut.push(errMsg);
    }
  }
  return null;
}

function rewriteNewsWithGroq_(prompt, diagOut) {
  const props = PropertiesService.getScriptProperties();
  const groqKey = props.getProperty("GROQ_API_KEY");
  if (!groqKey) return null;

  const customModel = (props.getProperty("GROQ_MODEL") || "").trim();
  const models = customModel
    ? [customModel]
    : ["qwen/qwen3.8-27b", "openai/gpt-oss-20b", "openai/gpt-oss-120b"];

  for (let i = 0; i < models.length; i++) {
    try {
      const res = UrlFetchApp.fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "post",
        contentType: "application/json",
        headers: { Authorization: "Bearer " + groqKey.trim() },
        muteHttpExceptions: true,
        payload: JSON.stringify({
          model: models[i],
          messages: [{ role: "user", content: prompt }],
          temperature: 0.4,
        }),
      });
      const code = res.getResponseCode();
      if (code !== 200) {
        const msg = "Groq " + models[i] + " HTTP " + code + ": " + res.getContentText().slice(0, 200);
        Logger.log(msg);
        if (diagOut) diagOut.push(msg);
        continue;
      }
      const data = JSON.parse(res.getContentText() || "{}");
      const content =
        data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content;
      const parsed = parseRewriteJson_(content);
      if (parsed) return parsed;
      const parseMsg = "Groq " + models[i] + " JSON invalid: " + String(content || "").slice(0, 150);
      Logger.log(parseMsg);
      if (diagOut) diagOut.push(parseMsg);
    } catch (e) {
      const errMsg = "Groq " + models[i] + " error: " + e;
      Logger.log(errMsg);
      if (diagOut) diagOut.push(errMsg);
    }
  }
  return null;
}

function rewriteNewsWithGemini_(rawTitle, rawBody, sourceName, diagOut) {
  const prompt = buildRewritePrompt_(rawTitle, rawBody, sourceName);
  const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");

  if (apiKey) {
    const models = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
    for (let i = 0; i < models.length; i++) {
      try {
        const endpoint =
          "https://generativelanguage.googleapis.com/v1beta/models/" +
          models[i] +
          ":generateContent?key=" +
          encodeURIComponent(apiKey.trim());

        const res = UrlFetchApp.fetch(endpoint, {
          method: "post",
          contentType: "application/json",
          muteHttpExceptions: true,
          payload: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
          }),
        });
        const code = res.getResponseCode();
        if (code !== 200) {
          const msg = "Gemini " + models[i] + " HTTP " + code + ": " + res.getContentText().slice(0, 200);
          Logger.log(msg);
          if (diagOut) diagOut.push(msg);
          continue;
        }
        const data = JSON.parse(res.getContentText() || "{}");
        const part =
          data.candidates &&
          data.candidates[0] &&
          data.candidates[0].content &&
          data.candidates[0].content.parts &&
          data.candidates[0].content.parts[0];
        const parsed = parseRewriteJson_(part && part.text);
        if (parsed) return parsed;
      } catch (e) {
        const errMsg = "Gemini " + models[i] + " error: " + e;
        Logger.log(errMsg);
        if (diagOut) diagOut.push(errMsg);
      }
    }
  } else {
    const noGeminiMsg = "GEMINI_API_KEY belum diisi.";
    Logger.log(noGeminiMsg);
    if (diagOut) diagOut.push(noGeminiMsg);
  }

  const groqRes = rewriteNewsWithGroq_(prompt, diagOut);
  if (groqRes) return groqRes;

  const clarioRes = rewriteNewsWithClario_(prompt, diagOut);
  if (clarioRes) return clarioRes;

  return null;
}

function testGeminiKey() {
  const props = PropertiesService.getScriptProperties();
  const keys = props.getKeys();
  const geminiKey = props.getProperty("GEMINI_API_KEY");
  const groqKey = props.getProperty("GROQ_API_KEY");
  const clarioKey = props.getProperty("CLARIO_API_KEY");
  const diag = [
    "Keys terdaftar: [" + keys.join(", ") + "]",
    "GEMINI_API_KEY: " + (geminiKey ? "ADA (" + geminiKey.trim().length + " char)" : "TIDAK ADA"),
    "GROQ_API_KEY: " + (groqKey ? "ADA (" + groqKey.trim().length + " char)" : "TIDAK ADA"),
    "CLARIO_API_KEY: " + (clarioKey ? "ADA (" + clarioKey.trim().length + " char)" : "TIDAK ADA"),
  ];

  const res = rewriteNewsWithGemini_(
    "Mogwai Announce New Compilation Happy Tears",
    "Scottish post-rock veterans Mogwai have announced a career-spanning compilation called Happy Tears, featuring a collaboration with Iggy Pop.",
    "Stereogum",
    diag
  );
  Logger.log((res ? "OK: " + JSON.stringify(res) : "GAGAL") + " | DIAG: " + diag.join(" || "));
}

function testGroqKey() {
  const diag = [];
  const prompt = buildRewritePrompt_(
    "Mogwai Announce New Compilation Happy Tears",
    "Scottish post-rock veterans Mogwai have announced a career-spanning compilation called Happy Tears, featuring a collaboration with Iggy Pop.",
    "Stereogum"
  );
  const res = rewriteNewsWithGroq_(prompt, diag);
  Logger.log((res ? "OK GROQ: " + JSON.stringify(res) : "GAGAL GROQ") + " | DIAG: " + diag.join(" || "));
}

function syncLocalRssToDrafts() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;

  const startedAt = Date.now();
  const MAX_EXEC_MS = 240000;
  const MAX_NEW_PER_RUN = 12;

  try {
    const props = PropertiesService.getScriptProperties();
    const webSheet = setupSheets();
    const kurasiSheet = setupKurasiWebSheet_();
    const draftSheet = setupDraftSheet_();

    const webLast = webSheet.getLastRow();
    const kurasiLast = kurasiSheet.getLastRow();
    const draftLast = draftSheet.getLastRow();

    const knownIds = new Set([
      ...(webLast > 1 ? webSheet.getRange(2, 7, webLast - 1, 1).getValues().flat() : []),
      ...(kurasiLast > 1 ? kurasiSheet.getRange(2, 7, kurasiLast - 1, 1).getValues().flat() : []),
      ...(draftLast > 1 ? draftSheet.getRange(2, 8, draftLast - 1, 1).getValues().flat() : []),
    ].filter(Boolean));

    const existingRawTitles = [
      ...(webLast > 1 ? webSheet.getRange(2, 2, webLast - 1, 1).getValues().flat() : []),
      ...(kurasiLast > 1 ? kurasiSheet.getRange(2, 2, kurasiLast - 1, 1).getValues().flat() : []),
      ...(draftLast > 1 ? draftSheet.getRange(2, 3, draftLast - 1, 1).getValues().flat() : []),
    ].filter(Boolean);
    const knownTitles = new Set(existingRawTitles.map(normalizeTitleKey_).filter(Boolean));
    const knownTokenSets = existingRawTitles.map(extractStoryTokens_).filter((t) => t.length >= 2);

    const contentNs = XmlService.getNamespace("http://purl.org/rss/1.0/modules/content/");
    const mediaNs = XmlService.getNamespace("http://search.yahoo.com/mrss/");

    let startIdx = parseInt(props.getProperty("RSS_FEED_CURSOR") || "0", 10);
    if (isNaN(startIdx) || startIdx < 0 || startIdx >= RSS_FEEDS.length) startIdx = 0;
    let addedCount = 0;
    let stoppedEarly = false;

    for (let offset = 0; offset < RSS_FEEDS.length; offset++) {
      const feedIdx = (startIdx + offset) % RSS_FEEDS.length;
      if (Date.now() - startedAt > MAX_EXEC_MS || addedCount >= MAX_NEW_PER_RUN) {
        props.setProperty("RSS_FEED_CURSOR", String(feedIdx));
        stoppedEarly = true;
        break;
      }
      const feed = RSS_FEEDS[feedIdx];
      try {
        const res = UrlFetchApp.fetch(feed.url, { muteHttpExceptions: true });
        if (res.getResponseCode() !== 200) continue;

        const doc = XmlService.parse(res.getContentText());
        const channel = doc.getRootElement().getChild("channel");
        if (!channel) continue;

        const items = channel.getChildren("item").slice(0, 5);
        for (let j = 0; j < items.length; j++) {
          if (Date.now() - startedAt > MAX_EXEC_MS || addedCount >= MAX_NEW_PER_RUN) {
            props.setProperty("RSS_FEED_CURSOR", String(feedIdx));
            stoppedEarly = true;
            break;
          }
          const item = items[j];
          const rawTitle = (item.getChildText("title") || "").trim();
          const link = (item.getChildText("link") || "").trim();
          const rawTitleKey = normalizeTitleKey_(rawTitle);
          if (!rawTitle || !link || knownIds.has(link) || isDuplicateStory_(rawTitle, knownTokenSets, knownTitles)) {
            continue;
          }

          const pubRaw = item.getChildText("pubDate");
          const isoDate = pubRaw ? new Date(pubRaw).toISOString() : new Date().toISOString();
          const rawHtml =
            item.getChildText("encoded", contentNs) ||
            item.getChildText("description") ||
            "";
          let cleanBody = cleanWebNoiseParagraphs_(stripHtmlToParagraphs(rawHtml));
          let title = rawTitle;
          let cachedPageHtml = "";

          if (cleanBody.length < 1200) {
            try {
              const pageRes = UrlFetchApp.fetch(link, { muteHttpExceptions: true, followRedirects: true });
              if (pageRes.getResponseCode() === 200) {
                cachedPageHtml = pageRes.getContentText() || "";
                const articleMatch = cachedPageHtml.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
                const targetHtml = articleMatch ? articleMatch[1] : cachedPageHtml;
                const pMatches = targetHtml.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
                const extracted = cleanWebNoiseParagraphs_(
                  pMatches.map((p) => stripHtmlToParagraphs(p)).join("\n\n")
                );
                if (extracted.length > cleanBody.length) {
                  cleanBody = extracted;
                }
              }
            } catch (err) {}
          }

          if (!passesEditorialFilter_(rawTitle, cleanBody, isoDate)) {
            continue;
          }

          let customExcerpt = "";
          const rewritten = rewriteNewsWithGemini_(rawTitle, cleanBody, feed.name);
          if (rewritten) {
            title = String(rewritten.title).trim();
            cleanBody = String(rewritten.body).trim().slice(0, 4000);
            customExcerpt = String(rewritten.excerpt || "").trim();
          } else {
            if (feed.lang === "en") {
              try {
                title = LanguageApp.translate(rawTitle, "en", "id");
                cleanBody = cleanBody
                  .split(/\n{2,}/)
                  .map((p) => (p.trim() ? LanguageApp.translate(p.trim().slice(0, 4000), "en", "id") : ""))
                  .filter(Boolean)
                  .join("\n\n")
                  .slice(0, 4000);
              } catch (err) {}
            }
            cleanBody = ("Melansir laporan " + feed.name + ", " + cleanBody).slice(0, 4000);
          }

          const rewrittenKey = normalizeTitleKey_(title);
          if (isDuplicateStory_(title, knownTokenSets, knownTitles)) continue;
          if (rewrittenKey) knownTitles.add(rewrittenKey);
          const newTokens = extractStoryTokens_(title);
          if (newTokens.length >= 2) knownTokenSets.push(newTokens);
          const rawTokens = extractStoryTokens_(rawTitle);
          if (rawTokens.length >= 2) knownTokenSets.push(rawTokens);

          const flat = cleanBody.replace(/\s+/g, " ").trim();
          const excerpt = customExcerpt || (flat.length > 180 ? flat.slice(0, 177) + "..." : flat);
          const autoCategory = detectCategory_(title, flat, feed.category);

          let imageUrl = "";
          const mediaEl = item.getChild("content", mediaNs) || item.getChild("thumbnail", mediaNs);
          if (mediaEl && mediaEl.getAttribute("url")) {
            imageUrl = mediaEl.getAttribute("url").getValue();
          } else {
            const enclosureEl = item.getChild("enclosure");
            if (enclosureEl && enclosureEl.getAttribute("url")) {
              const encType = enclosureEl.getAttribute("type") ? enclosureEl.getAttribute("type").getValue() : "";
              if (!encType || encType.indexOf("image/") === 0) {
                imageUrl = enclosureEl.getAttribute("url").getValue();
              }
            }
          }
          if (!imageUrl) {
            const imgMatch = rawHtml.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
            if (imgMatch) imageUrl = imgMatch[1];
          }
          if (!imageUrl) {
            try {
              let pageHtml = cachedPageHtml;
              if (!pageHtml) {
                const pageRes = UrlFetchApp.fetch(link, { muteHttpExceptions: true, followRedirects: true });
                if (pageRes.getResponseCode() === 200) pageHtml = pageRes.getContentText() || "";
              }
              if (pageHtml) {
                const headHtml = pageHtml.slice(0, 60000);
                const ogMatch = headHtml.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i);
                if (ogMatch) imageUrl = ogMatch[1].replace(/&amp;/g, "&").trim();
              }
            } catch (err) {}
          }

          if (!imageUrl || /pixel|spacer|1x1|blank\.gif/i.test(imageUrl)) {
            continue;
          }

          knownIds.add(link);
          if (rawTitleKey) knownTitles.add(rawTitleKey);

          draftSheet.appendRow([
            "DRAFT",
            isoDate,
            title,
            excerpt,
            "",
            autoCategory,
            "Redaksi Nawaknow",
            link,
            cleanBody,
            imageUrl,
            "Foto: " + feed.name,
          ]);
          addedCount++;
        }
        if (stoppedEarly) break;
      } catch (e) {}
    }
    if (!stoppedEarly) {
      props.setProperty("RSS_FEED_CURSOR", "0");
    }
    Logger.log("syncLocalRssToDrafts selesai: +" + addedCount + " draft baru" + (stoppedEarly ? " (lanjut di run berikutnya)" : "") + ".");
  } finally {
    lock.releaseLock();
  }
}

function publishApprovedDrafts() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;

  try {
    const kurasiSheet = setupKurasiWebSheet_();
    const draftSheet = setupDraftSheet_();
    const lastRow = draftSheet.getLastRow();
    if (lastRow < 2) return;

    const kurasiLast = kurasiSheet.getLastRow();
    const existingRowById = new Map();
    if (kurasiLast > 1) {
      const kurasiIds = kurasiSheet.getRange(2, 7, kurasiLast - 1, 1).getValues().flat();
      kurasiIds.forEach((id, i) => {
        const key = String(id || "").trim();
        if (key) existingRowById.set(key, i + 2);
      });
    }

    const rowsToDeleteFromKurasi = [];
    const rows = draftSheet.getRange(2, 1, lastRow - 1, 11).getValues();
    rows.forEach((row, idx) => {
      const status = String(row[0] || "").trim().toUpperCase();
      const msgId = String(row[7] || ("kurasi-" + Date.now() + "-" + idx)).trim();
      const existingRowNum = existingRowById.get(msgId);

      if (status === "SKIP" || status === "DRAFT") {
        if (existingRowNum) {
          rowsToDeleteFromKurasi.push(existingRowNum);
          existingRowById.delete(msgId);
        }
        return;
      }

      if (status !== "PUBLISH" && status !== "PUBLISHED") return;

      const targetValues = [
        row[1] || new Date().toISOString(),
        row[2],
        row[3],
        row[4],
        row[5] || "NawaKNOW News",
        row[6] || "Redaksi Nawaknow",
        msgId,
        row[8],
        row[9],
        row[10] || "",
      ];

      if (!existingRowNum) {
        kurasiSheet.appendRow(targetValues);
        existingRowById.set(msgId, kurasiSheet.getLastRow());
      } else if (status === "PUBLISH") {
        // Jika di-set PUBLISH ulang setelah edit di DraftKurasi, update baris di KurasiWeb
        kurasiSheet.getRange(existingRowNum, 1, 1, 10).setValues([targetValues]);
      }

      if (status !== "PUBLISHED") {
        draftSheet.getRange(idx + 2, 1).setValue("PUBLISHED");
      }
      if (!row[7]) {
        draftSheet.getRange(idx + 2, 8).setValue(msgId);
      }
    });

    rowsToDeleteFromKurasi
      .sort((a, b) => b - a)
      .forEach((rowNum) => kurasiSheet.deleteRow(rowNum));
  } finally {
    lock.releaseLock();
  }
}

function backfillExistingRows() {
  const sheet = setupSheets();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const rows = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  rows.forEach((row, idx) => {
    const msgId = row[6];
    if (!msgId || String(msgId).indexOf("seed-") === 0) return;
    if (row[7] && row[8]) return;

    try {
      const msg = GmailApp.getMessageById(String(msgId));
      if (!msg) return;
      const rawAll = (msg.getPlainBody() || "") + "\n" + (msg.getBody() || "");
      const driveAssets = findMediaKitAssets(extractDriveFolderId(rawAll), 0);
      const fullBody = row[7] || buildCleanBody(msg, driveAssets.docText);
      const imageUrl = row[8] || resolveCoverImage(msg, String(msgId), driveAssets);
      const publicUrl = extractPublicMediaUrl(rawAll);

      sheet.getRange(idx + 2, 4).setValue(publicUrl);
      sheet.getRange(idx + 2, 8).setValue(fullBody);
      sheet.getRange(idx + 2, 9).setValue(imageUrl);
    } catch (e) {}
  });
}

function setupAdsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(ADS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ADS_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Active", "Placement", "Title", "ImageUrl", "TargetUrl", "Badge"]);
    const activeRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(["YES", "NO"], true)
      .build();
    sheet.getRange("A2:A100").setDataValidation(activeRule);

    const placementRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(["home", "sidebar", "article", "all"], true)
      .build();
    sheet.getRange("B2:B100").setDataValidation(placementRule);
  }
  return sheet;
}

function setupSubscribersSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SUBSCRIBERS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SUBSCRIBERS_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["SubscribedAt", "Name", "Email", "Source"]);
  }
  return sheet;
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const email = String(payload.email || "").trim().toLowerCase();
    const name = String(payload.name || "").trim();
    const source = String(payload.source || "google-oauth").trim();
    const subscribedAt = String(payload.subscribedAt || new Date().toISOString());

    if (!email) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "missing_email" })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = setupSubscribersSheet_();
    const lastRow = sheet.getLastRow();
    const existingEmails = new Set(
      lastRow > 1
        ? sheet
            .getRange(2, 3, lastRow - 1, 1)
            .getValues()
            .flat()
            .map((v) => String(v || "").trim().toLowerCase())
        : []
    );

    if (!existingEmails.has(email)) {
      sheet.appendRow([subscribedAt, name || email.split("@")[0], email, source]);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function cleanShortDrafts() {
  const draftSheet = setupDraftSheet_();
  const lastRow = draftSheet.getLastRow();
  if (lastRow >= 2) {
    const rows = draftSheet.getRange(2, 1, lastRow - 1, 10).getValues();
    rows.forEach((row, idx) => {
      const status = String(row[0] || "").trim().toUpperCase();
      const bodyLen = String(row[8] || "").trim().length;
      if ((status === "DRAFT" || status === "PUBLISH" || status === "PUBLISHED") && bodyLen < 900) {
        draftSheet.getRange(idx + 2, 1).setValue("SKIP");
      }
    });
  }
  publishApprovedDrafts();
}

function cleanDuplicateDrafts() {
  const draftSheet = setupDraftSheet_();
  const lastRow = draftSheet.getLastRow();
  if (lastRow < 2) return;

  const rows = draftSheet.getRange(2, 1, lastRow - 1, 4).getValues();
  const seenKeys = new Set();
  const seenTokenSets = [];

  rows.forEach((row, idx) => {
    const status = String(row[0] || "").trim().toUpperCase();
    if (status === "SKIP") return;
    const title = String(row[2] || "").trim();
    if (!title) return;

    if (isDuplicateStory_(title, seenTokenSets, seenKeys)) {
      draftSheet.getRange(idx + 2, 1).setValue("SKIP");
    } else {
      const key = normalizeTitleKey_(title);
      if (key) seenKeys.add(key);
      const tokens = extractStoryTokens_(title);
      if (tokens.length >= 2) seenTokenSets.push(tokens);
    }
  });
  publishApprovedDrafts();
}

function removeDuplicateRows() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const data = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  const seenMsgIds = new Set();
  const seenTitles = new Set();
  const rowsToDelete = [];

  for (let i = data.length - 1; i >= 0; i--) {
    const msgId = String(data[i][6] || "").trim();
    const titleKey = normalizeTitleKey_(data[i][1]);
    if (!titleKey) continue;

    if ((msgId && seenMsgIds.has(msgId)) || seenTitles.has(titleKey)) {
      rowsToDelete.push(i + 2);
    } else {
      if (msgId) seenMsgIds.add(msgId);
      seenTitles.add(titleKey);
    }
  }

  rowsToDelete.sort((a, b) => b - a).forEach((rowNum) => sheet.deleteRow(rowNum));
}
