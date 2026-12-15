import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { CODE_GS_CODE, SETUP_GS_CODE } from '../data/appsScriptTemplates';
import { INITIAL_SITE_STATE } from '../data/seedData';
import { parseAppsScriptResponseText } from './appsScriptValidation';

interface MockRangeOps {
  getValues: () => unknown[][];
  setValues: (vals: unknown[][]) => MockRangeOps;
  clearContent: () => MockRangeOps;
  setFontWeight: () => MockRangeOps;
  setBackground: () => MockRangeOps;
  setFontColor: () => MockRangeOps;
  setVerticalAlignment: () => MockRangeOps;
  setWrap: () => MockRangeOps;
  setNumberFormat: (fmt: string) => MockRangeOps;
  applyRowBanding: () => {
    setHeaderRowColor: () => void;
    setFirstRowColor: () => void;
    setSecondRowColor: () => void;
  };
}

class MockSheet {
  name: string;
  cells: Map<string, unknown> = new Map();
  formats: Map<string, string> = new Map();
  maxCols = 26;
  maxRows = 1000;
  frozenRows = 0;

  constructor(name: string) {
    this.name = name;
  }

  private key(r: number, c: number) {
    return `${r}:${c}`;
  }

  getName() {
    return this.name;
  }

  getMaxColumns() {
    return this.maxCols;
  }

  getMaxRows() {
    return this.maxRows;
  }

  insertColumnsAfter(_after: number, count: number) {
    this.maxCols += count;
  }

  getLastRow() {
    let maxRow = 0;
    for (const [k, v] of this.cells.entries()) {
      if (v !== '' && v !== null && v !== undefined) {
        const r = Number(k.split(':')[0]);
        if (r > maxRow) maxRow = r;
      }
    }
    return maxRow;
  }

  getLastColumn() {
    let maxCol = 0;
    for (const [k, v] of this.cells.entries()) {
      if (v !== '' && v !== null && v !== undefined) {
        const c = Number(k.split(':')[1]);
        if (c > maxCol) maxCol = c;
      }
    }
    return maxCol;
  }

  setFrozenRows(n: number) {
    this.frozenRows = n;
  }

  setRowHeight() {}
  setColumnWidth() {}
  getBandings() {
    return [];
  }

  getRange(row: number, col: number, numRows = 1, numCols = 1): MockRangeOps {
    const ops: MockRangeOps = {
      getValues: () => {
        const out: unknown[][] = [];
        for (let r = 0; r < numRows; r++) {
          const rowArr: unknown[] = [];
          for (let c = 0; c < numCols; c++) {
            rowArr.push(this.cells.get(this.key(row + r, col + c)) ?? '');
          }
          out.push(rowArr);
        }
        return out;
      },
      setValues: (vals: unknown[][]) => {
        for (let r = 0; r < vals.length; r++) {
          for (let c = 0; c < vals[r].length; c++) {
            const val = vals[r][c];
            if (typeof val === 'string' && val.length > 50000) {
              throw new Error('Your input contains more than the maximum of 50000 characters in a single cell.');
            }
            this.cells.set(this.key(row + r, col + c), val);
          }
        }
        return ops;
      },
      clearContent: () => {
        for (let r = 0; r < numRows; r++) {
          for (let c = 0; c < numCols; c++) {
            this.cells.delete(this.key(row + r, col + c));
          }
        }
        return ops;
      },
      setFontWeight: () => ops,
      setBackground: () => ops,
      setFontColor: () => ops,
      setVerticalAlignment: () => ops,
      setWrap: () => ops,
      setNumberFormat: (fmt: string) => {
        for (let r = 0; r < numRows; r++) {
          for (let c = 0; c < numCols; c++) {
            this.formats.set(this.key(row + r, col + c), fmt);
          }
        }
        return ops;
      },
      applyRowBanding: () => ({
        setHeaderRowColor: () => {},
        setFirstRowColor: () => {},
        setSecondRowColor: () => {},
      }),
    };
    return ops;
  }
}

class MockSpreadsheet {
  id: string;
  name: string;
  sheets: MockSheet[] = [];
  activeSheet: MockSheet | null = null;

  constructor(id: string, name: string, initialTab = 'Sheet1') {
    this.id = id;
    this.name = name;
    const s = new MockSheet(initialTab);
    this.sheets.push(s);
    this.activeSheet = s;
  }

  getId() {
    return this.id;
  }

  getName() {
    return this.name;
  }

  getUrl() {
    return `https://docs.google.com/spreadsheets/d/${this.id}/edit`;
  }

  getSheets() {
    return [...this.sheets];
  }

  getSheetByName(name: string) {
    return this.sheets.find((s) => s.name === name) ?? null;
  }

  insertSheet(name: string) {
    const s = new MockSheet(name);
    this.sheets.push(s);
    return s;
  }

  deleteSheet(sheet: MockSheet) {
    this.sheets = this.sheets.filter((s) => s !== sheet);
  }

