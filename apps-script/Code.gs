/* Bound to the private guest spreadsheet. Owner functions end in _ and cannot
 * be invoked through google.script.run. See docs/apps-script.md before deployment. */
const CONFIG = {
  spreadsheetId: '1mp3f_l-f6ZNi9FgUvmarQG7h5j7g6d8DGFsxRgTcdm4',
  siteUrl: 'https://rizaldy15.github.io/Digital-Invitation/',
  // Fill these with the exact source tab/header names before syncing, and keep
  // your own values when pasting a newer version of this file.
  sources: [{ sheet: 'ISI_NAMA_TAB_TAMU', nameHeader: 'Nama' }],
  // Long enough to activate staff phones the evening before the event.
  sessionHours: 36
};
const HEADERS = {
  Invitations: ['ID', 'Nama', 'Aktif', 'Token Undangan', 'Token QR', 'Link Undangan', 'Status', 'Waktu Checkin', 'Petugas'],
  Staff: ['ID', 'Nama', 'Aktif', 'Hash Aktivasi', 'Batas Aktivasi', 'Aktivasi Dipakai', 'Hash Sesi', 'Batas Sesi'],
  RSVP_Secure: ['ID Undangan', 'Waktu', 'Nama', 'Kehadiran', 'Jumlah', 'Ucapan', 'Izin Publikasi', 'Status Tampil'],
  Event: ['Tanggal', 'Mulai Akad', 'Selesai Akad', 'Mulai Resepsi', 'Selesai Resepsi', 'Nama Venue', 'Alamat', 'Link Maps', 'Embed Maps'],
  Undangan_Rekening: ['Bank', 'Nomor Rekening', 'Atas Nama'],
  Undangan_Orang_Tua: ['Ayah Nadia', 'Ibu Nadia', 'Ayah Aldy', 'Ibu Aldy']
};
// Filled in by hand. Stored as plain text so Sheets keeps leading zeros and typed dates.
const TEXT_TABS = ['Event', 'Undangan_Rekening', 'Undangan_Orang_Tua'];
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

