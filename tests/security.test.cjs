const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { Typed, environment } = require('./fake-google.cjs');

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
        [0, '2027-02-31'], [0, '06/11/2027'], [0, new Date(NaN)], [1, '25:00'], [1, 'pagi'], [2, '08:00'], [4, '11:00'],
        [7, 'javascript:alert(1)'], [7, 'https://www.google.com.example.org/maps'], [8, 'https://example.org/maps/embed?pb=abc']
    ]) {
        const original = row[col];
        row[col] = invalid;
        assert.equal(e.api('guest', { token }).error, 'EVENT_NOT_READY');
        row[col] = original;
    }
    row[8] = 'https://www.google.com/maps/embed?pb=Example';
    assert.equal(e.api('guest', { token }).data.event.mapEmbedUrl, row[8]);
});
test('dates and times that Sheets converted still open the invitation', () => {
    const e = environment();
    const token = e.guests[1][3];
    const row = e.sheets.get('Event').rows[1];
    row[0] = new Typed(new Date('2027-11-05T17:00:00Z'), '06/11/2027');
    // The hidden 1899 date of a time cell carries an old, uneven time zone offset.
    const hidden = new Date('1899-12-30T02:52:48Z');
    for (const [shown, expected] of [['09:15', '09:15'], ['09.15', '09:15'], ['9:15', '09:15'], ['09:15:00', '09:15'],
        ['09.15.00', '09:15'], ['9:15 AM', '09:15'], ['09.15 WIB', '09:15']]) {
        row[1] = new Typed(hidden, shown);
        const event = e.api('guest', { token }).data.event;
        assert.equal(event.date, '2027-11-06');
        assert.equal(event.akadStart, expected);
    }
    row[4] = new Typed(hidden, '1:45 PM');
    assert.equal(e.api('guest', { token }).data.event.resepsiEnd, '13:45');
    row[7] = 'https://maps.google.com/?q=Venue';
    assert.equal(e.api('guest', { token }).ok, true);
});
test('accounts and parents reach verified guests only, and never lock the invitation', () => {
    const e = environment();
    const token = e.guests[1][3];
    const plain = value => JSON.parse(JSON.stringify(value));
    assert.deepEqual(plain(e.api('guest', { token }).data.gifts), []);
    assert.equal(e.api('guest', { token }).data.family, null);
    e.sheets.get('Undangan_Rekening').appendRow(['Bank Uji', '0012345678', 'Pemilik Uji']);
    e.sheets.get('Undangan_Rekening').appendRow(['Bank Tanpa Nomor', '', 'Pemilik Uji']);
    e.sheets.get('Undangan_Orang_Tua').appendRow(['Ayah A', 'Ibu A', 'Ayah B', '']);
    const guest = plain(e.api('guest', { token }).data);
    assert.deepEqual(guest.gifts, [{ bank: 'Bank Uji', number: '0012345678', holder: 'Pemilik Uji' }]);
    assert.deepEqual(guest.family, { bride: ['Ayah A', 'Ibu A'], groom: ['Ayah B', ''] });
    assert.equal(e.api('guest', { token: 'x'.repeat(43) }).data, undefined);
    e.sheets.get('Undangan_Rekening').rows[0][0] = 'Diganti';
    e.sheets.delete('Undangan_Orang_Tua');
    e.sheets.delete('RSVP_Secure');
    const reduced = plain(e.api('guest', { token }));
    assert.equal(reduced.ok, true);
    assert.deepEqual([reduced.data.gifts, reduced.data.family, reduced.data.rsvp], [[], null, null]);
});
test('hand-typed tabs keep text as typed, and the owner can check readiness', () => {
    const e = environment();
    for (const name of ['Event', 'Undangan_Rekening', 'Undangan_Orang_Tua']) assert.equal(e.sheets.get(name).format, '@');
    assert.equal(e.sheets.get('Invitations').format, undefined);
    assert.match(e.context.readiness_(), /Sabtu, 6 November 2027[\s\S]*Akad: 09:30 sampai selesai[\s\S]*Tamu aktif: 2/);
    const row = e.sheets.get('Event').rows[1];
    row[1] = 'pagi'; row[7] = '';
    const report = e.context.readiness_();
    assert.match(report, /BELUM/); assert.match(report, /Jam akad/); assert.match(report, /Link Maps/);
    assert.doesNotMatch(report, /Tanggal harus/);
    e.sheets.get('Event').rows.length = 1;
    assert.match(e.context.readiness_(), /BELUM/);
});
test('anonymous and forged sessions cannot inspect or check in', () => {
    const e = environment();
    for (const action of ['inspect', 'checkin', 'uncheck']) {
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
test('staff can undo a mistaken check-in and record the guest again', () => {
    const e = environment();
    const session = e.api('activate', { code: e.createStaff() }).data.session;
    const ticket = e.guests[1][4];
    e.api('checkin', { session, ticket });
    const undone = e.api('uncheck', { session, ticket }).data;
    assert.equal(undone.checked, false); assert.equal(undone.checkedAt, '');
    assert.deepEqual(e.guests[1].slice(6, 9), ['', '', '']);
    assert.equal(e.guests[2][6], '');
    assert.equal(e.api('checkin', { session, ticket }).data.checked, true);
});
test('a session activated the evening before still works at the reception', () => {
    const e = environment();
    const { expiresAt } = e.api('activate', { code: e.createStaff() }).data;
    assert.ok(new Date(expiresAt) - Date.now() > 24 * 3600000);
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
    assert.deepEqual({ ...e.api('wishes', { token: p.token }).data[0] }, { name: 'Budi', message: p.message });
    rows[1][1] = new Date(0);
    assert.equal(e.api('rsvp', { ...p, attendance: 'Tidak Hadir', count: 0, consent: false }).ok, true);
    assert.equal(rows.length, 2); assert.equal(rows[1][4], 0); assert.equal(rows[1][7], 'MENUNGGU');
    rows[1][7] = 'TAMPIL'; assert.equal(e.api('wishes', { token: p.token }).data.length, 0);
});
test('returning guests see their answers, and an approved message survives a new head count', () => {
    const e = environment();
    const token = e.guests[1][3];
    const p = { token, attendance: 'Hadir', count: 2, message: '=Selamat', consent: true };
    assert.equal(e.api('guest', { token }).data.rsvp, null);
    e.api('rsvp', p);
    const rows = e.sheets.get('RSVP_Secure').rows;
    rows[1][7] = 'TAMPIL';
    const saved = e.api('guest', { token }).data.rsvp;
    assert.deepEqual({ ...saved }, { attendance: 'Hadir', count: 2, message: '=Selamat', consent: true });
    assert.equal(e.api('guest', { token: e.guests[2][3] }).data.rsvp, null);
    rows[1][1] = new Date(0);
    e.api('rsvp', { ...p, ...saved, count: 4 });
    assert.equal(rows[1][4], 4); assert.equal(rows[1][7], 'TAMPIL');
    rows[1][1] = new Date(0);
    e.api('rsvp', { ...p, message: 'Diganti' });
    assert.equal(rows[1][7], 'MENUNGGU');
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
test('links that Sheets damaged or the owner cleared are reported and replaced', () => {
    const e = environment();
    const [, budi, siti] = e.guests;
    const [oldLink, ticket, invite] = [budi[5], budi[4], siti[3]];
    assert.match(e.context.readiness_(), /Tamu aktif: 2$/m);
    budi[3] = '#ERROR!'; siti[4] = '';
    assert.match(e.context.readiness_(), /Tamu aktif: 2 \(2 dengan link atau QR rusak/);
    e.context.syncGuests_();
    assert.match(e.context.readiness_(), /Tamu aktif: 2$/m);
    assert.notEqual(e.guests[1][5], oldLink);
    assert.equal(e.api('guest', { token: new URL(e.guests[1][5]).searchParams.get('invite') }).data.name, 'Budi');
    assert.equal(e.guests[1][4], ticket); assert.equal(e.guests[2][3], invite);
    for (let i = 0; i < 1000; i++) assert.notEqual(e.context.mint_('invite')[0], '-');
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
test('published files hold no private details and stay light on mobile data', () => {
    const html = fs.readFileSync('index.html', 'utf8');
    assert.match(html, /<meta name="robots" content="noindex/);
    // Everything but the tags: visible text and comments.
    const text = html.replace(/<\w[^>]*>/g, ' ');
    assert.doesNotMatch(text, /(\d[ .-]?){8}/, 'Nomor rekening hanya boleh ada di tab Undangan_Rekening.');
    assert.doesNotMatch(text, /(Bapak|Ibu) [A-Z]/, 'Nama orang tua hanya boleh ada di tab Undangan_Orang_Tua.');
    assert.doesNotMatch(text, /20\d\d/, 'Tanggal acara hanya boleh ada di tab Event.');
    for (const name of fs.readdirSync('images')) {
        const kilobytes = Math.round(fs.statSync('images/' + name).size / 1024);
        assert.ok(kilobytes <= 500, `images/${name} berukuran ${kilobytes} KB. Perkecil dulu, lihat docs/README.md.`);
    }
});
