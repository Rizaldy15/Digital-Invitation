// Drives the real pages in Chromium against the real Code.gs and Bridge.html. Only Google
// itself is replaced, so no Google account is needed. See docs/README.md for how to run it.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { environment } = require('./fake-google.cjs');

const root = path.resolve(__dirname, '..');
const scriptRunner = `<script>window.google = { script: { run: { withSuccessHandler: done => ({ withFailureHandler: fail => ({
    api: (action, payload) => document.cookie.includes('several-accounts') ? fail() : appsScript(action, payload).then(done, fail) }) }) } } };</script>`;

let browser;
before(async () => { browser = await chromium.launch(); });
after(() => browser.close());

// Each visit gets its own spreadsheet and phone, and sees this folder at the site's real address.
function visit(name, run) {
    test(name, async () => {
        const google = environment();
        const visitor = { google, site: google.siteUrl, calls: [], delays: {}, brokenPages: 0 };
        const context = await browser.newContext({
            viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write']
        });
        try {
            await context.route('**/*', route => route.abort());
            await context.route(url => url.href.startsWith(google.siteUrl), route => {
                const file = decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(google.siteUrl).pathname.length));
                const filename = path.join(root, file || 'index.html');
                return route.fulfill(fs.existsSync(filename) ? { path: filename } : { status: 404 });
            });
            await context.route('https://script.google.com/macros/s/**', route => {
                const { search } = new URL(route.request().url());
                const broken = visitor.brokenPages > 0;
                if (broken) visitor.brokenPages--;
                return route.fulfill({ contentType: 'text/html', body: broken ? 'Sorry, unable to open the file at this time.'
                    : `<script>if (!document.cookie.includes('several-accounts')) document.write(
                        '<iframe src="https://n-test-0lu-script.googleusercontent.com/${search}"></iframe>');</script>` });
            });
            await context.route('https://n-test-0lu-script.googleusercontent.com/**', route => {
                const channel = new URL(route.request().url()).searchParams.get('channel');
                const { html } = google.context.doGet({ parameter: { channel } });
                return route.fulfill({ contentType: 'text/html', body: html.replace('<head>', '<head>' + scriptRunner) });
            });
            await context.exposeFunction('appsScript', async (action, payload) => {
                visitor.calls.push(action);
                const reply = JSON.parse(JSON.stringify(google.api(action, payload)));
                await visitor.delays[action];
                return reply;
            });
            const page = visitor.page = await context.newPage();
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await run(visitor);
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
    });
}
const text = (page, selector) => page.locator(selector).textContent();
const visible = (page, selector) => page.locator(selector).isVisible();
const waitForText = (page, selector, expected) => page.locator(selector).filter({ hasText: expected }).waitFor();
const never = new Promise(() => {});
async function openInvitation(page) {
    await page.getByRole('button', { name: 'Buka Undangan' }).click();
    await page.waitForFunction(() => !document.body.classList.contains('invitation-opening'));
}

visit('without a valid personal link nothing about the event is shown', async ({ page, site, calls }) => {
    await page.goto(site + '?to=Forged');
    assert.equal(await text(page, '#guest-name'), 'Tamu Undangan');
    assert.equal(await page.locator('#open-invitation').isDisabled(), true);
    await page.evaluate(() => bukaUndangan());
    assert.equal(await visible(page, '#main-content'), false);
    assert.equal(await page.evaluate(async () => (await fetch('calendar/akad-maysa-aldo.ics')).status), 404);
    assert.deepEqual(calls, []);
    await page.goto(site + '?invite=' + 'x'.repeat(43) + '&to=Forged');
    await waitForText(page, '#access-status', 'Link atau QR tidak valid');
    assert.equal(await page.locator('#open-invitation').isDisabled(), true);
    // Asking again cannot make a wrong link right.
    assert.equal(await visible(page, '#retry-invitation'), false);
    for (const id of ['#cover-date', '#venue-name', '#venue-address', '#bride-parents', '#groom-parents', '#gift-list']) {
        assert.equal((await text(page, id)).trim(), '');
    }
    assert.equal(await page.locator('#venue-link').getAttribute('href'), null);
    assert.equal(await page.locator('#venue-map').getAttribute('src'), null);
});

