/**
 * ============================================================================
 * BUKHUR MALANG — GOOGLE APPS SCRIPT SERVER & DATABASE API (code.gs)
 * ============================================================================
 * Mendukung:
 * - GET  ?action=ping          -> Cek koneksi server Apps Script
 * - GET  ?action=public_site   -> Data website publik (tanpa data privat/perjanjian)
 * - POST action=submit_inquiry -> Terima formulir calon mitra bisnis dari website publik
 * - POST action=verify_secret  -> Uji autentikasi API_SECRET dari Dashboard Admin
 * - POST action=push_state     -> Sinkronisasi penuh dari Dashboard Admin ke Google Sheets
 * - POST action=pull_state     -> Tarik seluruh data dari Google Sheets ke Dashboard Admin
 * - POST action=upload_media   -> Unggah foto/video/dokumen ke Google Drive
 */

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SPREADSHEET_ID');
  if (!id) {
    throw new Error('Database belum diinisialisasi. Jalankan setupBukhurMalangDatabase() di setup.gs terlebih dahulu.');
  }
  return SpreadsheetApp.openById(id);
}

function verifySecret_(candidate) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_SECRET') || '';
  if (!expected || !candidate || typeof candidate !== 'string') {
    return false;
  }
  if (candidate.length !== expected.length) {
    return false;
  }
  var diff = 0;
  for (var i = 0; i < expected.length; i++) {
    diff |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

function readJsonColumn_(sheet, jsonColIndex) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, jsonColIndex, lastRow - 1, 1).getValues();
  var items = [];
  for (var i = 0; i < values.length; i++) {
    var raw = values[i][0];
    if (raw) {
      try {
        items.push(JSON.parse(raw));
      } catch (err) {
        // Lewati baris rusak
      }
    }
  }
  return items;
}

function readSiteConfigMap_(ss) {
  var sheet = ss.getSheetByName('SiteConfig');
  var result = {};
  if (!sheet || sheet.getLastRow() < 2) return result;
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][0] && rows[i][1]) {
      try {
        result[String(rows[i][0])] = JSON.parse(String(rows[i][1]));
      } catch (err) {
        // Abaikan jika gagal parse
      }
    }
  }
  return result;
}

function writeSheetRows_(ss, sheetName, rows) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).clearContent();
  }
  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
}

