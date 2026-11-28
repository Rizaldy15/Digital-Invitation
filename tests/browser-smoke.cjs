// Optional UI check: NODE_PATH must resolve Playwright. No Google account needed.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const base = 'http://localhost';
(async () => {
    const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
    try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
        const errors = []; page.on('pageerror', err => errors.push(err.message));
        await page.route(base + '/**', async route => {
            const pathname = decodeURIComponent(new URL(route.request().url()).pathname);
            const filename = path.resolve(root, '.' + pathname);
            if (!filename.startsWith(root + path.sep)) return route.fulfill({ status: 403 });
            try {
                await route.fulfill({ path: filename });
            } catch (error) {
                if (error.code !== 'ENOENT') throw error;
                await route.fulfill({ status: 404 });
            }
        });
        await page.route('https://**/*', route => route.abort());
        await page.addInitScript(() => {
            window.calls = [];
            let checked = false;
            const mock = { call: async (action, p) => {
                window.calls.push({ action, p });
                if (action === 'guest') {
                    if (p.token === 'x'.repeat(43)) throw new Error('Link tidak valid');
                    return { name: 'Budi Santoso', ticket: 't'.repeat(43), event: {
                        date: '2027-11-06', akadStart: '09:30', akadEnd: '', resepsiStart: '11:15', resepsiEnd: '14:30',
                        venue: 'Venue Uji', address: 'Jl. A, Jakarta', mapsUrl: 'https://maps.app.goo.gl/Example', mapEmbedUrl: ''
                    } };
                }
                if (action === 'wishes') return [{ name: '<img src=x>', message: '<script>alert(1)</script>' }];
                if (action === 'rsvp') return { saved: true };
                if (action === 'activate') return { session: 's'.repeat(43) };
                if (action === 'session') return { name: 'Penerima Tamu 1', expiresAt: '2027-10-02T10:00:00Z' };
                if (action === 'checkin') checked = true;
                if (action === 'inspect' || action === 'checkin') return { name: 'Budi Santoso', checked, checkedAt: checked ? '2027-10-02T03:15:00Z' : '' };
                if (action === 'logout') return { loggedOut: true };
                throw new Error('Unexpected action');
            } };
            Object.defineProperty(window, 'InvitationAPI', { get: () => mock, set() {} });
        });
        await page.goto(base + '/index.html?to=Forged');
        assert.equal(await page.locator('#guest-name').textContent(), 'Tamu Undangan');
        assert.equal(await page.locator('#ticket-card').isVisible(), false);
        assert.equal(await page.locator('#open-invitation').isDisabled(), true);
        await page.evaluate(() => bukaUndangan());
        assert.equal(await page.locator('#main-content').isVisible(), false);
        assert.equal(await page.locator('#cover-date').textContent(), '');
        assert.equal(await page.locator('#venue-link').getAttribute('href'), null);
        assert.equal(await page.locator('#venue-map').getAttribute('src'), null);
        assert.equal(await page.evaluate(async () => (await fetch('/calendar/akad-nadia-aldy.ics')).status), 404);
        assert.equal(await page.evaluate(() => calls.length), 0);
        await page.goto(base + '/index.html?invite=' + 'x'.repeat(43));
        await page.getByText('Link tidak valid', { exact: true }).waitFor();
        assert.equal(await page.locator('#open-invitation').isDisabled(), true);
        assert.equal(await page.locator('#venue-name').textContent(), '');
        await page.goto(base + '/index.html?invite=' + 'a'.repeat(43) + '&to=Forged');
        await page.waitForFunction(() => document.querySelector('#guest-name').textContent === 'Budi Santoso');
        await page.getByRole('button', { name: 'Buka Undangan' }).click();
        await page.waitForFunction(() => !document.body.classList.contains('invitation-opening'));
        assert.equal(await page.locator('#venue-name').textContent(), 'Venue Uji');
        assert.equal(await page.locator('.event-akad time').getAttribute('datetime'), '2027-11-06');
        assert.match(await page.locator('.event-akad .event-time').textContent(), /09\.30 WIB - selesai/);
        assert.equal(await page.locator('#venue-map-container').isVisible(), false);
        const calendars = await page.locator('a[download$=".ics"]').evaluateAll(links =>
            Promise.all(links.map(async link => (await fetch(link.href)).text())));
        assert.match(calendars[0], /DTSTART:20271106T023000Z/);
        assert.doesNotMatch(calendars[0], /DTEND:/);
        assert.match(calendars[1], /DTEND:20271106T073000Z/);
        assert.match(calendars[1], /LOCATION:Venue Uji\\, Jl\. A\\, Jakarta/);
        await page.locator('#ticket-card').scrollIntoViewIfNeeded();
        await page.waitForFunction(() => document.getElementById('tiket').classList.contains('active'));
        await page.screenshot({ path: 'tests/guest-mobile.png', fullPage: false });
        assert.equal(await page.locator('#ticket-qr img').count(), 1);
        assert.equal(await page.locator('#nama').inputValue(), 'Budi Santoso');
        assert.equal(await page.locator('#wishes script').count(), 0);
        await page.locator('#kehadiran').selectOption('Hadir');
        await page.locator('#jumlah-tamu').fill('2');
        await page.locator('#ucapan').fill('Selamat!');
        await page.locator('#rsvp-form button').click();
        await page.waitForFunction(() => document.querySelector('#rsvp-status').textContent.includes('RSVP tersimpan'));
        await page.goto(base + '/staff.html#ticket=' + 't'.repeat(43));
        assert.equal(await page.locator('#activate').isVisible(), true);
        assert.equal(await page.locator('#guest').isVisible(), false);
        assert.equal(await page.evaluate(() => calls.length), 0);
        await page.locator('#code').fill('c'.repeat(43));
        await page.locator('#activate button').click();
        await page.locator('#checkin').waitFor({ state: 'visible' });
        assert.equal(await page.evaluate(() => calls.some(c => c.action === 'checkin')), false);
        await page.locator('#checkin').click();
        await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Kehadiran tercatat'));
        await page.screenshot({ path: 'tests/staff-mobile.png', fullPage: true });
        assert.equal(await page.locator('#checkin').isVisible(), false);
        await page.locator('#refresh').click();
        await page.waitForFunction(() => document.querySelector('#status').textContent.includes('sudah pernah'));
        await page.evaluate(() => { location.hash = 'ticket=' + 'u'.repeat(43); });
        await page.waitForFunction(() => window.calls && calls.some(c => c.action === 'inspect' && c.p.ticket === 'u'.repeat(43)));
        await page.locator('#logout').click();
        await page.locator('#activate').waitFor({ state: 'visible' });
        assert.equal(await page.evaluate(() => localStorage.getItem('nadia-aldy-staff-session-v1')), null);
        assert.deepEqual(errors, []);
        console.log('PASS blocked links, verified event details, calendar downloads, RSVP and staff check-in (mock API).');
    } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
