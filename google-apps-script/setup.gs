/**
 * ============================================================================
 * BUKHUR MALANG — GOOGLE APPS SCRIPT DATABASE INITIALIZER (setup.gs)
 * ============================================================================
 * Cara Penggunaan:
 * 1. Buka https://script.google.com -> Buat Project baru bernama "BUKHUR MALANG DB".
 * 2. Buat dua file di editor Apps Script:
 *    - setup.gs (tempel seluruh kode ini)
 *    - code.gs  (tempel seluruh kode dari google-apps-script/code.gs)
 * 3. Pilih fungsi "setupBukhurMalangDatabase" lalu klik tombol RUN (Jalankan).
 * 4. Izinkan akses Google Sheets & Google Drive saat diminta.
 * 5. Buka Execution Log untuk menyalin API_SECRET & URL Spreadsheet.
 * 6. Klik Deploy -> New Deployment -> Web App -> Execute as: Me -> Who has access: Anyone.
 * 7. Salin URL Web App (.../exec) & API_SECRET ke Dashboard Admin -> Pengaturan Website.
 */

function setupBukhurMalangDatabase() {
  var props = PropertiesService.getScriptProperties();
  var ss = null;
  var existingId = props.getProperty('SPREADSHEET_ID');

  if (existingId) {
    try {
      ss = SpreadsheetApp.openById(existingId);
    } catch (err) {
      ss = null;
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create('BUKHUR MALANG — Database Resmi B2B');
    props.setProperty('SPREADSHEET_ID', ss.getId());
  }

  var sheetDefinitions = [
    { name: 'SiteConfig', headers: ['Key', 'JsonValue', 'UpdatedAt'] },
    { name: 'Products', headers: ['Id', 'Code', 'NameId', 'NameAr', 'Category', 'Published', 'UpdatedAt', 'JsonValue'] },
    { name: 'LegalityDocuments', headers: ['Id', 'Category', 'TitleId', 'Visibility', 'Status', 'UpdatedAt', 'JsonValue'] },
    { name: 'Gallery', headers: ['Id', 'Category', 'MediaType', 'TitleId', 'Url', 'JsonValue'] },
    { name: 'MediaLibrary', headers: ['Id', 'Name', 'Type', 'MimeType', 'Url', 'CreatedAt', 'JsonValue'] },
    { name: 'PartnerInquiries', headers: ['Id', 'CreatedAt', 'FullName', 'CompanyName', 'Country', 'City', 'Email', 'WhatsApp', 'BusinessType', 'ProductInterest', 'EstimatedOrder', 'PartnershipType', 'Status', 'InternalNotes', 'JsonValue'] },
    { name: 'PrivateAgreements', headers: ['Id', 'AgreementNumber', 'Title', 'SecondParty', 'Country', 'Status', 'Version', 'UpdatedAt', 'JsonValue'] },
    { name: 'ActivityLog', headers: ['Id', 'Timestamp', 'Actor', 'Module', 'ActionId', 'ActionAr', 'JsonValue'] }
  ];

  sheetDefinitions.forEach(function (def) {
    var sheet = ss.getSheetByName(def.name);
    if (!sheet) {
      sheet = ss.insertSheet(def.name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
      sheet.getRange(1, 1, 1, def.headers.length)
        .setFontWeight('bold')
        .setBackground('#0B3027')
        .setFontColor('#F8F5ED');
      sheet.setFrozenRows(1);
    }
  });

  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }

  var publicFolderId = props.getProperty('PUBLIC_FOLDER_ID');
  if (!publicFolderId) {
    var pubFolder = DriveApp.createFolder('BUKHUR_MALANG_PUBLIC_MEDIA');
    pubFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    publicFolderId = pubFolder.getId();
    props.setProperty('PUBLIC_FOLDER_ID', publicFolderId);
  }

  var privateFolderId = props.getProperty('PRIVATE_FOLDER_ID');
  if (!privateFolderId) {
    var privFolder = DriveApp.createFolder('BUKHUR_MALANG_PRIVATE_SIGNED_DOCS');
    privFolder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    privateFolderId = privFolder.getId();
    props.setProperty('PRIVATE_FOLDER_ID', privateFolderId);
  }

  var apiSecret = props.getProperty('API_SECRET');
  if (!apiSecret) {
    apiSecret = 'BM-' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    props.setProperty('API_SECRET', apiSecret);
  }

  Logger.log('==============================================================');
  Logger.log('SETUP DATABASE BUKHUR MALANG BERHASIL!');
  Logger.log('Spreadsheet URL : ' + ss.getUrl());
  Logger.log('Spreadsheet ID  : ' + ss.getId());
  Logger.log('Public Folder   : ' + publicFolderId);
  Logger.log('Private Folder  : ' + privateFolderId);
  Logger.log('API_SECRET      : ' + apiSecret);
  Logger.log('SIMPAN API_SECRET INI KE DASHBOARD ADMIN -> PENGATURAN WEBSITE');
  Logger.log('==============================================================');

  return {
    ok: true,
    spreadsheetUrl: ss.getUrl(),
    spreadsheetId: ss.getId(),
    publicFolderId: publicFolderId,
    privateFolderId: privateFolderId
  };
}

function rotateBukhurMalangApiSecret() {
  var props = PropertiesService.getScriptProperties();
  var nextSecret = 'BM-' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  props.setProperty('API_SECRET', nextSecret);
  Logger.log('API_SECRET BARU: ' + nextSecret);
  return nextSecret;
}
