// Optional UI check: NODE_PATH must resolve Playwright. No Google account needed.
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
    const filename = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!filename.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    const target = filename.endsWith(path.sep) ? filename + 'index.html' : filename;
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png' };
    fs.readFile(target, (err, body) => {
        if (err) res.writeHead(404).end();
        else { res.setHeader('Content-Type', types[path.extname(target)] || 'application/octet-stream'); res.end(body); }
    });
});
(async () => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : {}) });
    try {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
        const errors = []; page.on('pageerror', err => errors.push(err.message));
        await page.route('https://**/*', route => route.abort());
        await page.addInitScript(() => {
            window.calls = [];
            let checked = false;
            const mock = { call: async (action, p) => {
                window.calls.push({ action, p });
                if (action === 'guest') return { name: 'Budi Santoso', ticket: 't'.repeat(43) };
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
        assert.equal(await page.evaluate(() => calls.length), 0);
        await page.goto(base + '/index.html?invite=' + 'a'.repeat(43) + '&to=Forged');
        await page.waitForFunction(() => document.querySelector('#guest-name').textContent === 'Budi Santoso');
        await page.getByRole('button', { name: 'Buka Undangan' }).click();
        await page.waitForFunction(() => !document.body.classList.contains('invitation-opening'));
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
        console.log('PASS mobile guest, legacy link, safe text rendering, RSVP, staff activation, confirmation, repeat scan and logout (mock API).');
    } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; }).finally(() => server.close());
