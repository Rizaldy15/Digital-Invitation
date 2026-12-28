// Checks every theme in themes.js and the gallery page tema.html. Runs without internet access.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
        const filename = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname) || 'index.html');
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
    await page.goto(site + address);
    return page;
}
const currentTheme = page => page.evaluate(() => document.documentElement.dataset.tema);
const themeIds = page => page.evaluate(() => Object.keys(DAFTAR_TEMA));

test('the list, the styles and the pictures of the themes match', async () => {
    const page = await open('');
    const themes = await page.evaluate(() => DAFTAR_TEMA);
    const css = read('themes.css');
    const styled = new Set([...css.matchAll(/data-tema="([\w-]+)"/g)].map(match => match[1]));
    assert.deepEqual([...styled].sort(), Object.keys(themes).filter(id => id !== 'ivory-songket').sort());
    const modes = Object.values(themes).map(theme => theme.mode);
    assert.ok(modes.filter(mode => mode === 'light').length >= 10);
    assert.ok(modes.filter(mode => mode === 'dark').length >= 10);

    const used = new Set([...css.matchAll(/url\((images\/tema\/[^)]+)\)/g)].map(match => path.basename(match[1])));
    assert.deepEqual([...used].sort(), fs.readdirSync(path.join(root, 'images/tema')).sort());
    await page.close();
});

test('a link may pick a theme, and a wrong name keeps the main one', async () => {
    for (const [address, expected] of [['', null], ['?tema=zamrud', 'zamrud'], ['?tema=tidak-ada', null], ['?tema=constructor', null]]) {
        const page = await open(address);
        assert.equal(await currentTheme(page), expected || await page.evaluate(() => TEMA_UTAMA));
        // A theme only changes the look. The invitation still needs a personal link.
        assert.equal(await page.locator('#open-invitation').isDisabled(), true);
        assert.deepEqual(page.errors, []);
        await page.close();
    }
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
            document.documentElement.dataset.tema = id;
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
        document.getElementById('cover-date').textContent = '01 JANUARI 2030';
        document.getElementById('cover-date').hidden = false;
    });
    const measure = () => page.evaluate(() => ({
        cover: document.getElementById('cover').scrollWidth, page: document.documentElement.scrollWidth,
        button: document.getElementById('open-invitation').getBoundingClientRect().bottom
    }));
    const setTheme = id => page.evaluate(name => { document.documentElement.dataset.tema = name; }, id);
    for (const id of ids) {
        await setTheme(id);
        const { cover, button } = await measure();
        assert.ok(cover <= 360, `${id}: the cover is ${cover}px wide`);
        assert.ok(button <= 640, `${id}: the open button ends at ${button}px`);
    }
    await page.evaluate(() => bukaUndangan());
    for (const id of ids) {
        await setTheme(id);
        assert.equal((await measure()).page, 360, `${id}: the page scrolls sideways`);
    }
    assert.deepEqual(page.errors, []);
    await page.close();
});

test('the gallery previews a theme with sample data only', async () => {
    const page = await open('tema.html');
    const ids = await themeIds(page);
    assert.equal(await page.locator('.tema').count(), ids.length);
    await page.getByRole('button', { name: 'Gelap', exact: true }).click();
    assert.equal(await page.locator('.tema:visible').count(), await page.evaluate(() => Object.values(DAFTAR_TEMA).filter(theme => theme.mode === 'dark').length));

    await page.getByRole('button', { name: /^Zamrud/ }).click();
    const invitation = page.frameLocator('#layar iframe');
    await invitation.getByRole('button', { name: 'Buka Undangan' }).click();
    assert.equal(await invitation.locator('html').getAttribute('data-tema'), 'zamrud');
    assert.equal(await invitation.locator('#venue-name').textContent(), 'Nama Gedung');
    await page.getByRole('button', { name: 'Tema berikutnya' }).click();
    await page.locator('#nama-tema').filter({ hasText: 'Malam Berbintang' }).waitFor();
    assert.match(page.url(), /#malam-berbintang$/);
    await page.getByRole('button', { name: 'Tutup pratinjau' }).click();
    await page.locator('#layar iframe').waitFor({ state: 'detached' });
    assert.deepEqual(page.errors, []);
    await page.close();
});
