// TEMA UNDANGAN
// Ganti nama di baris berikut untuk mengubah tema semua tamu. Daftar nama ada di bawah,
// dan contoh tampilannya bisa dilihat di halaman tema.html.
const TEMA_UTAMA = 'ivory-songket';

// Satu link tamu bisa memakai tema lain dengan menambahkan &tema=nama-tema di ujungnya.
// Warna dan ornamen setiap tema diatur di themes.css.
const DAFTAR_TEMA = {
    // Mode terang
    'ivory-songket': { nama: 'Ivory Songket', gaya: 'Gading, marun, dan garis songket', mode: 'light', warna: '#faf6ef', font: 'Cormorant+Garamond:wght@400;500;600&family=Great+Vibes&family=Poppins:wght@300;400;600' },
    'roncean-melati': { nama: 'Roncean Melati', gaya: 'Untaian melati pengantin di atas hijau muda', mode: 'light', warna: '#d9e7cc', font: 'Rosarivo&family=Alex+Brush&family=Nunito+Sans:wght@400;600' },
    'kebun-mawar': { nama: 'Kebun Mawar', gaya: 'Buket mawar merah muda yang romantis', mode: 'light', warna: '#fdf1ee', font: 'Playfair+Display:ital,wght@0,400;1,400&family=Mulish:wght@400;600' },
    'daun-eukaliptus': { nama: 'Daun Eukaliptus', gaya: 'Putih bersih dengan ranting hijau sage', mode: 'light', warna: '#fbfcf9', font: 'Tenor+Sans&family=Allura&family=Mulish:wght@400;600' },
    'porselen-biru': { nama: 'Porselen Biru', gaya: 'Bingkai ubin biru kobalt', mode: 'light', warna: '#1d4397', font: 'Bellefair&family=Mulish:wght@400;600' },
    'senja-terakota': { nama: 'Senja Terakota', gaya: 'Lengkung bohemian dan rumput pampas', mode: 'light', warna: '#b9532f', font: 'Gloock&family=Karla:wght@400;600' },
    'ladang-lavender': { nama: 'Ladang Lavender', gaya: 'Hamparan lavender di bawah langit ungu pucat', mode: 'light', warna: '#f3edfb', font: 'Sorts+Mill+Goudy:ital@0;1&family=Quattrocento+Sans:wght@400;700' },
    'galeri-putih': { nama: 'Galeri Putih', gaya: 'Minimalis modern, hitam putih, rata kiri', mode: 'light', warna: '#ffffff', font: 'Jost:wght@300;400;500' },
    'batik-kawung': { nama: 'Batik Kawung', gaya: 'Cokelat sogan dengan motif kawung', mode: 'light', warna: '#5a2c13', font: 'Philosopher:wght@400;700&family=Nunito+Sans:wght@400;600' },
    'pesisir': { nama: 'Pesisir', gaya: 'Ombak toska dan pasir pantai', mode: 'light', warna: '#fdf3e4', font: 'Yeseva+One&family=Nunito:wght@400;700' },
    'retro-70an': { nama: 'Retro 70-an', gaya: 'Garis pelangi oranye, mustard, dan toska', mode: 'light', warna: '#fbeed3', font: 'Shrikhand&family=Rubik:wght@400;600' },
    'sakura': { nama: 'Sakura', gaya: 'Matahari merah dan dahan sakura', mode: 'light', warna: '#fffaf8', font: 'Shippori+Mincho:wght@400;600&family=Zen+Kaku+Gothic+New:wght@400;500' },
    // Mode gelap
    'songket-malam': { nama: 'Songket Malam', gaya: 'Versi gelap Ivory Songket, marun tua dan emas', mode: 'dark', warna: '#1d0a0e', font: 'Cormorant+Garamond:wght@400;500;600&family=Great+Vibes&family=Poppins:wght@300;400;600' },
    'zamrud': { nama: 'Zamrud', gaya: 'Mihrab dan bintang Islami di atas hijau zamrud', mode: 'dark', warna: '#04382a', font: 'El+Messiri:wght@400;600&family=Tajawal:wght@400;500' },
    'malam-berbintang': { nama: 'Malam Berbintang', gaya: 'Bulan sabit, bintang, dan awan biru malam', mode: 'dark', warna: '#080d26', font: 'Italiana&family=Lato:wght@400;700' },
    'gatsby': { nama: 'Gatsby', gaya: 'Art deco hitam dan emas', mode: 'dark', warna: '#0d0d0f', font: 'Poiret+One&family=Josefin+Sans:wght@400;600' },
    'anggrek-malam': { nama: 'Anggrek Malam', gaya: 'Anggrek bulan di atas ungu terung', mode: 'dark', warna: '#1e0f2d', font: 'Bodoni+Moda:ital,wght@0,400;1,400&family=Figtree:wght@400;600' },
    'sinema': { nama: 'Sinema', gaya: 'Poster film dengan foto berdua sebagai latar', mode: 'dark', warna: '#0b0b0c', font: 'Oswald:wght@400;500&family=Barlow:wght@400;600' },
    'rimba-malam': { nama: 'Rimba Malam', gaya: 'Daun tropis lebat, hijau tua dan lime', mode: 'dark', warna: '#07190f', font: 'Fraunces:ital,wght@0,400;1,400&family=Work+Sans:wght@400;600' },
    'aurora': { nama: 'Aurora', gaya: 'Cahaya utara di atas hutan pinus', mode: 'dark', warna: '#070d22', font: 'Outfit:wght@200;400;600' },
    'neon-kota': { nama: 'Neon Kota', gaya: 'Lampu neon merah muda dan sian', mode: 'dark', warna: '#150c2b', font: 'Tilt+Neon&family=Rubik:wght@400;600' },
    'gunungan-wayang': { nama: 'Gunungan Wayang', gaya: 'Bayangan gunungan di cahaya blencong', mode: 'dark', warna: '#1a0b05', font: 'Almendra:wght@400;700&family=Alegreya+Sans:wght@400;700' },
    'laut-mutiara': { nama: 'Laut Mutiara', gaya: 'Kerang dan untaian mutiara di laut dalam', mode: 'dark', warna: '#04303a', font: 'Gilda+Display&family=Mulish:wght@400;600' },
    'papan-tulis': { nama: 'Papan Tulis', gaya: 'Gambar tangan dari kapur, santai dan hangat', mode: 'dark', warna: '#26352f', font: 'Fredericka+the+Great&family=Patrick+Hand' }
};

function pasangTema(id) {
    const tema = DAFTAR_TEMA[id];
    document.documentElement.dataset.tema = id;
    document.documentElement.dataset.mode = tema.mode;
    document.querySelector('meta[name="theme-color"]').content = tema.warna;
    const fonts = document.createElement('link');
    fonts.rel = 'stylesheet';
    fonts.href = 'https://fonts.googleapis.com/css2?family=' + tema.font + '&display=swap';
    document.head.append(fonts);
}

// tema.html only needs the list.
if (!('daftarSaja' in document.currentScript.dataset)) {
    const requested = new URLSearchParams(location.search).get('tema');
    pasangTema([requested, TEMA_UTAMA].find(id => Object.keys(DAFTAR_TEMA).includes(id)) || 'ivory-songket');
}
