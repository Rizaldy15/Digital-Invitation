// Checks every theme in themes.js and the gallery page tema.html. Runs without internet access.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const site = 'https://undangan.test/';
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

let browser, context;
before(async () => {
    browser = await chromium.launch();
    context = await browser.newContext({ viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' });
    await context.route('**/*', route => route.abort());
    await context.route(url => url.href.startsWith(site), route => {
        const filename = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
        const page = filename.endsWith(path.sep) ? path.join(filename, 'index.html') : filename;
        return route.fulfill(fs.existsSync(page) ? { path: page } : { status: 404 });
    });
});
after(() => browser.close());

async function open(address) {
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', error => page.errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) page.errors.push(response.url()); });
    // Only the fonts may come from elsewhere; they are blocked here like everything outside the site.
    page.on('requestfailed', request => { if (!/^https:\/\/(undangan\.test|fonts\.googleapis\.com)\//.test(request.url())) page.errors.push(request.url()); });
    await page.goto(site + address);
    return page;
}
const currentTheme = page => page.evaluate(() => document.documentElement.dataset.tema);
const themeIds = page => page.evaluate(() => Object.keys(DAFTAR_TEMA));
const setTheme = (page, id) => page.evaluate(name => pasangTema(name), id);

test('the list, the styles and the pictures of the themes match', async () => {
    const page = await open('');
    const themes = await page.evaluate(() => DAFTAR_TEMA);
    const css = read('themes.css') + read('bingkai.css') + read('koleksi.css');
    const found = attribute => [...new Set([...css.matchAll(new RegExp(`data-${attribute}="([\\w-]+)"`, 'g'))].map(match => match[1]))].sort();
    const ids = Object.keys(themes);
    assert.deepEqual(found('tema'), [...ids].sort());
    const openings = [...(read('effects.css') + css).matchAll(/data-buka="([\w-]+)"/g)].map(match => match[1]);
    for (const { isi, kategori, nama, buka, mode } of Object.values(themes)) {
        assert.ok(!isi || found('isi').includes(isi), `${nama}: no layout ${isi}`);
        assert.ok(openings.includes(buka), `${nama}: no opening ${buka}`);
        assert.ok(kategori, `${nama}: no category`);
        assert.ok(['light', 'dark'].includes(mode), `${nama}: mode ${mode}`);
    }
    // The two themes the owner wants to keep switching between.
    for (const kept of ['bingkai-bunga', 'ivory-songket']) assert.ok(ids.includes(kept), kept);
    assert.equal(new Set(Object.values(themes).map(theme => theme.nama)).size, ids.length);

    // Pictures are named in the styles, the falling ones in effects.js, the photos of a theme in latar.js.
    const sources = css + read('effects.js') + read('latar.js');
    for (const folder of ['koleksi', 'bingkai']) {
        const used = new Set([...sources.matchAll(new RegExp(`images/${folder}/([\\w-]+\\.\\w+)`, 'g'))].map(match => match[1]));
        assert.deepEqual([...used].sort(), fs.readdirSync(path.join(root, 'images', folder)).sort());
    }
    assert.deepEqual(fs.readdirSync(path.join(root, 'images/sampul')).sort(), ids.map(id => id + '.webp').sort());
    await page.close();
});

test('a link may pick a theme, and a wrong name keeps the main one', async () => {
    for (const [address, expected] of [['', null], ['?tema=danau-kabut', 'danau-kabut'], ['?tema=tidak-ada', null], ['?tema=constructor', null]]) {
        const page = await open(address);
        assert.equal(await currentTheme(page), expected || await page.evaluate(() => TEMA_UTAMA));
        // A theme only changes the look. The invitation still needs a personal link.
        assert.equal(await page.locator('#open-invitation').isDisabled(), true);
        assert.deepEqual(page.errors, []);
        await page.close();
    }
});

test('switching themes leaves nothing of the previous one', async () => {
    const page = await open('?tema=pos-udara');
    await setTheme(page, 'ivory-songket');
    const left = await page.evaluate(() => ({
        layers: document.querySelectorAll('.cover-art i').length,
        fonts: [...document.querySelectorAll('link[href*="fonts.googleapis.com/css2"]')].map(link => link.href.includes(DAFTAR_TEMA['ivory-songket'].font))
    }));
    assert.deepEqual(left, { layers: 0, fonts: [true] });

    // Bingkai Bunga puts photos behind the page. Every theme but Ivory Songket shows its own prints of the photos.
    const photos = () => page.evaluate(() => ({
        behind: document.querySelectorAll('#latar').length,
        prints: document.querySelectorAll('#main-content img[src^="images/bingkai/"]').length,
        opening: document.querySelector('.opening-portrait').getAttribute('src')
    }));
    const plain = { behind: 0, prints: 0, opening: 'images/batamu_spc.jpg' };
    assert.deepEqual(await photos(), plain);
    await setTheme(page, 'bingkai-bunga');
    assert.deepEqual(await photos(), { behind: 1, prints: 7, opening: 'images/bingkai/galeri-kucing.webp' });
    await setTheme(page, 'danau-kabut');
    assert.deepEqual(await photos(), { behind: 0, prints: 7, opening: 'images/bingkai/foto-berdua.webp' });
    await setTheme(page, 'ivory-songket');
    assert.deepEqual(await photos(), plain);
    assert.deepEqual(page.errors, []);
    await page.close();
});

test('text is readable in every theme', async () => {
    const page = await open('');
    const weak = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('i'));
        const luminance = name => {
            probe.style.color = '';
            probe.style.color = `var(--${name})`;
            const [r, g, b] = getComputedStyle(probe).color.match(/[\d.]+/g).map(value => {
                const channel = value / 255;
                return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
            });
            return .2126 * r + .7152 * g + .0722 * b;
        };
        const pairs = [['on-accent', 'accent'], ['on-accent', 'accent-hover'], ['nav-active-text', 'nav-active'], ['muted', 'nav']];
        for (const ground of ['bg', 'tint', 'tint-soft', 'surface', 'surface-alt', 'panel', 'field', 'field-locked']) {
            for (const ink of ['text', 'muted', 'gold', 'accent']) pairs.push([ink, ground]);
        }
        const found = [];
        for (const id of Object.keys(DAFTAR_TEMA)) {
            pasangTema(id);
            for (const [ink, ground] of pairs) {
                const [dark, light] = [luminance(ink), luminance(ground)].sort((a, b) => a - b);
                const ratio = (light + .05) / (dark + .05);
                if (ratio < 4.5) found.push(`${id}: ${ink} on ${ground} ${ratio.toFixed(2)}`);
            }
        }
        return found;
    });
    assert.deepEqual(weak, []);
    await page.close();
});

test('every theme fits a small phone', async () => {
    const page = await open('');
    const ids = await themeIds(page);
    await page.evaluate(() => {
        document.getElementById('open-invitation').disabled = false;
        document.getElementById('access-status').hidden = true;
        document.getElementById('cover-date').textContent = '1 Januari 2030';
        document.getElementById('cover-date').hidden = false;
    });
    const measure = () => page.evaluate(() => ({
        cover: document.getElementById('cover').scrollWidth, page: document.documentElement.scrollWidth,
        button: document.getElementById('open-invitation').getBoundingClientRect().bottom
    }));
    for (const id of ids) {
        await setTheme(page, id);
        const { cover, button } = await measure();
        assert.ok(cover <= 360, `${id}: the cover is ${cover}px wide`);
        assert.ok(button <= 640, `${id}: the open button ends at ${button}px`);
    }
    // Held sideways there is less height than text. The guest can scroll down, never up past the start.
    await page.setViewportSize({ width: 667, height: 375 });
    for (const id of ids) {
        await setTheme(page, id);
        const top = await page.evaluate(() => document.querySelector('#cover h1').getBoundingClientRect().top);
        assert.ok(top >= 0, `${id}: the names start ${-top}px above a sideways screen`);
    }
    await page.setViewportSize({ width: 360, height: 640 });
    await page.evaluate(() => bukaUndangan());
    for (const id of ids) {
        await setTheme(page, id);
        assert.equal((await measure()).page, 360, `${id}: the page scrolls sideways`);
    }
    assert.deepEqual(page.errors, []);
    await page.close();
});

test('the gallery previews a theme with sample data only', async () => {
    const page = await open('tema.html');
    const ids = await themeIds(page);
    assert.equal(await page.locator('.tema').count(), ids.length);
    const shown = () => page.locator('.tema:visible').count();
    const expected = (mode, kategori) => page.evaluate(([mode, kategori]) => Object.values(DAFTAR_TEMA)
        .filter(theme => theme.mode === mode && (!kategori || theme.kategori === kategori)).length, [mode, kategori]);
    await page.getByRole('button', { name: 'Gelap', exact: true }).click();
    assert.equal(await shown(), await expected('dark'));
    await page.getByRole('button', { name: 'Klasik', exact: true }).click();
    assert.equal(await shown(), await expected('dark', 'Klasik'));
    assert.equal(await page.locator('#jumlah').textContent(), `${await shown()} tema`);
    await page.getByRole('searchbox').fill('tidak ada tema begini');
    assert.equal(await shown(), 0);
    await page.getByRole('searchbox').fill('GERBANG biru');
    assert.equal(await shown(), 1);
    await page.getByRole('searchbox').fill('');
    await page.getByRole('button', { name: 'Semua gaya' }).click();

    await page.getByRole('button', { name: /^Gerbang Malam/ }).click();
    const invitation = page.frameLocator('#layar iframe');
    await invitation.getByRole('button', { name: 'Buka Undangan' }).click();
    assert.equal(await invitation.locator('html').getAttribute('data-tema'), 'gerbang-malam');
    assert.equal(await invitation.locator('#venue-name').textContent(), 'Nama Gedung');
    await page.getByRole('button', { name: 'Tema berikutnya' }).click();
    await page.locator('#nama-tema').filter({ hasText: 'Taman Rahasia' }).waitFor();
    assert.match(page.url(), /#taman-rahasia$/);
    await page.getByRole('button', { name: 'Tutup pratinjau' }).click();
    await page.locator('#layar iframe').waitFor({ state: 'detached' });
    assert.deepEqual(page.errors, []);
    await page.close();
});

test('the local preview serves every file of the site and nothing else', async () => {
    const server = spawn(process.execPath, [path.join(root, 'dev-server.cjs')], { env: { ...process.env, PORT: '0' } });
    try {
        const [line] = await once(server.stdout, 'data');
        const [address] = String(line).match(/http:\S+/);
        const files = ['', 'images', 'images/koleksi', 'images/bingkai', 'images/sampul', 'audio', 'vendor'].flatMap(folder =>
            fs.readdirSync(path.join(root, folder)).filter(name => /\.(html|css|js|jpg|png|svg|webp|mp3)$/.test(name)).map(name => path.posix.join(folder, name)));
        const status = async name => (await fetch(address + encodeURI(name), { method: 'HEAD' })).status;
        const missing = [];
        for (const name of files) if (await status(name) !== 200) missing.push(name);
        assert.deepEqual(missing, []);
        for (const name of ['package.json', 'dev-server.cjs', 'apps-script/Code.gs', 'tests/themes.cjs', '..%2fpackage.json']) assert.equal(await status(name), 404, name);
    } finally { server.kill(); }
});