let openBook_;
function book_() {
  if (!openBook_) openBook_ = SpreadsheetApp.openById(CONFIG.spreadsheetId);
  return openBook_;
}
function tab_(name) {
  const s = book_().getSheetByName(name);
  if (!s) throw new Error('SETUP_REQUIRED');
  return s;
}
function checkHeader_(name, header) {
  if (JSON.stringify(header) !== JSON.stringify(HEADERS[name])) throw new Error('SCHEMA_MISMATCH');
}
function sheet_(name) {
  const s = tab_(name);
  checkHeader_(name, s.getRange(1, 1, 1, HEADERS[name].length).getValues()[0]);
  return s;
}
// Header and rows come from one read, because every call to Sheets makes guests wait.
function rows_(name, asShown) {
  const s = tab_(name);
  const range = s.getRange(1, 1, Math.max(s.getLastRow(), 1), HEADERS[name].length);
  const [header, ...rows] = asShown ? range.getDisplayValues() : range.getValues();
  checkHeader_(name, header);
  return rows;
}
// These tabs only add detail, so a missing or renamed one must not lock guests out.
function optionalRows_(name, asShown) {
  try { return rows_(name, asShown); } catch (err) { return []; }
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
  const token = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(
    purpose + ':' + Utilities.getUuid() + ':' + Date.now(), secret, Utilities.Charset.UTF_8)).replace(/=+$/, '');
  // Sheets may take a cell that starts with "-" for a formula, so draw again.
  return token[0] === '-' ? mint_(purpose) : token;
}
function token_(value) {
  if (typeof value !== 'string' || !TOKEN.test(value)) throw new Error('INVALID_TOKEN');
  return value;
}
function text_(value, max) {
  if (typeof value !== 'string' || value.length > max) throw new Error('INVALID_INPUT');
  return value.trim();
}
function safeCell_(value) { return /^[=+@\-\t\r\n]/.test(value) ? "'" + value : value; }
function plainCell_(value) { return String(value).replace(/^'(?=[=+@\-\t\r\n])/, ''); }
function active_(value) { return value === true || value === 'TRUE'; }
function iso_(value) { return value instanceof Date ? value.toISOString() : ''; }
function guest_(token, column) {
  token_(token);
  const list = rows_('Invitations');
  const index = list.findIndex(r => r[column] === token && active_(r[2]));
  if (index < 0) throw new Error('INVALID_INVITATION');
  return { row: index + 2, values: list[index] };
}
// Sheets often converts typed dates and times to its own types, so accept both forms.
function date_(value) {
  const text = value instanceof Date && Number.isFinite(value.getTime())
    ? Utilities.formatDate(value, book_().getSpreadsheetTimeZone(), 'yyyy-MM-dd') : String(value).trim();
  const parsed = new Date(text + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === text ? text : null;
}
// Reads the time as shown in the cell: the Date behind a time-only cell is in 1899,
// where historical time zone offsets shift it by several minutes.
function time_(shown) {
  if (!shown) return '';
  const m = /^(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*(AM|PM|WIB)?$/i.exec(shown);
  if (!m) return null;
  let hour = Number(m[1]);
  if (/^[ap]m$/i.test(m[3])) {
    if (hour < 1 || hour > 12) return null;
    hour = hour % 12 + (/pm/i.test(m[3]) ? 12 : 0);
  }
  return hour > 23 || Number(m[2]) > 59 ? null : ('0' + hour).slice(-2) + ':' + m[2];
}
function checkEvent_() {
  const [first = []] = rows_('Event', true);
  const shown = HEADERS.Event.map((_, i) => String(first[i] || '').trim());
  // Only the raw value says whether 06/11/2027 means November or June.
  const [raw = []] = rows_('Event');
  const date = date_(raw[0]);
  const [akadStart, akadEnd, resepsiStart, resepsiEnd] = shown.slice(1, 5).map(time_);
  const [venue, address, mapsUrl, mapEmbedUrl] = shown.slice(5);
  const problems = [];
  if (!date) problems.push('Tanggal harus seperti 2027-11-06.');
  if (!akadStart || akadEnd === null || (akadEnd && akadEnd <= akadStart)) {
    problems.push('Jam akad harus seperti 09:30. Jam selesai boleh kosong, atau harus setelah jam mulai.');
  }
  if (!resepsiStart || !resepsiEnd || resepsiEnd <= resepsiStart) {
    problems.push('Jam resepsi harus seperti 11:15 dan 14:30, dengan jam selesai setelah jam mulai.');
  }
  if (!venue || !address) problems.push('Nama venue dan alamat harus diisi.');
  if (!/^https:\/\/(?:(?:www\.)?google\.(?:com|co\.id)\/maps|maps\.google\.(?:com|co\.id)|maps\.app\.goo\.gl)(?:[/?]\S*)?$/.test(mapsUrl)) {
    problems.push('Link Maps harus berupa link Google Maps, misalnya https://maps.app.goo.gl/...');
  }
  if (mapEmbedUrl && !/^https:\/\/www\.google\.com\/maps\/embed\?\S+$/.test(mapEmbedUrl)) {
    problems.push('Embed Maps boleh kosong. Kalau diisi, harus diawali https://www.google.com/maps/embed?');
  }
  return { problems, details: { date, akadStart, akadEnd, resepsiStart, resepsiEnd, venue, address, mapsUrl, mapEmbedUrl } };
}
function eventDetails_() {
  const { problems, details } = checkEvent_();
  if (problems.length) throw new Error('EVENT_NOT_READY');
  return details;
}
function gifts_() {
  return optionalRows_('Undangan_Rekening', true).map(r => r.map(v => v.trim())).filter(r => r.every(Boolean))
    .map(([bank, number, holder]) => ({ bank, number, holder }));
}
function family_() {
  const [r] = optionalRows_('Undangan_Orang_Tua', true).map(row => row.map(v => v.trim()));
  return r ? { bride: r.slice(0, 2), groom: r.slice(2, 4) } : null;
}
function previousRsvp_(id) {
  const r = optionalRows_('RSVP_Secure').find(v => v[0] === id);
  return r ? { attendance: String(r[3]), count: Number(r[4]) || 0, message: plainCell_(r[5]), consent: active_(r[6]) } : null;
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
  return { name: plainCell_(r[1]), checked: r[6] === 'CHECKED', checkedAt: iso_(r[7]), staff: String(r[8] || '') };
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
        result = { name: plainCell_(g[1]), ticket: g[4], event: eventDetails_(), family: family_(), gifts: gifts_(), rsvp: previousRsvp_(g[0]) };
        break;
      }
      case 'rsvp': result = locked_(() => saveRsvp_(p)); break;
      case 'wishes':
        guest_(p.token, 3);
        result = rows_('RSVP_Secure').filter(r => active_(r[6]) && r[7] === 'TAMPIL' && r[5])
          .slice(-30).reverse().map(r => ({ name: plainCell_(r[2]), message: plainCell_(r[5]) }));
        break;
      case 'activate': result = locked_(() => activate_(p)); break;
      case 'session': {
        const s = staff_(p.session).values;
        result = { name: plainCell_(s[1]), expiresAt: iso_(s[7]) }; break;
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
      case 'uncheck': result = locked_(() => {
        staff_(p.session);
        sheet_('Invitations').getRange(guest_(p.ticket, 4).row, 7, 1, 3).clearContent();
        return attendance_(guest_(p.ticket, 4));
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
  // Changing only the attendance keeps a message that was already approved.
  const sameMessage = i >= 0 && plainCell_(list[i][5]) === message && active_(list[i][6]) === p.consent;
  const row = [g[0], new Date(), safeCell_(String(g[1])), p.attendance, p.attendance === 'Hadir' ? p.count : 0, safeCell_(message), p.consent, sameMessage ? list[i][7] : 'MENUNGGU'];
  const s = sheet_('RSVP_Secure');
  s.getRange(i >= 0 ? i + 2 : s.getLastRow() + 1, 1, 1, row.length).setValues([row]);
  return { saved: true };
}

// OWNER OPERATIONS: run from the bound spreadsheet menu/editor only.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Undangan Aman')
    .addItem('1. Siapkan tab', 'setup_').addItem('2. Sinkronkan nama tamu', 'syncGuests_')
    .addItem('3. Periksa kesiapan', 'checkSetup_')
    .addItem('Buat akses petugas', 'createStaff_').addToUi();
}
function setup_() {
  // Validate the secret before creating any data.
  mint_('setup');
  const b = book_();
  Object.keys(HEADERS).forEach(name => {
    let s = b.getSheetByName(name);
    if (!s) {
      s = b.insertSheet(name); s.appendRow(HEADERS[name]); s.setFrozenRows(1);
      if (TEXT_TABS.includes(name)) s.getRange(2, 1, 50, HEADERS[name].length).setNumberFormat('@');
    }
    sheet_(name);
  });
}
// Shows the owner what guests would get, before any link is shared.
function readiness_() {
  const { problems, details } = checkEvent_();
  const guests = rows_('Invitations').filter(r => active_(r[2]));
  const broken = guests.filter(r => !TOKEN.test(r[3]) || !TOKEN.test(r[4])).length;
  const gifts = gifts_().length;
  const family = family_();
  const lines = problems.length ? ['Undangan BELUM bisa dibuka tamu. Perbaiki tab Event:'].concat(problems.map(p => '- ' + p)) : [
    'Undangan siap dibuka tamu.',
    'Tanggal: ' + new Date(details.date + 'T00:00:00Z').toLocaleDateString('id-ID', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    'Akad: ' + details.akadStart + (details.akadEnd ? ' sampai ' + details.akadEnd : ' sampai selesai'),
    'Resepsi: ' + details.resepsiStart + ' sampai ' + details.resepsiEnd,
    'Lokasi: ' + details.venue
  ];
  return lines.concat('', 'Tamu aktif: ' + guests.length + (broken ? ' (' + broken + ' dengan link atau QR rusak, pilih menu 2 untuk membuat yang baru)' : ''),
    'Rekening yang tampil: ' + (gifts || 'belum ada, bagian Tanda Kasih disembunyikan'),
    'Nama orang tua: ' + (family && family.bride.concat(family.groom).every(Boolean) ? 'lengkap' : 'belum lengkap di tab Undangan_Orang_Tua')).join('\n');
}
function checkSetup_() {
  SpreadsheetApp.getUi().alert(readiness_());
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
        if (!row) { row = [id, '', true, '', '', '', '', '', '']; output.push(row); }
        // Also replaces a token that was cleared or damaged in the sheet.
        ['invite', 'ticket'].forEach((purpose, i) => { if (!TOKEN.test(row[3 + i])) row[3 + i] = mint_(purpose); });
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