visit('a guest sees the event, answers, and finds the answer again later', async ({ page, google }) => {
    const answers = google.sheets.get('RSVP_Secure').rows;
    answers.push(['other', new Date(0), '<img src=x>', 'Hadir', 1, '<script>alert(1)</script>', true, 'TAMPIL']);
    google.sheets.get('Event').rows[1][6] = 'Jl. A, Jakarta';
    const [, , , , , link] = google.guests[1];
    await page.goto(link + '&to=Forged');
    await waitForText(page, '#guest-name', 'Budi');
    await openInvitation(page);
    assert.equal(await text(page, '#venue-name'), 'Venue Uji');
    assert.equal(await page.locator('.event-akad time').getAttribute('datetime'), '2027-11-06');
    assert.match(await text(page, '.event-akad .event-time'), /09\.30 WIB - selesai/);
    assert.equal(await visible(page, '#venue-map-container'), false);
    const calendars = await page.locator('a[download$=".ics"]').evaluateAll(links =>
        Promise.all(links.map(async link => (await fetch(link.href)).text())));
    assert.match(calendars[0], /DTSTART:20271106T023000Z/);
    assert.doesNotMatch(calendars[0], /DTEND:/);
    assert.match(calendars[1], /DTEND:20271106T073000Z/);
    assert.match(calendars[1], /LOCATION:Venue Uji\\, Jl\. A\\, Jakarta/);
    await page.locator('#ticket-card').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.getElementById('tiket').classList.contains('active'));
    await page.screenshot({ path: path.join(__dirname, 'guest-mobile.png') });
    assert.equal(await page.locator('#ticket-qr img').count(), 1);
    await waitForText(page, '#wishes', '<script>alert(1)</script>');
    assert.equal(await page.locator('#wishes script, #wishes img').count(), 0);

    // The tabs for gift accounts and parents are still empty.
    assert.equal(await visible(page, '#tanda-kasih'), false);
    assert.equal(await visible(page, '#bride-parents'), false);

    assert.equal(await page.locator('#nama').inputValue(), 'Budi');
    await page.locator('#kehadiran').selectOption('Hadir');
    await page.locator('#jumlah-tamu').fill('2');
    await page.locator('#ucapan').fill('Selamat!');
    await page.locator('#publish-consent').check();
    await page.getByRole('button', { name: 'Kirim RSVP' }).click();
    await waitForText(page, '#rsvp-status', 'RSVP tersimpan');
    assert.deepEqual(answers[2].slice(2), ['Budi', 'Hadir', 2, 'Selamat!', true, 'MENUNGGU']);

    answers[2][1] = new Date(0);
    await page.goto(link);
    await waitForText(page, '#guest-name', 'Budi');
    await openInvitation(page);
    assert.equal(await page.locator('#kehadiran').inputValue(), 'Hadir');
    assert.equal(await page.locator('#jumlah-tamu').inputValue(), '2');
    assert.equal(await page.locator('#ucapan').inputValue(), 'Selamat!');
    await page.locator('#jumlah-tamu').fill('3');
    await page.getByRole('button', { name: 'Perbarui RSVP' }).click();
    await waitForText(page, '#rsvp-status', 'RSVP tersimpan');
    assert.deepEqual(answers[2].slice(3, 7), ['Hadir', 3, 'Selamat!', true]);
    assert.equal(answers.length, 3);
});

visit('parents and gift accounts come from the spreadsheet, and each button copies its own number', async ({ page, google }) => {
    google.sheets.get('Undangan_Orang_Tua').appendRow(['Ayah A', 'Ibu A', 'Ayah B', '']);
    google.sheets.get('Undangan_Rekening').appendRow(['Bank Satu', '0011-2233-44', 'Pemilik Satu']);
    google.sheets.get('Undangan_Rekening').appendRow(['Bank Dua', '9988776655', 'Pemilik Dua']);
    await page.goto(google.guests[1][5]);
    await waitForText(page, '#guest-name', 'Budi');
    await openInvitation(page);
    assert.equal(await page.locator('#bride-parents').innerText(), 'Putri dari Bapak Ayah A\n& Ibu Ibu A');
    assert.equal(await text(page, '#groom-parents'), 'Putra dari Bapak Ayah B');
    await page.locator('#tanda-kasih summary').click();
    for (const [bank, shown, copied] of [['Bank Satu', '0011-2233-44', '0011223344'], ['Bank Dua', '9988776655', '9988776655']]) {
        const box = page.locator('.bank-box').filter({ hasText: bank });
        assert.equal(await box.locator('.account-number').textContent(), shown);
        await box.getByRole('button').click();
        await waitForText(page, '#toast', copied);
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), copied);
    }
});

