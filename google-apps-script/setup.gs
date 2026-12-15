/**
 * ============================================================================
 * BUKHUR MALANG — GOOGLE APPS SCRIPT DATABASE INITIALIZER (setup.gs)
 * ============================================================================
 * Cara Penggunaan (Melalui Google Sheets -> Ekstensi -> Apps Script):
 * 1. Buka Google Sheet Anda (atau buat Google Sheet baru di sheets.google.com).
 * 2. Klik menu Ekstensi (Extensions) -> Apps Script.
 * 3. Buat / isi dua file di editor Apps Script:
 *    - setup.gs (tempel seluruh kode ini)
 *    - code.gs  (tempel seluruh kode dari code.gs)
 * 4. Simpan (Ctrl+S), pilih fungsi "setupBukhurMalangDatabase" lalu klik RUN.
 * 5. Izinkan akses Google Sheets & Google Drive saat diminta.
 * 6. Semua 8 tabel database akan langsung muncul sebagai tab di Google Sheet Anda!
 *    Salin API_SECRET dari Execution Log (atau menu BUKHUR MALANG DB di Sheet).
 * 7. Klik Deploy -> New Deployment -> Web App:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 8. Salin URL Web App (.../exec) & API_SECRET ke Dashboard Admin -> Pengaturan Website,
 *    lalu klik "Uji Koneksi" & "Push ke Google Sheets" untuk mengisi seluruh data.
 */

var BM_SHEET_DEFINITIONS = [
  {
    name: 'SiteConfig',
    headers: ['Key', 'JsonValue', 'UpdatedAt'],
    widths: [180, 420, 180]
  },
  {
    name: 'Products',
    headers: ['Id', 'Code', 'NameId', 'NameAr', 'Category', 'Published', 'UpdatedAt', 'JsonValue'],
    widths: [150, 150, 230, 230, 160, 100, 130, 340]
  },
  {
    name: 'LegalityDocuments',
    headers: ['Id', 'Category', 'TitleId', 'Visibility', 'Status', 'UpdatedAt', 'JsonValue'],
    widths: [140, 160, 260, 140, 130, 130, 340]
  },
  {
    name: 'Gallery',
    headers: ['Id', 'Category', 'MediaType', 'TitleId', 'Url', 'JsonValue'],
    widths: [140, 150, 110, 240, 280, 340]
  },
  {
    name: 'MediaLibrary',
    headers: ['Id', 'Name', 'Type', 'MimeType', 'Url', 'CreatedAt', 'JsonValue'],
    widths: [140, 220, 100, 150, 280, 130, 340]
  },
  {
    name: 'PartnerInquiries',
    headers: [
      'Id', 'CreatedAt', 'FullName', 'CompanyName', 'Country', 'City',
      'Email', 'WhatsApp', 'BusinessType', 'ProductInterest', 'EstimatedOrder',
      'PartnershipType', 'Status', 'InternalNotes', 'JsonValue'
    ],
    widths: [140, 170, 180, 200, 130, 130, 200, 160, 160, 200, 160, 170, 120, 240, 340]
  },
  {
    name: 'PrivateAgreements',
    headers: ['Id', 'AgreementNumber', 'Title', 'SecondParty', 'Country', 'Status', 'Version', 'UpdatedAt', 'JsonValue'],
    widths: [140, 190, 260, 220, 130, 140, 90, 170, 340]
  },
  {
    name: 'ActivityLog',
    headers: ['Id', 'Timestamp', 'Actor', 'Module', 'ActionId', 'ActionAr', 'JsonValue'],
    widths: [140, 170, 170, 160, 280, 280, 340]
  }
];

function bmResolveTargetSpreadsheet_(props) {
  // Prioritas 1: Jika script berjalan di dalam Google Sheet (Ekstensi -> Apps Script),
  // gunakan Google Sheet yang sedang terbuka agar tabel langsung muncul di Sheet tersebut!
  var activeSs = null;
  try {
    activeSs = SpreadsheetApp.getActiveSpreadsheet();
  } catch (err) {
    activeSs = null;
  }

  if (activeSs) {
    props.setProperty('SPREADSHEET_ID', activeSs.getId());
    return activeSs;
  }

  // Prioritas 2: Jika berjalan standalone (script.google.com), cek SPREADSHEET_ID tersimpan
  var existingId = props.getProperty('SPREADSHEET_ID');
  if (existingId) {
    try {
      var isTrashed = false;
      try {
        isTrashed = DriveApp.getFileById(existingId).isTrashed();
      } catch (driveCheckErr) {
        isTrashed = false;
      }
      if (!isTrashed) {
        return SpreadsheetApp.openById(existingId);
      }
    } catch (openErr) {
      // Buat baru jika ID lama sudah tidak valid
    }
  }

  // Prioritas 3: Buat spreadsheet baru jika standalone dan belum ada
  var created = SpreadsheetApp.create('BUKHUR MALANG — Database Resmi B2B');
  props.setProperty('SPREADSHEET_ID', created.getId());
  return created;
}

