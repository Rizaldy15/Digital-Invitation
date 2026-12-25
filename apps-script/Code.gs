/* Bound to the private guest spreadsheet. Owner functions end in _ and cannot
 * be invoked through google.script.run. See SECURITY-SETUP.md before deployment. */
const CONFIG = {
  spreadsheetId: '1mp3f_l-f6ZNi9FgUvmarQG7h5j7g6d8DGFsxRgTcdm4',
  siteUrl: 'https://rizaldy15.github.io/Digital-Invitation/',
  // Fill these with the exact source tab/header names before syncing.
  sources: [{ sheet: 'ISI_NAMA_TAB_TAMU', nameHeader: 'Nama' }],
  sessionHours: 12
};
const HEADERS = {
  Invitations: ['ID', 'Nama', 'Aktif', 'Token Undangan', 'Token QR', 'Link Undangan', 'Status', 'Waktu Checkin', 'Petugas'],
  Staff: ['ID', 'Nama', 'Aktif', 'Hash Aktivasi', 'Batas Aktivasi', 'Aktivasi Dipakai', 'Hash Sesi', 'Batas Sesi'],
  RSVP_Secure: ['ID Undangan', 'Waktu', 'Nama', 'Kehadiran', 'Jumlah', 'Ucapan', 'Izin Publikasi', 'Status Tampil'],
  Event: ['Tanggal', 'Mulai Akad', 'Selesai Akad', 'Mulai Resepsi', 'Selesai Resepsi', 'Nama Venue', 'Alamat', 'Link Maps', 'Embed Maps']
};

function book_() { return SpreadsheetApp.openById(CONFIG.spreadsheetId); }
function sheet_(name) {
  const s = book_().getSheetByName(name);
  if (!s) throw new Error('SETUP_REQUIRED');
  const expected = HEADERS[name];
  if (expected && JSON.stringify(s.getRange(1, 1, 1, expected.length).getValues()[0]) !== JSON.stringify(expected)) throw new Error('SCHEMA_MISMATCH');
  return s;
}
function rows_(name) {
  const s = sheet_(name);
  return s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, HEADERS[name].length).getValues();
}
function locked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) throw new Error('BUSY');
  try { const result = fn(); SpreadsheetApp.flush(); return result; }
  finally { lock.releaseLock(); }
}
function hash_(value) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)
    .map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('');
}
function mint_(purpose) {
  const secret = PropertiesService.getScriptProperties().getProperty('TOKEN_SECRET');
  if (!/^[a-f0-9]{64}$/i.test(secret || '')) throw new Error('SETUP_REQUIRED');
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(
    purpose + ':' + Utilities.getUuid() + ':' + Date.now(), secret, Utilities.Charset.UTF_8)).replace(/=+$/, '');
}
function token_(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new Error('INVALID_TOKEN');
  return value;
}
function text_(value, max) {
  if (typeof value !== 'string' || value.length > max) throw new Error('INVALID_INPUT');
  return value.trim();
}
function safeCell_(value) { return /^[=+@\-\t\r\n]/.test(value) ? "'" + value : value; }
function active_(value) { return value === true || value === 'TRUE'; }
function iso_(value) { return value instanceof Date ? value.toISOString() : ''; }
function guest_(token, column) {
  token_(token);
  const list = rows_('Invitations');
  const index = list.findIndex(r => r[column] === token && active_(r[2]));
  if (index < 0) throw new Error('INVALID_INVITATION');
  return { row: index + 2, values: list[index] };
}
function eventDetails_() {
  const [date, akadStart, akadEnd, resepsiStart, resepsiEnd, venue, address, mapsUrl, mapEmbedUrl] = sheet_('Event')
    .getRange(2, 1, 1, HEADERS.Event.length).getValues()[0]
    .map(value => typeof value === 'string' ? value.trim() : null);
  const dateCheck = new Date(date + 'T00:00:00Z');
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(dateCheck.getTime()) &&
    dateCheck.toISOString().slice(0, 10) === date;
  const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  const validAkad = timePattern.test(akadStart) &&
    (akadEnd === '' || (timePattern.test(akadEnd) && akadEnd > akadStart));
  const validResepsi = timePattern.test(resepsiStart) && timePattern.test(resepsiEnd) && resepsiEnd > resepsiStart;
  const validMaps = /^https:\/\/(?:www\.google\.com\/maps(?:[/?][^\s]*)?|maps\.app\.goo\.gl\/[\w-]+(?:\?[^\s]*)?)$/.test(mapsUrl);
  const validEmbed = mapEmbedUrl === '' || /^https:\/\/www\.google\.com\/maps\/embed\?[^\s]+$/.test(mapEmbedUrl);
  if (!validDate || !validAkad || !validResepsi || !venue || !address || !validMaps || !validEmbed) {
    throw new Error('EVENT_NOT_READY');
  }
  return { date, akadStart, akadEnd, resepsiStart, resepsiEnd, venue, address, mapsUrl, mapEmbedUrl };
}
function staff_(session) {
  const digest = hash_(token_(session));
  const list = rows_('Staff');
  const index = list.findIndex(r => r[6] === digest && active_(r[2]));
  if (index < 0 || !Number.isFinite(new Date(list[index][7]).getTime()) || new Date(list[index][7]).getTime() <= Date.now() || !list[index][7]) throw new Error('STAFF_REQUIRED');
  return { row: index + 2, values: list[index] };
}
function attendance_(guest) {
  const r = guest.values;
  return { name: String(r[1]), checked: r[6] === 'CHECKED', checkedAt: iso_(r[7]), staff: String(r[8] || '') };
}