  setActiveSheet(sheet: MockSheet) {
    this.activeSheet = sheet;
  }

  toast() {}
}

function createAppsScriptSandbox(options: { boundSheet: MockSpreadsheet | null; throwOnPublicShare?: boolean }) {
  const properties = new Map<string, string>();
  const spreadsheets = new Map<string, MockSpreadsheet>();
  if (options.boundSheet) {
    spreadsheets.set(options.boundSheet.id, options.boundSheet);
  }
  const folders = new Map<string, { id: string; name: string }>();
  let uuidCounter = 0;
  let createdSpreadsheetsCount = 0;
  const logs: string[] = [];

  const context: Record<string, unknown> = {
    Logger: {
      log: (msg: string) => logs.push(String(msg)),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => properties.get(k) ?? null,
        setProperty: (k: string, v: string) => {
          properties.set(k, String(v));
        },
      }),
    },
    Utilities: {
      getUuid: () => {
        uuidCounter += 1;
        return `11112222-3333-4444-5555-66667777000${uuidCounter}`;
      },
      base64Decode: (s: string) => Buffer.from(s, 'base64'),
      newBlob: (b: Buffer, type: string, name: string) => ({ b, type, name }),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (txt: string) => ({
        txt,
        setMimeType: () => ({
          getContent: () => txt,
        }),
      }),
    },
    DriveApp: {
      Access: { ANYONE_WITH_LINK: 'ANYONE_WITH_LINK', PRIVATE: 'PRIVATE' },
      Permission: { VIEW: 'VIEW', NONE: 'NONE' },
      getFileById: (id: string) => ({
        isTrashed: () => !spreadsheets.has(id),
      }),
      getFolderById: (id: string) => {
        const f = folders.get(id);
        if (!f) throw new Error('Folder not found');
        return {
          getId: () => f.id,
          isTrashed: () => false,
        };
      },
      createFolder: (name: string) => {
        const id = `folder-${folders.size + 1}`;
        folders.set(id, { id, name });
        return {
          getId: () => id,
          setSharing: () => {
            if (options.throwOnPublicShare) {
              throw new Error('Access denied by Workspace policy');
            }
          },
          createFile: () => ({ getId: () => 'file-1', getName: () => 'uploaded.jpg' }),
        };
      },
    },
    SpreadsheetApp: {
      BandingTheme: { GREEN: 'GREEN' },
      getActiveSpreadsheet: () => options.boundSheet,
      openById: (id: string) => {
        const ss = spreadsheets.get(id);
        if (!ss) throw new Error('Spreadsheet not found');
        return ss;
      },
      create: (name: string) => {
        createdSpreadsheetsCount += 1;
        const ss = new MockSpreadsheet(`created-ss-${createdSpreadsheetsCount}`, name);
        spreadsheets.set(ss.id, ss);
        return ss;
      },
      flush: () => {},
      getUi: () => {
        throw new Error('Cannot call SpreadsheetApp.getUi() from this context.');
      },
    },
  };

  vm.createContext(context);
  vm.runInContext(SETUP_GS_CODE, context);
  vm.runInContext(CODE_GS_CODE, context);

  return {
    context: context as Record<string, (...args: unknown[]) => unknown>,
    properties,
    spreadsheets,
    logs,
    getCreatedSpreadsheetsCount: () => createdSpreadsheetsCount,
  };
}

test('setup.gs and code.gs files match the Admin Dashboard templates verbatim', () => {
  const setupFile = fs.readFileSync(path.resolve(process.cwd(), 'google-apps-script/setup.gs'), 'utf8');
  const codeFile = fs.readFileSync(path.resolve(process.cwd(), 'google-apps-script/code.gs'), 'utf8');
  assert.equal(SETUP_GS_CODE, setupFile);
  assert.equal(CODE_GS_CODE, codeFile);
});

test('setupBukhurMalangDatabase creates all 8 tables inside the active bound Google Sheet even if Drive sharing fails', () => {
  const boundSheet = new MockSpreadsheet('sheet-user-open', 'Database Bukhur Malang', 'Lembar1');
  const env = createAppsScriptSandbox({ boundSheet, throwOnPublicShare: true });

  const result = env.context.setupBukhurMalangDatabase() as {
    ok: boolean;
    spreadsheetId: string;
    tables: string[];
  };

  assert.equal(result.ok, true);
  assert.equal(result.spreadsheetId, 'sheet-user-open');
  assert.equal(env.getCreatedSpreadsheetsCount(), 0, 'Must NOT create a separate hidden spreadsheet when bound to a Google Sheet');

  const sheetNames = boundSheet.getSheets().map((s) => s.getName());
  assert.deepEqual(sheetNames, [
    'SiteConfig',
    'Products',
    'LegalityDocuments',
    'Gallery',
    'MediaLibrary',
    'PartnerInquiries',
    'PrivateAgreements',
    'ActivityLog',
  ]);
  assert.equal(boundSheet.getSheetByName('Lembar1'), null, 'Empty default Lembar1 tab should be removed');
  assert.ok(env.properties.get('API_SECRET')?.startsWith('BM-'));

  const productsHeaders = boundSheet.getSheetByName('Products')!.getRange(1, 1, 1, 8).getValues()[0];
  assert.deepEqual(productsHeaders, ['Id', 'Code', 'NameId', 'NameAr', 'Category', 'Published', 'UpdatedAt', 'JsonValue']);
});

