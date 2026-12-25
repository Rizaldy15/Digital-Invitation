const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');

function environment() {
    const sheets = new Map();
    class Sheet {
        constructor(name, rows = []) { this.name = name; this.rows = rows; }
        getLastRow() { return this.rows.length; }
        setFrozenRows() {}
        appendRow(row) { this.rows.push(row.slice()); }
        getDataRange() { return { getValues: () => this.rows.map(r => r.slice()) }; }
        getRange(row, col, height = 1, width = 1) {
            return {
                getValues: () => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => this.rows[row - 1 + y]?.[col - 1 + x] ?? '')),
                setValues: values => {
                    values.forEach((r, y) => r.forEach((v, x) => {
                        this.rows[row - 1 + y] ||= [];
                        this.rows[row - 1 + y][col - 1 + x] = v;
                    }));
                },
                setValue: value => { this.rows[row - 1] ||= []; this.rows[row - 1][col - 1] = value; },
                clearContent: () => { for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) this.rows[row - 1 + y][col - 1 + x] = ''; }
            };
        }
    }
    let lockHeld = false, busy = false;
    const book = { getSheetByName: n => sheets.get(n), insertSheet: n => { const s = new Sheet(n); sheets.set(n, s); return s; } };
    const context = vm.createContext({
        Date, Set, console,
        SpreadsheetApp: { openById: () => book, flush() {} },
        PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'a'.repeat(64) }) },
        LockService: { getScriptLock: () => ({ tryLock: () => { if (busy || lockHeld) return false; lockHeld = true; return true; }, releaseLock: () => { lockHeld = false; } }) },
        Utilities: {
            DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
            getUuid: () => crypto.randomUUID(),
            computeDigest: (_, s) => Array.from(crypto.createHash('sha256').update(s).digest()),
            computeHmacSha256Signature: (s, secret) => Array.from(crypto.createHmac('sha256', secret).update(s).digest()),
            base64EncodeWebSafe: bytes => Buffer.from(bytes).toString('base64url')
        }
    });
    vm.runInContext(fs.readFileSync('apps-script/Code.gs', 'utf8'), context);
    context.setup_();
    sheets.get('Event').appendRow(['2027-11-06', '09:30', '', '11:15', '14:30', 'Venue Uji', 'Alamat Uji',
        'https://maps.app.goo.gl/Example', '']);
    const source = new Sheet('ISI_NAMA_TAB_TAMU', [['Nama'], ['Budi'], ['Siti']]);
    sheets.set(source.name, source);
    context.syncGuests_();
    const guests = sheets.get('Invitations').rows;
    const staff = sheets.get('Staff').rows;
    function createStaff() {
        const code = context.mint_('activation');
        staff.push([crypto.randomUUID(), 'Petugas 1', true, context.hash_(code), new Date(Date.now() + 86400000), '', '', '']);
        return code;
    }
    return { context, sheets, guests, staff, source, createStaff, busy: v => { busy = v; }, api: (a, p) => context.api(a, p) };
}