function doGet(e) {
  const channel = String(e && e.parameter && e.parameter.channel || '');
  if (!/^[a-f0-9]{32}$/.test(channel)) return HtmlService.createHtmlOutput('Buka halaman undangan atau petugas dari website resmi.');
  const t = HtmlService.createTemplateFromFile('Bridge');
  t.channel = channel;
  t.origin = CONFIG.siteUrl.match(/^https:\/\/[^/]+/)[0];
  return t.evaluate().setTitle('Koneksi undangan').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Only public RPC entry point. Never trust the browser's name, status or role.
function api(action, p) {
  try {
    if (!p || typeof p !== 'object') throw new Error('INVALID_INPUT');
    let result;
    switch (action) {
      case 'guest': {
        const g = guest_(p.token, 3).values;
        result = { name: String(g[1]), ticket: g[4], event: eventDetails_() };
        break;
      }
      case 'rsvp': result = locked_(() => saveRsvp_(p)); break;
      case 'wishes':
        guest_(p.token, 3);
        result = rows_('RSVP_Secure').filter(r => active_(r[6]) && r[7] === 'TAMPIL' && r[5])
          .slice(-30).reverse().map(r => ({ name: String(r[2]), message: String(r[5]) }));
        break;
      case 'activate': result = locked_(() => activate_(p)); break;
      case 'session': {
        const s = staff_(p.session).values;
        result = { name: String(s[1]), expiresAt: iso_(s[7]) }; break;
      }
      case 'inspect': staff_(p.session); result = attendance_(guest_(p.ticket, 4)); break;
      case 'checkin': result = locked_(() => {
        const s = staff_(p.session);
        const g = guest_(p.ticket, 4);
        if (g.values[6] !== 'CHECKED') {
          sheet_('Invitations').getRange(g.row, 7, 1, 3).setValues([['CHECKED', new Date(), s.values[0]]]);
          return attendance_(guest_(p.ticket, 4));
        }
        return attendance_(g);
      }); break;
      case 'logout': result = locked_(() => {
        const s = staff_(p.session);
        sheet_('Staff').getRange(s.row, 7, 1, 2).clearContent();
        return { loggedOut: true };
      }); break;
      default: throw new Error('INVALID_ACTION');
    }
    return { ok: true, data: result };
  } catch (err) {
    const allowed = ['SETUP_REQUIRED', 'SCHEMA_MISMATCH', 'EVENT_NOT_READY', 'BUSY', 'INVALID_TOKEN', 'INVALID_INPUT', 'INVALID_INVITATION', 'STAFF_REQUIRED', 'ACTIVATION_INVALID', 'INVALID_ACTION', 'RATE_LIMIT'];
    return { ok: false, error: allowed.indexOf(err.message) >= 0 ? err.message : 'SERVER_ERROR' };
  }
}
function activate_(p) {
  const digest = hash_(token_(p.code));
  const list = rows_('Staff');
  const i = list.findIndex(r => r[3] === digest && active_(r[2]));
  if (i < 0 || list[i][5] || !list[i][4] || !Number.isFinite(new Date(list[i][4]).getTime()) || new Date(list[i][4]).getTime() <= Date.now()) throw new Error('ACTIVATION_INVALID');
  const session = mint_('session');
  const expires = new Date(Date.now() + CONFIG.sessionHours * 3600000);
  sheet_('Staff').getRange(i + 2, 6, 1, 3).setValues([[new Date(), hash_(session), expires]]);
  return { session, name: String(list[i][1]), expiresAt: expires.toISOString() };
}
function saveRsvp_(p) {
  const g = guest_(p.token, 3).values;
  if (p.attendance !== 'Hadir' && p.attendance !== 'Tidak Hadir') throw new Error('INVALID_INPUT');
  if (!Number.isInteger(p.count) || p.count < 0 || p.count > 20 || (p.attendance === 'Hadir' && p.count < 1)) throw new Error('INVALID_INPUT');
  const message = text_(p.message, 1000);
  if (typeof p.consent !== 'boolean') throw new Error('INVALID_INPUT');
  const list = rows_('RSVP_Secure');
  const i = list.findIndex(r => r[0] === g[0]);
  if (i >= 0 && Date.now() - new Date(list[i][1]).getTime() < 5000) throw new Error('RATE_LIMIT');
  const row = [g[0], new Date(), safeCell_(String(g[1])), p.attendance, p.attendance === 'Hadir' ? p.count : 0, safeCell_(message), p.consent, 'MENUNGGU'];
  const s = sheet_('RSVP_Secure');
  s.getRange(i >= 0 ? i + 2 : s.getLastRow() + 1, 1, 1, row.length).setValues([row]);
  return { saved: true };
}

// OWNER OPERATIONS: run from the bound spreadsheet menu/editor only.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Undangan Aman')
    .addItem('1. Siapkan tab', 'setup_').addItem('2. Sinkronkan nama tamu', 'syncGuests_')
    .addItem('Buat akses petugas', 'createStaff_').addToUi();
}
function setup_() {
  // Validate the secret before creating any data.
  mint_('setup');
  const b = book_();
  Object.keys(HEADERS).forEach(name => {
    let s = b.getSheetByName(name);
    if (!s) { s = b.insertSheet(name); s.appendRow(HEADERS[name]); s.setFrozenRows(1); }
    sheet_(name);
  });
}
function syncGuests_() {
  return locked_(() => {
    const b = book_();
    const existing = rows_('Invitations');
    const output = existing.map(r => r.slice());
    const seen = new Set();
    const plans = [];
    CONFIG.sources.forEach(source => {
      if (HEADERS[source.sheet]) throw new Error('Source cannot be a system tab');
      const s = b.getSheetByName(source.sheet);
      if (!s) throw new Error('Source sheet missing: ' + source.sheet);
      const data = s.getDataRange().getValues();
      const nameCol = data[0].indexOf(source.nameHeader);
      if (nameCol < 0) throw new Error('Name header missing: ' + source.nameHeader);
      let idCol = data[0].indexOf('Invitation ID');
      if (idCol < 0) idCol = data[0].length;
      const ids = [];
      data.slice(1).forEach(r => {
        const name = String(r[nameCol] || '').trim();
        let id = String(r[idCol] || '');
        if (!name) { ids.push([id]); return; }
        if (!id) id = Utilities.getUuid();
        if (seen.has(id)) throw new Error('Duplicate Invitation ID: ' + id);
        seen.add(id); ids.push([id]);
        let row = output.find(v => v[0] === id);
        if (!row) { row = [id, '', true, mint_('invite'), mint_('ticket'), '', '', '', '']; output.push(row); }
        row[1] = safeCell_(name);
        row[5] = CONFIG.siteUrl + '?invite=' + row[3];
      });
      plans.push({ s, idCol, ids });
    });
    // Removed source rows lose access on the next sync; never auto-reactivate.
    output.forEach(r => { if (!seen.has(r[0])) r[2] = false; });
    plans.forEach(p => {
      p.s.getRange(1, p.idCol + 1).setValue('Invitation ID');
      if (p.ids.length) p.s.getRange(2, p.idCol + 1, p.ids.length, 1).setValues(p.ids);
    });
    if (output.length) sheet_('Invitations').getRange(2, 1, output.length, HEADERS.Invitations.length).setValues(output);
  });
}
function createStaff_() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.prompt('Akses petugas', 'Nama petugas/perangkat (maksimal 80 karakter)', ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const name = text_(answer.getResponseText(), 80);
  if (!name) return;
  const code = mint_('activation');
  locked_(() => sheet_('Staff').appendRow([Utilities.getUuid(), safeCell_(name), true, hash_(code), new Date(Date.now() + 86400000), '', '', '']));
  ui.alert('Kode aktivasi sekali pakai (berlaku 24 jam)', code + '\n\nBuka ' + CONFIG.siteUrl + 'staff.html di browser petugas. Simpan kode ini sebelum menutup dialog.', ui.ButtonSet.OK);
}