function bmEnsureTableSheet_(ss, def) {
  var sheet = ss.getSheetByName(def.name);
  if (!sheet) {
    sheet = ss.insertSheet(def.name);
  }

  var maxCols = sheet.getMaxColumns();
  if (maxCols < def.headers.length) {
    sheet.insertColumnsAfter(maxCols, def.headers.length - maxCols);
  }

  var headerRange = sheet.getRange(1, 1, 1, def.headers.length);
  var firstRowValues = headerRange.getValues()[0];
  var isHeaderEmpty = true;
  for (var i = 0; i < firstRowValues.length; i++) {
    if (String(firstRowValues[i] || '').trim() !== '') {
      isHeaderEmpty = false;
      break;
    }
  }

  if (sheet.getLastRow() === 0 || isHeaderEmpty) {
    headerRange.setValues([def.headers]);
  }

  // Rapikan gaya tabel header agar langsung terlihat sebagai tabel database terstruktur
  headerRange
    .setFontWeight('bold')
    .setBackground('#0B3027')
    .setFontColor('#F8F5ED')
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.setRowHeight(1, 32);
  sheet.setFrozenRows(1);

  if (def.widths && def.widths.length === def.headers.length) {
    for (var c = 0; c < def.widths.length; c++) {
      sheet.setColumnWidth(c + 1, def.widths[c]);
    }
  }

  try {
    if (sheet.getBandings().length === 0) {
      var bandingRows = Math.max(25, sheet.getLastRow() + 10);
      var bandingRange = sheet.getRange(1, 1, bandingRows, def.headers.length);
      var banding = bandingRange.applyRowBanding(SpreadsheetApp.BandingTheme.GREEN, true, false);
      banding.setHeaderRowColor('#0B3027');
      banding.setFirstRowColor('#FFFFFF');
      banding.setSecondRowColor('#F8F5ED');
    }
  } catch (bandingErr) {
    // Abaikan jika banding gagal pada environment tertentu
  }

  return sheet;
}