function buildFullStateFromSheets_(ss) {
  var config = readSiteConfigMap_(ss);
  var products = readJsonColumn_(ss.getSheetByName('Products'), 8);
  var legalityDocuments = readJsonColumn_(ss.getSheetByName('LegalityDocuments'), 7);
  var gallery = readJsonColumn_(ss.getSheetByName('Gallery'), 6);
  var mediaLibrary = readJsonColumn_(ss.getSheetByName('MediaLibrary'), 7);
  var inquiries = readJsonColumn_(ss.getSheetByName('PartnerInquiries'), 15);
  var agreements = readJsonColumn_(ss.getSheetByName('PrivateAgreements'), 9);
  var activityLog = readJsonColumn_(ss.getSheetByName('ActivityLog'), 7);

  return {
    hero: config.hero || null,
    companyProfile: config.companyProfile || null,
    productionStages: config.productionStages || [],
    contact: config.contact || null,
    settings: config.settings || null,
    products: products,
    legalityDocuments: legalityDocuments,
    gallery: gallery,
    mediaLibrary: mediaLibrary,
    inquiries: inquiries,
    agreements: agreements,
    activityLog: activityLog
  };
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? String(e.parameter.action) : 'ping';

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        service: 'BUKHUR MALANG Apps Script Database',
        version: '1.0',
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'public_site') {
      var ss = getSpreadsheet_();
      var full = buildFullStateFromSheets_(ss);
      var publicProducts = (full.products || []).filter(function (p) { return p && p.published === true; });
      var publicDocs = (full.legalityDocuments || []).filter(function (d) { return d && d.visibility !== 'private_admin'; });
      return jsonResponse_({
        ok: true,
        data: {
          hero: full.hero,
          companyProfile: full.companyProfile,
          products: publicProducts,
          productionStages: full.productionStages,
          legalityDocuments: publicDocs,
          gallery: full.gallery,
          contact: full.contact,
          settings: full.settings
        }
      });
    }

    return jsonResponse_({ ok: false, error: 'Action GET tidak dikenal.' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(rawBody);
    var action = String(body.action || '');
    var ss = getSpreadsheet_();

    if (action === 'submit_inquiry') {
      var inq = body.inquiry || {};
      if (!inq.fullName || !inq.companyName || !inq.email || !inq.whatsapp) {
        return jsonResponse_({ ok: false, error: 'Data formulir calon mitra tidak lengkap.' });
      }
      var now = new Date().toISOString();
      var record = {
        id: 'inq-' + new Date().getTime(),
        fullName: String(inq.fullName).slice(0, 120),
        companyName: String(inq.companyName).slice(0, 160),
        country: String(inq.country || '').slice(0, 80),
        city: String(inq.city || '').slice(0, 80),
        email: String(inq.email).slice(0, 160),
        whatsapp: String(inq.whatsapp).slice(0, 32),
        businessType: String(inq.businessType || '').slice(0, 80),
        productInterest: String(inq.productInterest || '').slice(0, 200),
        estimatedOrder: String(inq.estimatedOrder || '').slice(0, 160),
        partnershipType: String(inq.partnershipType || '').slice(0, 120),
        message: String(inq.message || '').slice(0, 3000),
        language: inq.language === 'ar' ? 'ar' : 'id',
        status: 'new',
        internalNotes: '',
        createdAt: now
      };
      var sheet = ss.getSheetByName('PartnerInquiries');
      sheet.appendRow([
        record.id, record.createdAt, record.fullName, record.companyName,
        record.country, record.city, record.email, record.whatsapp,
        record.businessType, record.productInterest, record.estimatedOrder,
        record.partnershipType, record.status, record.internalNotes,
        JSON.stringify(record)
      ]);
      return jsonResponse_({ ok: true, id: record.id });
    }

    if (!verifySecret_(body.secret)) {
      return jsonResponse_({ ok: false, error: 'API_SECRET tidak valid atau akses ditolak.' });
    }

    if (action === 'verify_secret') {
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        counts: {
          products: Math.max(0, ss.getSheetByName('Products').getLastRow() - 1),
          inquiries: Math.max(0, ss.getSheetByName('PartnerInquiries').getLastRow() - 1),
          agreements: Math.max(0, ss.getSheetByName('PrivateAgreements').getLastRow() - 1)
        },
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'push_state') {
      var st = body.state || {};
      var nowIso = new Date().toISOString();

      var configRows = [
        ['hero', JSON.stringify(st.hero || {}), nowIso],
        ['companyProfile', JSON.stringify(st.companyProfile || {}), nowIso],
        ['productionStages', JSON.stringify(st.productionStages || []), nowIso],
        ['contact', JSON.stringify(st.contact || {}), nowIso],
        ['settings', JSON.stringify(st.settings || {}), nowIso]
      ];
      writeSheetRows_(ss, 'SiteConfig', configRows);

      var productRows = (st.products || []).map(function (p) {
        return [p.id, p.code, p.nameId, p.nameAr, p.category, p.published ? 'YES' : 'DRAFT', p.updatedAt, JSON.stringify(p)];
      });
      writeSheetRows_(ss, 'Products', productRows);

      var legalityRows = (st.legalityDocuments || []).map(function (d) {
        return [d.id, d.category, (d.title && d.title.id) || '', d.visibility, d.status, d.updatedAt, JSON.stringify(d)];
      });
      writeSheetRows_(ss, 'LegalityDocuments', legalityRows);

      var galleryRows = (st.gallery || []).map(function (g) {
        return [g.id, g.category, g.mediaType, (g.title && g.title.id) || '', g.url, JSON.stringify(g)];
      });
      writeSheetRows_(ss, 'Gallery', galleryRows);

      var mediaRows = (st.mediaLibrary || []).map(function (m) {
        return [m.id, m.name, m.type, m.mimeType || '', m.url, m.createdAt, JSON.stringify(m)];
      });
      writeSheetRows_(ss, 'MediaLibrary', mediaRows);

      var inquiryRows = (st.inquiries || []).map(function (i) {
        return [
          i.id, i.createdAt, i.fullName, i.companyName, i.country, i.city,
          i.email, i.whatsapp, i.businessType, i.productInterest,
          i.estimatedOrder, i.partnershipType, i.status, i.internalNotes || '',
          JSON.stringify(i)
        ];
      });
      writeSheetRows_(ss, 'PartnerInquiries', inquiryRows);

      var agreementRows = (st.agreements || []).map(function (a) {
        return [a.id, a.agreementNumber || '', a.title || '', a.secondPartyName || '', a.country || '', a.status, a.version, a.updatedAt, JSON.stringify(a)];
      });
      writeSheetRows_(ss, 'PrivateAgreements', agreementRows);

      var logRows = (st.activityLog || []).slice(0, 150).map(function (l) {
        return [l.id, l.timestamp, l.actor, l.module, (l.action && l.action.id) || '', (l.action && l.action.ar) || '', JSON.stringify(l)];
      });
      writeSheetRows_(ss, 'ActivityLog', logRows);

      return jsonResponse_({
        ok: true,
        syncedAt: nowIso,
        spreadsheetUrl: ss.getUrl(),
        summary: {
          products: productRows.length,
          inquiries: inquiryRows.length,
          agreements: agreementRows.length
        }
      });
    }

    if (action === 'pull_state') {
      var pulled = buildFullStateFromSheets_(ss);
      return jsonResponse_({
        ok: true,
        pulledAt: new Date().toISOString(),
        state: pulled
      });
    }

    if (action === 'upload_media') {
      var props = PropertiesService.getScriptProperties();
      var isPrivate = body.isPrivate === true;
      var folderId = props.getProperty(isPrivate ? 'PRIVATE_FOLDER_ID' : 'PUBLIC_FOLDER_ID');
      var folder = DriveApp.getFolderById(folderId);
      var rawB64 = String(body.base64Data || '');
      var cleanB64 = rawB64.indexOf(',') !== -1 ? rawB64.split(',')[1] : rawB64;
      var bytes = Utilities.base64Decode(cleanB64);
      var blob = Utilities.newBlob(bytes, String(body.mimeType || 'application/octet-stream'), String(body.fileName || 'upload'));
      var file = folder.createFile(blob);
      var url = isPrivate
        ? ('drive-private://' + file.getId())
        : ('https://drive.google.com/uc?export=view&id=' + file.getId());
      return jsonResponse_({
        ok: true,
        fileId: file.getId(),
        fileName: file.getName(),
        url: url
      });
    }

    return jsonResponse_({ ok: false, error: 'Action POST tidak dikenal.' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}
