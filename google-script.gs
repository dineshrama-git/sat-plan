// Stores SAT plan progress in a private Google Sheet. See README.md for setup.
const GROUPS = ['checks', 'notes', 'extras', 'busy', 'scores', 'tactics', 'mistakes', 'dates'];
const props = () => PropertiesService.getScriptProperties();

function setup() {
  if (!props().getProperty('SHEET')) {
    const ss = SpreadsheetApp.create('SAT plan progress'), sh = ss.getSheets()[0];
    sh.setName('data');
    sh.getRange('A:C').setNumberFormat('@');
    sh.getRange(1, 1, 1, 3).setValues([['item', 'value', 'changed']]);
    props().setProperty('SHEET', ss.getId());
  }
  if (!props().getProperty('CODE')) newCode();
  else console.log('Private code: ' + props().getProperty('CODE'));
}

function newCode() {
  props().setProperty('CODE', Utilities.getUuid().replace(/-/g, '').slice(0, 16));
  console.log('Private code: ' + props().getProperty('CODE'));
}

function doPost(e) {
  const reply = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return reply({ ok: false, error: 'format' }); }
  const code = props().getProperty('CODE');
  if (!code || q.code !== code) return reply({ ok: false, error: 'code' });
  const ops = Array.isArray(q.ops) ? q.ops : [];
  const good = o => o && typeof o.k === 'string' && o.k.length < 120 && GROUPS.includes(o.k.split('/')[0]) && Number.isFinite(o.t) && JSON.stringify(o.v === undefined ? null : o.v).length < 5000;
  if (ops.length > 2000 || !ops.every(good)) return reply({ ok: false, error: 'format' });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return reply({ ok: false, error: 'busy' });
  try {
    const sh = SpreadsheetApp.openById(props().getProperty('SHEET')).getSheetByName('data');
    const n = sh.getLastRow() - 1, map = {};
    if (n > 0) sh.getRange(2, 1, n, 3).getValues().forEach(r => { map[r[0]] = [r[0], JSON.parse(r[1]), Number(r[2])]; });
    let changed = false;
    ops.forEach(o => { if (!map[o.k] || o.t > map[o.k][2]) { map[o.k] = [o.k, o.v === undefined ? null : o.v, o.t]; changed = true; } });
    const rows = Object.values(map);
    if (changed) sh.getRange(2, 1, rows.length, 3).setNumberFormat('@').setValues(rows.map(r => [r[0], JSON.stringify(r[1]), String(r[2])]));
    return reply({ ok: true, rows: rows });
  } finally { lock.releaseLock(); }
}
