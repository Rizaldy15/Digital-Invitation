// Makes the cover pictures of tema.html in images/sampul/. Needs internet for the fonts.
// All themes: npm run sampul. Only some: npm run sampul -- pos-udara danau-kabut
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const site = 'https://undangan.test/';
const folder = path.join(__dirname, 'images/sampul');

(async () => {
    const browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: .9, reducedMotion: 'reduce' });
    await context.route(url => url.href.startsWith(site), route =>
        route.fulfill({ path: path.join(__dirname, decodeURIComponent(new URL(route.request().url()).pathname)) }));
    const encoder = await context.newPage();
    await encoder.goto(site + 'index.html');
    const all = await encoder.evaluate(() => Object.keys(DAFTAR_TEMA));
    const picked = process.argv.slice(2);
    const unknown = picked.filter(id => !all.includes(id));
    if (unknown.length) throw new Error('Tema tidak ada: ' + unknown.join(', '));

    fs.mkdirSync(folder, { recursive: true });
    const queue = [...(picked.length ? picked : all)];
    await Promise.all([1, 2, 3, 4, 5].map(async () => {
        const page = await context.newPage();
        while (queue.length) await makeCover(page, queue.shift());
    }));

    async function makeCover(page, id) {
        await page.goto(site + 'index.html?tema=' + id, { waitUntil: 'networkidle' });
        await page.evaluate(() => {
            document.getElementById('guest-name').textContent = 'Nama Tamu';
            document.getElementById('cover-date').textContent = '1 Januari 2030';
            document.getElementById('cover-date').hidden = false;
            document.getElementById('access-status').hidden = true;
            document.getElementById('open-invitation').disabled = false;
        });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        const png = (await page.screenshot()).toString('base64');
        const webp = await encoder.evaluate(async source => {
            const image = new Image();
            image.src = 'data:image/png;base64,' + source;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.width; canvas.height = image.height;
            canvas.getContext('2d').drawImage(image, 0, 0);
            return canvas.toDataURL('image/webp', .78).split(',')[1];
        }, png);
        fs.writeFileSync(path.join(folder, id + '.webp'), Buffer.from(webp, 'base64'));
    }
    if (!picked.length) for (const file of fs.readdirSync(folder)) {
        if (file.endsWith('.webp') && !all.includes(path.basename(file, '.webp'))) fs.unlinkSync(path.join(folder, file));
    }
    await browser.close();
})();