test('name comes from sheet; arbitrary/QR token cannot read guest invitation', () => {
    const e = environment();
    assert.equal(e.api('guest', { token: e.guests[1][3], name: 'Fake' }).data.name, 'Budi');
    assert.equal(e.api('guest', { token: 'x'.repeat(43) }).ok, false);
    assert.equal(e.api('guest', { token: e.guests[1][4] }).ok, false);
    assert.notEqual(e.guests[1][3], e.guests[2][3]);
    assert.notEqual(e.guests[1][3], e.guests[1][4]);
});
test('only active invitation tokens receive current event details', () => {
    const e = environment();
    const token = e.guests[1][3];
    assert.equal(e.api('guest', { token }).data.event.venue, 'Venue Uji');
    e.sheets.get('Event').rows[1][4] = '15:45';
    assert.equal(e.api('guest', { token }).data.event.resepsiEnd, '15:45');
    e.guests[1][2] = false;
    const revoked = e.api('guest', { token });
    assert.equal(revoked.error, 'INVALID_INVITATION');
    assert.equal(revoked.data, undefined);
    e.sheets.delete('Event');
    assert.equal(e.api('guest', { token: 'x'.repeat(43) }).error, 'INVALID_INVITATION');
    assert.equal(e.api('guest', { token: e.guests[2][3] }).error, 'SETUP_REQUIRED');
});
test('invalid spreadsheet dates, times and Maps URLs block event delivery', () => {
    const e = environment();
    const token = e.guests[1][3];
    const row = e.sheets.get('Event').rows[1];
    for (const [col, invalid] of [
        [0, '2027-02-31'], [0, new Date()], [1, '25:00'], [2, '08:00'], [4, '11:00'],
        [7, 'javascript:alert(1)'], [8, 'https://example.org/maps/embed?pb=abc']
    ]) {
        const original = row[col];
        row[col] = invalid;
        assert.equal(e.api('guest', { token }).error, 'EVENT_NOT_READY');
        row[col] = original;
    }
    row[8] = 'https://www.google.com/maps/embed?pb=Example';
    assert.equal(e.api('guest', { token }).data.event.mapEmbedUrl, row[8]);
});
test('anonymous and forged sessions cannot inspect or check in', () => {
    const e = environment();
    for (const action of ['inspect', 'checkin']) {
        assert.equal(e.api(action, { ticket: e.guests[1][4] }).ok, false);
        assert.equal(e.api(action, { ticket: e.guests[1][4], session: 'x'.repeat(43) }).ok, false);
    }
    assert.equal(e.guests[1][6], '');
});
test('activation is one-use, stores hashes, rejects invalid and expired codes', () => {
    const e = environment();
    const code = e.createStaff();
    const result = e.api('activate', { code });
    assert.equal(result.ok, true);
    assert.equal(e.api('activate', { code }).error, 'ACTIVATION_INVALID');
    assert.notEqual(e.staff[1][3], code);
    assert.notEqual(e.staff[1][6], result.data.session);
    const expired = e.createStaff(); e.staff[2][4] = new Date(0);
    assert.equal(e.api('activate', { code: expired }).ok, false);
    const malformed = e.createStaff(); e.staff[3][4] = 'bad date';
    assert.equal(e.api('activate', { code: malformed }).ok, false);
});
test('inspection is read-only; two staff confirmations retain first timestamp and staff', () => {
    const e = environment();
    const first = e.api('activate', { code: e.createStaff() }).data.session;
    const second = e.api('activate', { code: e.createStaff() }).data.session;
    const ticket = e.guests[1][4];
    assert.equal(e.api('inspect', { session: first, ticket }).data.checked, false);
    assert.equal(e.guests[1][6], '');
    const checked = e.api('checkin', { session: first, ticket }).data;
    assert.equal(checked.checked, true);
    const again = e.api('checkin', { session: second, ticket }).data;
    assert.equal(again.checkedAt, checked.checkedAt);
    assert.equal(again.staff, checked.staff);
    e.busy(true);
    assert.equal(e.api('checkin', { session: second, ticket }).error, 'BUSY');
});
test('revocation, expiry, malformed expiry and logout block subsequent requests', () => {
    const e = environment();
    const session = e.api('activate', { code: e.createStaff() }).data.session;
    const ticket = e.guests[1][4];
    e.staff[1][2] = false;
    assert.equal(e.api('checkin', { session, ticket }).error, 'STAFF_REQUIRED');
    e.staff[1][2] = true; const expiry = e.staff[1][7]; e.staff[1][7] = new Date(0);
    assert.equal(e.api('session', { session }).ok, false);
    e.staff[1][7] = 'invalid'; assert.equal(e.api('session', { session }).ok, false);
    e.staff[1][7] = expiry;
    e.guests[1][2] = false;
    assert.equal(e.api('checkin', { session, ticket }).error, 'INVALID_INVITATION');
    e.guests[1][2] = true;
    assert.equal(e.api('logout', { session }).ok, true);
    assert.equal(e.api('checkin', { session, ticket }).ok, false);
});
test('RSVP binds identity, validates counts, escapes formulas, moderates and updates one row', () => {
    const e = environment();
    const p = { token: e.guests[1][3], name: 'Forged', attendance: 'Hadir', count: 2, message: '=IMPORTXML("evil")', consent: true };
    assert.equal(e.api('rsvp', { ...p, count: 21 }).ok, false);
    assert.equal(e.api('rsvp', { ...p, count: 1.5 }).ok, false);
    assert.equal(e.api('rsvp', p).ok, true);
    const rows = e.sheets.get('RSVP_Secure').rows;
    assert.equal(rows[1][2], 'Budi');
    assert.ok(rows[1][5].startsWith("'="));
    assert.equal(e.api('wishes', { token: p.token }).data.length, 0);
    rows[1][7] = 'TAMPIL';
    assert.equal(e.api('wishes', { token: p.token }).data.length, 1);
    rows[1][1] = new Date(0);
    assert.equal(e.api('rsvp', { ...p, attendance: 'Tidak Hadir', count: 0, consent: false }).ok, true);
    assert.equal(rows.length, 2); assert.equal(rows[1][4], 0); assert.equal(rows[1][7], 'MENUNGGU');
    rows[1][7] = 'TAMPIL'; assert.equal(e.api('wishes', { token: p.token }).data.length, 0);
});
test('sync preserves IDs/tokens/check-in after sorting and renaming; removal revokes', () => {
    const e = environment(); const original = e.guests[1].slice();
    e.guests[1][6] = 'CHECKED';
    e.source.rows = [e.source.rows[0], e.source.rows[2], e.source.rows[1]];
    e.source.rows[2][0] = 'Budi Santoso';
    e.context.syncGuests_();
    assert.equal(e.guests[1][0], original[0]); assert.equal(e.guests[1][3], original[3]);
    assert.equal(e.guests[1][6], 'CHECKED'); assert.equal(e.guests[1][1], 'Budi Santoso');
    e.source.rows.pop(); e.context.syncGuests_(); assert.equal(e.guests[1][2], false);
});
test('duplicate source ID and unexpected schema stop processing', () => {
    const e = environment();
    e.source.rows[2][1] = e.source.rows[1][1];
    assert.throws(() => e.context.syncGuests_(), /Duplicate/);
    e.guests[0][0] = 'Changed';
    assert.equal(e.api('guest', { token: e.guests[1][3] }).error, 'SCHEMA_MISMATCH');
});
test('QR generated without remote image service; front-end scripts parse', () => {
    for (const file of ['script.js', 'invitation-api.js', 'invitation.js', 'staff.js']) new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file });
    const qr = require('../vendor/qrcode.js')(0, 'M');
    qr.addData('https://rizaldy15.github.io/Digital-Invitation/staff.html#ticket=' + 'a'.repeat(43)); qr.make();
    assert.ok(qr.createDataURL(6, 24).startsWith('data:image/gif;base64,'));
});