test('setupBukhurMalangDatabase creates a new spreadsheet when run standalone without a bound Google Sheet', () => {
  const env = createAppsScriptSandbox({ boundSheet: null });
  const result = env.context.setupBukhurMalangDatabase() as { ok: boolean; spreadsheetId: string };

  assert.equal(result.ok, true);
  assert.equal(env.getCreatedSpreadsheetsCount(), 1);
  assert.equal(env.properties.get('SPREADSHEET_ID'), result.spreadsheetId);
  const created = env.spreadsheets.get(result.spreadsheetId)!;
  assert.equal(created.getSheets().length, 8);
});

test('code.gs push_state, pull_state, submit_inquiry, and public_site sync cleanly and self-heal missing sheets', () => {
  const boundSheet = new MockSpreadsheet('sheet-sync', 'Sync Sheet', 'Sheet1');
  const env = createAppsScriptSandbox({ boundSheet });
  env.context.setupBukhurMalangDatabase();
  const secret = env.properties.get('API_SECRET')!;

  // Simulate user accidentally deleting PartnerInquiries tab before sync
  const deletedInq = boundSheet.getSheetByName('PartnerInquiries')!;
  boundSheet.deleteSheet(deletedInq);
  assert.equal(boundSheet.getSheetByName('PartnerInquiries'), null);

  // Push full website state
  const pushResp = env.context.doPost({
    postData: {
      contents: JSON.stringify({
        action: 'push_state',
        secret,
        state: {
          ...INITIAL_SITE_STATE,
          inquiries: [
            {
              id: 'inq-test-1',
              fullName: 'Faisal Al-Qahtani',
              companyName: 'Al-Haramain Oud Trading',
              country: 'Arab Saudi',
              city: 'Riyadh',
              email: 'faisal@alharamain.sa',
              whatsapp: '+966501234567',
              businessType: 'Importir',
              productInterest: 'Bukhur Kalimantan Royal Selection',
              estimatedOrder: '500 kg',
              partnershipType: 'Distributor',
              message: 'Mohon kirim katalog',
              language: 'id',
              status: 'new',
              internalNotes: '',
              createdAt: '2026-12-15T00:00:00Z',
            },
          ],
        },
      }),
    },
  }) as { getContent: () => string };

  const pushJson = JSON.parse(pushResp.getContent()) as { ok: boolean; summary: { products: number; inquiries: number } };
  assert.equal(pushJson.ok, true);
  assert.equal(pushJson.summary.products, INITIAL_SITE_STATE.products.length);
  assert.equal(pushJson.summary.inquiries, 1);

  // PartnerInquiries should be auto-recreated and formatted as plain text '@' for WhatsApp +966...
  const inqSheet = boundSheet.getSheetByName('PartnerInquiries')!;
  assert.ok(inqSheet, 'Missing sheet should be auto-created during sync');
  assert.equal(inqSheet.getRange(2, 8, 1, 1).getValues()[0][0], '+966501234567');
  assert.equal(inqSheet.formats.get('2:8'), '@');

  // Public site payload must NEVER expose private agreements or partner inquiries
  const pubResp = env.context.doGet({ parameter: { action: 'public_site' } }) as { getContent: () => string };
  const pubJson = JSON.parse(pubResp.getContent()) as { ok: boolean; data: Record<string, unknown> };
  assert.equal(pubJson.ok, true);
  assert.equal('agreements' in pubJson.data, false);
  assert.equal('inquiries' in pubJson.data, false);
  assert.ok(Array.isArray(pubJson.data.products));

  // Pull state round-trip
  const pullResp = env.context.doPost({
    postData: { contents: JSON.stringify({ action: 'pull_state', secret }) },
  }) as { getContent: () => string };
  const pullJson = JSON.parse(pullResp.getContent()) as {
    ok: boolean;
    state: { products: unknown[]; agreements: unknown[]; inquiries: unknown[] };
  };
  assert.equal(pullJson.ok, true);
  assert.equal(pullJson.state.products.length, INITIAL_SITE_STATE.products.length);
  assert.equal(pullJson.state.agreements.length, INITIAL_SITE_STATE.agreements.length);
  assert.equal(pullJson.state.inquiries.length, 1);
});

test('parseAppsScriptResponseText reports clear error when Apps Script returns HTML instead of JSON', () => {
  assert.throws(
    () => parseAppsScriptResponseText('<!DOCTYPE html><html><body>Sign in</body></html>', 200),
    /Execute as: Me.*Who has access: Anyone/i
  );
  assert.deepEqual(parseAppsScriptResponseText('{"ok":true}', 200), { ok: true });
});
