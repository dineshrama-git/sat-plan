// Lets the activities dashboard read and add rows in Addy's "Volunteer Hours Log" sheet.
// Run this from Addy's own Google account, because she owns the sheet. See README.md.
const SHEET_ID = '1EeWJHYySQzD-gpbSISgQmX41qu3_bReXszvF-wM3M6c';
const FIRST_ROW = 10; // first row of entries, under the Date / Start / End / Hours / Organization / Description headers
const props = () => PropertiesService.getScriptProperties();

function setup() {
  if (!props().getProperty('CODE')) newCode();
  else console.log('Private code: ' + props().getProperty('CODE'));
}

function newCode() {
  props().setProperty('CODE', Utilities.getUuid().replace(/-/g, '').slice(0, 16));
  console.log('Private code: ' + props().getProperty('CODE'));
}

const sheet_ = () => SpreadsheetApp.openById(SHEET_ID).getSheets()[0];

function rows_(sh) {
  const last = sh.getLastRow();
  if (last < FIRST_ROW) return [];
  return sh.getRange(FIRST_ROW, 1, last - FIRST_ROW + 1, 6).getDisplayValues()
    .map((v, i) => ({ r: FIRST_ROW + i, a: v[0], b: v[1], c: v[2], d: v[3], e: v[4], f: v[5] }))
    .filter(x => x.a || x.e || x.f);
}

function doGet() {
  return ContentService.createTextOutput('Hours log connected. Use the dashboard.');
}

function doPost(e) {
  const reply = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'format' }); }
  const code = props().getProperty('CODE');
  if (!code || q.code !== code) return reply({ ok: false, error: 'code' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return reply({ ok: false, error: 'busy' });
  try {
    const sh = sheet_();
    if (q.op === 'list') return reply({ ok: true, rows: rows_(sh) });

    if (q.op === 'add') {
      const x = q.row || {};
      const ok = /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(x.a) && /^\d{1,2}:\d{2}$/.test(x.b) && /^\d{1,2}:\d{2}$/.test(x.c) &&
        typeof x.d === 'string' && x.d.length > 0 && x.d.length <= 20 &&
        typeof x.e === 'string' && x.e.length > 0 && x.e.length <= 80 &&
        typeof x.f === 'string' && x.f.length <= 300;
      if (!ok) return reply({ ok: false, error: 'format' });
      const row = Math.max(FIRST_ROW, sh.getLastRow() + 1);
      const rng = sh.getRange(row, 1, 1, 6);
      rng.setNumberFormat('@').setValues([[x.a, x.b, x.c, x.d, x.e, x.f]]); // plain text, so nothing is turned into a date or formula
      return reply({ ok: true, rows: rows_(sh) });
    }

    if (q.op === 'del') {
      const r = Number(q.r);
      if (!Number.isInteger(r) || r < FIRST_ROW || r > sh.getLastRow()) return reply({ ok: false, error: 'gone' });
      const v = sh.getRange(r, 1, 1, 6).getDisplayValues()[0];
      if (v[0] !== q.a || v[5] !== q.f) return reply({ ok: false, error: 'changed' }); // the row moved or was edited
      sh.deleteRow(r);
      return reply({ ok: true, rows: rows_(sh) });
    }
    return reply({ ok: false, error: 'format' });
  } finally { lock.releaseLock(); }
}