visit('a failed connection recovers by itself, or with one tap', async visitor => {
    const { page, google } = visitor;
    const link = google.guests[1][5];
    await page.clock.install();
    visitor.brokenPages = 1;
    await page.goto(link);
    await page.clock.fastForward(8000);
    assert.match(await text(page, '#access-status'), /Masih menghubungkan/);
    await page.clock.fastForward(2000);
    await waitForText(page, '#guest-name', 'Budi');

    visitor.brokenPages = 2;
    await page.goto(link);
    await page.clock.fastForward(10000);
    await page.clock.fastForward(20000);
    await waitForText(page, '#access-status', 'Koneksi belum tersedia');
    assert.equal(await visible(page, '#open-invitation'), false);
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await waitForText(page, '#guest-name', 'Budi');
    await openInvitation(page);
    // Only the frame that answered stays.
    assert.equal(await page.locator('iframe[title="Koneksi aman undangan"]').count(), 1);
});

visit('a guest signed in to several Google accounts gets in at once', async ({ page, google }) => {
    // Google would show these visitors an error page, or refuse the requests of the script.
    await page.context().addCookies(['script.google.com', 'n-test-0lu-script.googleusercontent.com'].map(domain =>
        ({ name: 'several-accounts', value: '1', domain, path: '/', secure: true, sameSite: 'None' })));
    await page.clock.install();
    await page.goto(google.guests[1][5]);
    await waitForText(page, '#guest-name', 'Budi');
});

visit('a connection that Google refuses is replaced by the other kind', async ({ page, google, delays }) => {
    await page.addInitScript(() => { if (window.credentialless) window.appsScript = () => Promise.reject(); });
    await page.clock.install();
    await page.goto(google.guests[1][5]);
    await waitForText(page, '#access-status', 'belum dapat memproses');
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await waitForText(page, '#guest-name', 'Budi');
    // A lost reply later on does not bring back the kind that Google refuses.
    await openInvitation(page);
    await waitForText(page, '#wishes', 'Belum ada ucapan');
    delays.wishes = never;
    await page.locator('#refresh-wishes').click();
    await page.clock.fastForward(30000);
    await waitForText(page, '#wishes', 'Respons belum diterima');
    delete delays.wishes;
    await page.locator('#refresh-wishes').click();
    await waitForText(page, '#wishes', 'Belum ada ucapan');
});

visit('a request without a reply does not hold up the next one', async ({ page, google, delays }) => {
    let replyToRsvp;
    delays.rsvp = new Promise(done => { replyToRsvp = done; });
    await page.clock.install();
    await page.goto(google.guests[1][5]);
    await waitForText(page, '#guest-name', 'Budi');
    await openInvitation(page);
    await waitForText(page, '#wishes', 'Belum ada ucapan');
    await page.frames().find(frame => frame.url().includes('googleusercontent')).evaluate(() => {
        const { appsScript } = window;
        window.appsScript = (action, payload) => action === 'wishes' ? new Promise(() => {}) : appsScript(action, payload);
    });
    await page.locator('#refresh-wishes').click();
    await page.clock.fastForward(20000);
    await page.locator('#kehadiran').selectOption('Tidak Hadir');
    await page.getByRole('button', { name: 'Kirim RSVP' }).click();
    await page.clock.fastForward(10000);
    await waitForText(page, '#wishes', 'Respons belum diterima');
    await page.locator('#refresh-wishes').click();
    await waitForText(page, '#wishes', 'Belum ada ucapan');
    // The new connection goes without cookies too, because that worked before.
    const connections = page.locator('iframe[title="Koneksi aman undangan"]');
    assert.deepEqual(await connections.evaluateAll(frames => frames.map(frame => frame.credentialless)), [true, true]);
    // The old connection still delivers the reply it owed, and only then closes.
    replyToRsvp();
    await waitForText(page, '#rsvp-status', 'RSVP tersimpan');
    assert.equal(await connections.count(), 1);
});

