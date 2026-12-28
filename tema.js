// The gallery shows the real guest page in frames, so a preview always matches what guests see.
// The guest page itself has no preview mode: the sample guest is filled in from here.
const CONTOH = {
    name: 'Nama Tamu', ticket: 'contoh',
    event: {
        date: '2030-01-01', akadStart: '09:00', akadEnd: '', resepsiStart: '11:00', resepsiEnd: '14:00',
        venue: 'Nama Gedung', address: 'Alamat lengkap acara', mapsUrl: 'https://maps.google.com/', mapEmbedUrl: ''
    },
    family: { bride: ['Nama Ayah', 'Nama Ibu'], groom: ['Nama Ayah', 'Nama Ibu'] },
    gifts: [{ bank: 'Nama Bank', number: '0000 0000 00', holder: 'Nama Pemilik' }]
};
const daftar = document.getElementById('daftar');
const dialog = document.getElementById('pratinjau');
const layar = document.getElementById('layar');
const salin = document.getElementById('salin');
let saringan = 'semua';
let terbuka = null;

function bingkaiUndangan(id, isi) {
    const frame = document.createElement('iframe');
    frame.title = 'Tema ' + DAFTAR_TEMA[id].nama;
    frame.addEventListener('load', () => {
        const page = frame.contentWindow;
        const at = name => page.document.getElementById(name);
        at('guest-name').textContent = CONTOH.name;
        at('access-status').hidden = true;
        at('open-invitation').disabled = false;
        isi(page, at);
    });
    frame.src = 'index.html?tema=' + id;
    return frame;
}

function kartu([id, { nama, gaya, mode }]) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'tema'; button.dataset.mode = mode;
    const bingkai = document.createElement('span'); bingkai.className = 'bingkai';
    const frame = bingkaiUndangan(id, (page, at) => {
        at('cover-date').textContent = '01 JANUARI 2030';
        at('cover-date').hidden = false;
    });
    frame.loading = 'lazy'; frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true');
    bingkai.append(frame);
    const title = document.createElement('strong'); title.textContent = nama;
    const note = document.createElement('small'); note.textContent = gaya;
    button.append(bingkai, title, note);
    button.addEventListener('click', () => buka(id));
    return button;
}

const terlihat = () => Object.keys(DAFTAR_TEMA).filter(id => saringan === 'semua' || DAFTAR_TEMA[id].mode === saringan);

function buka(id) {
    terbuka = id;
    document.getElementById('nama-tema').textContent = DAFTAR_TEMA[id].nama;
    document.getElementById('gaya-tema').textContent = DAFTAR_TEMA[id].gaya;
    salin.textContent = 'Salin kode: ' + id;
    layar.replaceChildren(bingkaiUndangan(id, page => {
        page.renderEvent(CONTOH.event);
        page.renderFamily(CONTOH.family);
        page.renderGifts(CONTOH.gifts);
        page.renderTicket(CONTOH);
    }));
    history.replaceState(null, '', '#' + id);
    if (!dialog.open) dialog.showModal();
}
function geser(step) {
    const ids = terlihat();
    buka(ids[(ids.indexOf(terbuka) + step + ids.length) % ids.length]);
}
// Removing the frame also stops its music.
dialog.addEventListener('close', () => {
    layar.replaceChildren();
    history.replaceState(null, '', location.pathname);
});
document.getElementById('tutup').addEventListener('click', () => dialog.close());
document.getElementById('sebelumnya').addEventListener('click', () => geser(-1));
document.getElementById('berikutnya').addEventListener('click', () => geser(1));
salin.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(terbuka);
        salin.textContent = 'Kode tersalin';
    } catch (error) { salin.textContent = terbuka; }
});

daftar.append(...Object.entries(DAFTAR_TEMA).map(kartu));
document.querySelector('.saring').append(...[['semua', 'Semua'], ['light', 'Terang'], ['dark', 'Gelap']].map(([mode, label]) => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = label;
    button.setAttribute('aria-pressed', String(mode === saringan));
    button.addEventListener('click', () => {
        saringan = mode;
        for (const other of button.parentElement.children) other.setAttribute('aria-pressed', String(other === button));
        for (const card of daftar.children) card.hidden = mode !== 'semua' && card.dataset.mode !== mode;
    });
    return button;
}));
new ResizeObserver(() => {
    const width = daftar.querySelector('.tema:not([hidden]) .bingkai').clientWidth;
    daftar.style.setProperty('--skala', width / 390);
}).observe(daftar);

const awal = location.hash.slice(1);
if (Object.keys(DAFTAR_TEMA).includes(awal)) buka(awal);