function bmEnsureDriveFolder_(props, propKey, folderName, allowPublicSharing) {
  var folderId = props.getProperty(propKey);
  if (folderId) {
    try {
      var existing = DriveApp.getFolderById(folderId);
      if (!existing.isTrashed()) {
        return folderId;
      }
    } catch (err) {
      folderId = '';
    }
  }

  var folder = DriveApp.createFolder(folderName);
  if (allowPublicSharing) {
    try {
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (shareErr) {
      Logger.log('Catatan Drive sharing (' + folderName + '): ' + shareErr.message);
    }
  }
  folderId = folder.getId();
  props.setProperty(propKey, folderId);
  return folderId;
}

function setupBukhurMalangDatabase() {
  var props = PropertiesService.getScriptProperties();
  var ss = bmResolveTargetSpreadsheet_(props);

  var firstCreatedSheet = null;
  for (var i = 0; i < BM_SHEET_DEFINITIONS.length; i++) {
    var s = bmEnsureTableSheet_(ss, BM_SHEET_DEFINITIONS[i]);
    if (i === 0) {
      firstCreatedSheet = s;
    }
  }

  // Hapus tab bawaan kosong ("Sheet1", "Lembar1", dll.) bila masih kosong
  var defaultTabNames = ['Sheet1', 'Lembar1', 'Sheet 1', 'الورقة1', 'Feuille 1'];
  for (var d = 0; d < defaultTabNames.length; d++) {
    var defaultSheet = ss.getSheetByName(defaultTabNames[d]);
    if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
      try {
        ss.deleteSheet(defaultSheet);
      } catch (delErr) {
        // Lewati bila tidak bisa dihapus
      }
    }
  }

  // Catat penanda inisialisasi di SiteConfig jika masih kosong agar terlihat aktif
  var configSheet = ss.getSheetByName('SiteConfig');
  if (configSheet && configSheet.getLastRow() <= 1) {
    var nowIso = new Date().toISOString();
    configSheet.getRange(2, 1, 1, 3).setNumberFormat('@').setValues([
      ['__schemaStatus', JSON.stringify({ initialized: true, version: '1.1', initializedAt: nowIso }), nowIso]
    ]);
  }

  if (firstCreatedSheet) {
    try {
      ss.setActiveSheet(ss.getSheetByName('Products') || firstCreatedSheet);
    } catch (actErr) {
      // Abaikan
    }
  }

  // Pastikan seluruh tabel langsung ter-render di Google Sheets
  SpreadsheetApp.flush();

  // Siapkan folder Google Drive (dibungkus try/catch agar tidak menggagalkan tabel Sheet)
  var publicFolderId = '';
  var privateFolderId = '';
  try {
    publicFolderId = bmEnsureDriveFolder_(props, 'PUBLIC_FOLDER_ID', 'BUKHUR_MALANG_PUBLIC_MEDIA', true);
    privateFolderId = bmEnsureDriveFolder_(props, 'PRIVATE_FOLDER_ID', 'BUKHUR_MALANG_PRIVATE_SIGNED_DOCS', false);
  } catch (driveErr) {
    Logger.log('Peringatan folder Google Drive (tabel Sheet tetap berhasil dibuat): ' + driveErr.message);
  }

  // Buat API_SECRET acak yang aman
  var apiSecret = props.getProperty('API_SECRET');
  if (!apiSecret) {
    apiSecret = 'BM-' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    props.setProperty('API_SECRET', apiSecret);
  }

  Logger.log('==============================================================');
  Logger.log('SETUP DATABASE BUKHUR MALANG BERHASIL!');
  Logger.log('Spreadsheet URL : ' + ss.getUrl());
  Logger.log('Spreadsheet ID  : ' + ss.getId());
  Logger.log('Tabel Database  : SiteConfig, Products, LegalityDocuments, Gallery, MediaLibrary, PartnerInquiries, PrivateAgreements, ActivityLog');
  Logger.log('Public Folder   : ' + (publicFolderId || '(opsional - dibuat otomatis saat upload)'));
  Logger.log('Private Folder  : ' + (privateFolderId || '(opsional - dibuat otomatis saat upload)'));
  Logger.log('API_SECRET      : ' + apiSecret);
  Logger.log('LANGKAH BERIKUTNYA: Deploy -> Web App (Anyone) -> Salin URL & API_SECRET ke Dashboard Admin -> Push ke Google Sheets.');
  Logger.log('==============================================================');

  try {
    ss.toast('8 tabel database BUKHUR MALANG siap! Cek Execution Log / Menu BUKHUR MALANG DB untuk API_SECRET.', 'Setup Berhasil', 8);
  } catch (toastErr) {
    // Normal jika dijalankan dari editor Apps Script
  }

  return {
    ok: true,
    spreadsheetUrl: ss.getUrl(),
    spreadsheetId: ss.getId(),
    publicFolderId: publicFolderId,
    privateFolderId: privateFolderId,
    tables: BM_SHEET_DEFINITIONS.map(function (t) { return t.name; })
  };
}

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('BUKHUR MALANG DB')
      .addItem('1. Buat / Perbaiki 8 Tabel Database', 'setupBukhurMalangDatabase')
      .addItem('2. Lihat Info Koneksi & API_SECRET', 'showBukhurMalangConnectionInfo')
      .addItem('3. Putar Ulang (Rotate) API_SECRET', 'rotateBukhurMalangApiSecret')
      .addToUi();
  } catch (err) {
    // Abaikan jika bukan konteks UI Spreadsheet
  }
}

function showBukhurMalangConnectionInfo() {
  var props = PropertiesService.getScriptProperties();
  var ss = bmResolveTargetSpreadsheet_(props);
  var apiSecret = props.getProperty('API_SECRET') || '(Belum dibuat — jalankan menu 1 terlebih dahulu)';
  var msg =
    'Spreadsheet ID:\n' + ss.getId() + '\n\n' +
    'API_SECRET:\n' + apiSecret + '\n\n' +
    'Langkah Sinkronisasi:\n' +
    '1. Di Apps Script: Deploy -> New deployment -> Web App (Execute as: Me, Who has access: Anyone).\n' +
    '2. Tempel URL (.../exec) & API_SECRET di Dashboard Admin -> Pengaturan Website.\n' +
    '3. Klik "Uji Koneksi" lalu "Push ke Google Sheets".';
  Logger.log(msg);
  try {
    SpreadsheetApp.getUi().alert('Info Koneksi BUKHUR MALANG DB', msg, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (err) {
    // Editor Apps Script fallback: sudah tercatat di Logger
  }
}

function rotateBukhurMalangApiSecret() {
  var props = PropertiesService.getScriptProperties();
  var nextSecret = 'BM-' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  props.setProperty('API_SECRET', nextSecret);
  Logger.log('API_SECRET BARU: ' + nextSecret);
  try {
    SpreadsheetApp.getUi().alert('API_SECRET Baru', 'Salin API_SECRET baru ini ke Dashboard Admin:\n\n' + nextSecret, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (err) {
    // Editor Apps Script fallback
  }
  return nextSecret;
}