visit('staff activate a phone, record an arrival, and can take it back', async visitor => {
    const { page, google, site, calls } = visitor;
    const [, budi, siti] = google.guests;
    const url = guest => site + 'staff.html#ticket=' + guest[4];
    await page.clock.install();
    await page.goto(url(budi));
    await page.locator('#activate').waitFor();
    assert.equal(await visible(page, '#guest'), false);
    assert.deepEqual(calls, []);
    await page.locator('#code').fill(google.createStaff());
    await page.getByRole('button', { name: 'Aktifkan browser ini' }).click();
    await page.locator('#checkin').waitFor();
    assert.equal(await text(page, '#guest-name'), 'Budi');
    assert.equal(budi[6], '');
    assert.equal(await visible(page, '#uncheck'), false);
    await page.locator('#checkin').click();
    await waitForText(page, '#status', 'Kehadiran tercatat');
    await page.screenshot({ path: path.join(__dirname, 'staff-mobile.png'), fullPage: true });
    assert.equal(budi[6], 'CHECKED');
    assert.equal(await visible(page, '#checkin'), false);
    await page.locator('#refresh').click();
    await waitForText(page, '#status', 'sudah pernah');

    // One tap only asks; the question goes away by itself.
    await page.locator('#uncheck').click();
    assert.match(await text(page, '#uncheck'), /sekali lagi/);
    await page.clock.fastForward(5000);
    assert.equal(await text(page, '#uncheck'), 'Batalkan check-in ini');
    assert.equal(budi[6], 'CHECKED');
    await page.locator('#uncheck').click();
    await page.locator('#uncheck').click();
    await waitForText(page, '#status', 'Check-in dibatalkan');
    assert.equal(budi[6], '');
    assert.equal(await visible(page, '#checkin'), true);

    // The next scan may reuse this tab, and the phone may be offline for a moment.
    visitor.brokenPages = 2;
    await page.evaluate(hash => { location.hash = hash; }, 'ticket=' + siti[4]);
    await waitForText(page, '#status', 'Memeriksa akses petugas');
    await page.clock.fastForward(10000);
    await page.clock.fastForward(20000);
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await waitForText(page, '#guest-name', 'Siti');
    assert.equal(siti[6], '');

    await page.locator('#logout').click();
    await page.locator('#activate').waitFor();
    assert.equal(await page.evaluate(() => localStorage.length), 0);
});

visit('a wrong activation code keeps the session another tab saved', async ({ page, google, site }) => {
    await page.goto(site + 'staff.html');
    await page.locator('#activate').waitFor();
    const key = 'maysa-aldo-staff-session-v1';
    const saved = 's'.repeat(43);
    await page.evaluate(entry => localStorage.setItem(...entry), [key, saved]);
    google.createStaff();
    await page.locator('#code').fill('x'.repeat(43));
    await page.getByRole('button', { name: 'Aktifkan browser ini' }).click();
    await waitForText(page, '#status', 'Kode aktivasi tidak valid');
    assert.deepEqual(await page.evaluate(() => Object.entries(localStorage)), [[key, saved]]);
});

visit('a phone with full storage does not waste the activation code', async ({ page, google, site, calls }) => {
    await page.addInitScript(() => {
        const { setItem } = Storage.prototype;
        window.writesLeft = 0;
        Storage.prototype.setItem = function (...entry) {
            if (!window.writesLeft--) throw new DOMException('Penyimpanan penuh', 'QuotaExceededError');
            setItem.apply(this, entry);
        };
    });
    await page.goto(site + 'staff.html#ticket=' + google.guests[1][4]);
    await page.locator('#code').fill(google.createStaff());
    await page.getByRole('button', { name: 'Aktifkan browser ini' }).click();
    await waitForText(page, '#status', 'Penyimpanan penuh');
    assert.deepEqual(calls, []);
    // If it fills up between the check and the save, this tab still works.
    await page.evaluate(() => { window.writesLeft = 1; });
    await page.getByRole('button', { name: 'Aktifkan browser ini' }).click();
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await waitForText(page, '#guest-name', 'Budi');
    assert.equal(await visible(page, '#activate'), false);
});

visit('staff can go on when a reply is late or lost', async ({ page, google, site, calls, delays }) => {
    const [, budi] = google.guests;
    await page.clock.install();
    await page.goto(site + 'staff.html#ticket=' + budi[4]);
    await page.locator('#code').fill(google.createStaff());
    // The code is used up, but the phone loses its connection before the guest appears.
    delays.session = never;
    await page.getByRole('button', { name: 'Aktifkan browser ini' }).click();
    for (let i = 0; i < 500 && !calls.includes('session'); i++) await page.waitForTimeout(10);
    await page.clock.fastForward(30000);
    delete delays.session;
    await page.getByRole('button', { name: 'Coba lagi' }).click();
    await waitForText(page, '#guest-name', 'Budi');

    // Nothing else can be tapped until the arrival is saved, so no older reply can arrive after it.
    let reply;
    delays.checkin = new Promise(done => { reply = done; });
    await page.locator('#checkin').click();
    assert.equal(await page.locator('button:enabled').count(), 0);
    reply();
    await waitForText(page, '#status', 'Kehadiran tercatat');

    delays.inspect = never;
    await page.locator('#refresh').click();
    await page.clock.fastForward(30000);
    await waitForText(page, '#status', 'Respons belum diterima');
    delete delays.inspect;
    await page.locator('#refresh').click();
    await waitForText(page, '#status', 'sudah pernah');

    budi[2] = false;
    await page.locator('#refresh').click();
    await waitForText(page, '#status', 'tidak valid');
    assert.equal(await visible(page, '#guest'), false);
});
