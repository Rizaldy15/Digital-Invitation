// The preview shows the real guest page in a frame, so it always matches what guests see.
// The guest page itself has no preview mode: the sample guest is filled in from here.
// The cards use pictures from images/sampul/, made by "npm run sampul".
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
const cari = document.getElementById('cari');
const GRADE = {
    Istimewa: 'Memakai foto kain asli, lukisan museum, dan gambar buku kuno, dengan animasi pembuka dan gerakan yang cocok dengan gambarnya.',
    Bagus: 'Gambar hiasan di sampul, dengan animasi pembuka dan efek ringan.',
    Sederhana: 'Hiasan tenang tanpa efek bergerak.'
};
const URUTAN = Object.keys(GRADE).flatMap(grade => Object.keys(DAFTAR_TEMA).filter(id => DAFTAR_TEMA[id].grade === grade));
const saringan = { grade: 'semua', mode: 'semua', kategori: 'semua' };
let terbuka = null;

function bingkaiUndangan(id) {
    const frame = document.createElement('iframe');
    frame.title = 'Tema ' + DAFTAR_TEMA[id].nama;
    frame.addEventListener('load', () => {
        const page = frame.contentWindow;
        const at = name => page.document.getElementById(name);
        at('guest-name').textContent = CONTOH.name;
        at('access-status').hidden = true;
        at('open-invitation').disabled = false;
        page.renderEvent(CONTOH.event);
        page.renderFamily(CONTOH.family);
        page.renderGifts(CONTOH.gifts);
        page.renderTicket(CONTOH);
    });
    frame.src = 'index.html?tema=' + id;
    return frame;
}

function bagian(grade) {
    const section = document.createElement('section');
    section.dataset.grade = grade;
    const title = document.createElement('h2'); title.textContent = grade;
    const note = document.createElement('p'); note.textContent = GRADE[grade];
    const cards = document.createElement('div'); cards.className = 'kisi';
    cards.append(...URUTAN.filter(id => DAFTAR_TEMA[id].grade === grade).map(kartu));
    section.append(title, note, cards);
    return section;
}

function kartu(id) {
    const { nama, gaya } = DAFTAR_TEMA[id];
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'tema'; button.dataset.id = id;
    const image = document.createElement('img');
    image.loading = 'lazy'; image.width = 351; image.height = 684; image.alt = '';
    image.src = 'images/sampul/' + id + '.webp';
    const title = document.createElement('strong'); title.textContent = nama;
    const note = document.createElement('small'); note.textContent = gaya;
    button.append(image, title, note);
    button.addEventListener('click', () => buka(id));
    return button;
}

function cocok(id) {
    const tema = DAFTAR_TEMA[id];
    const teks = [id, tema.nama, tema.gaya, tema.kategori, tema.grade].join(' ').toLowerCase();
    return Object.keys(saringan).every(jenis => ['semua', tema[jenis]].includes(saringan[jenis]))
        && cari.value.toLowerCase().split(/\s+/).every(kata => teks.includes(kata));
}
const terlihat = () => URUTAN.filter(cocok);

function saring() {
    const ids = terlihat();
    for (const card of daftar.querySelectorAll('.tema')) card.hidden = !ids.includes(card.dataset.id);
    for (const section of daftar.children) section.hidden = !ids.some(id => DAFTAR_TEMA[id].grade === section.dataset.grade);
    document.getElementById('jumlah').textContent = ids.length ? ids.length + ' tema' : 'Tidak ada tema yang cocok. Coba kata lain atau longgarkan pilihan di atas.';
}

function tombolSaring(jenis, pilihan) {
    document.getElementById('saring-' + jenis).append(...pilihan.map(([nilai, label]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = label;
        button.setAttribute('aria-pressed', String(nilai === saringan[jenis]));
        button.addEventListener('click', () => {
            saringan[jenis] = nilai;
            for (const other of button.parentElement.children) other.setAttribute('aria-pressed', String(other === button));
            saring();
        });
        return button;
    }));
}

function buka(id) {
    terbuka = id;
    document.getElementById('nama-tema').textContent = DAFTAR_TEMA[id].nama;
    document.getElementById('gaya-tema').textContent = DAFTAR_TEMA[id].grade + '. ' + DAFTAR_TEMA[id].gaya;
    salin.textContent = 'Salin kode: ' + id;
    layar.style.background = DAFTAR_TEMA[id].warna;
    layar.replaceChildren(bingkaiUndangan(id));
    history.replaceState(null, '', '#' + id);
    if (!dialog.open) dialog.showModal();
}
function geser(step) {
    const ids = terlihat();
    buka(ids[(ids.indexOf(terbuka) + step + ids.length) % ids.length]);
}
new ResizeObserver(() => layar.style.setProperty('--skala', Math.min(1, layar.clientHeight / 600 || 1))).observe(layar);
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

daftar.append(...Object.keys(GRADE).map(bagian));
tombolSaring('grade', [['semua', 'Semua grade'], ...Object.keys(GRADE).map(nama => [nama, nama])]);
tombolSaring('mode', [['semua', 'Terang dan gelap'], ['light', 'Terang'], ['dark', 'Gelap']]);
tombolSaring('kategori', [['semua', 'Semua gaya'], ...[...new Set(Object.values(DAFTAR_TEMA).map(tema => tema.kategori))].sort().map(nama => [nama, nama])]);
cari.addEventListener('input', saring);
saring();

const awal = location.hash.slice(1);
if (Object.keys(DAFTAR_TEMA).includes(awal)) buka(awal);
