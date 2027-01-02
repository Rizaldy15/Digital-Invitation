// TEMA UNDANGAN
// Ganti nama di baris berikut untuk mengubah tema semua tamu. Daftar nama ada di bawah,
// dan contoh tampilannya bisa dilihat di halaman tema.html.
const TEMA_UTAMA = 'bingkai-bunga';

// Satu link tamu bisa memakai tema lain dengan menambahkan &tema=nama-tema di ujungnya.
// Warna, ornamen, dan susunan sampul setiap tema diatur di themes.css, bingkai.css, dan koleksi.css.
const DAFTAR_TEMA = {
    'bingkai-bunga': { nama: 'Bingkai Bunga', gaya: 'Foto kalian dalam bingkai emas ukir, dikelilingi bunga merah marun', kategori: 'Bunga', buka: 'lewat', lapis: 5, efek: 'mawar', latar: 'foto', mode: 'light', warna: '#fbf6ed', font: 'Imperial+Script&family=Sorts+Mill+Goudy:ital@0;1' },
    'ivory-songket': { nama: 'Ivory Songket', gaya: 'Dua lembar songket Palembang asli di atas kertas gading', kategori: 'Nusantara', isi: 'kain', buka: 'gerbang', efek: 'emas', mode: 'light', warna: '#f6eedd', font: 'Cormorant+Garamond:wght@400;500;600&family=Mulish:wght@400;600' },
    'tirai-beludru': { nama: 'Tirai Beludru', gaya: 'Foto dalam bingkai oval emas, di balik tirai beludru merah marun', kategori: 'Klasik', isi: 'foto', buka: 'panggung', lapis: 5, efek: 'emas', mode: 'dark', warna: '#464a22', font: 'Pinyon+Script&family=Gilda+Display' },
    'kebun-istana': { nama: 'Kebun Istana', gaya: 'Bingkai emas bermahkota dengan mawar merah muda di atas krem persik', kategori: 'Bunga', isi: 'foto', buka: 'masuk', lapis: 5, efek: 'sakura', mode: 'light', warna: '#fbefe2', font: 'Luxurious+Script&family=EB+Garamond:ital,wght@0,400;0,500;1,400' },
    'sampul-majalah': { nama: 'Sampul Majalah', gaya: 'Foto hitam putih sepenuh layar seperti sampul majalah', kategori: 'Modern', isi: 'foto', buka: 'sapu', mode: 'light', warna: '#2a2a29', font: 'Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400&family=Jost:wght@400;500' },
    'layar-perak': { nama: 'Layar Perak', gaya: 'Foto kalian di pita film, seperti judul film bioskop', kategori: 'Modern', isi: 'foto', buka: 'lingkar', lapis: 3, mode: 'dark', warna: '#0e0d0c', font: 'Antonio:wght@400;600&family=Barlow:ital,wght@0,400;0,500;1,400' },
    'nampan-perak': { nama: 'Nampan Perak', gaya: 'Cetakan foto dan mawar putih di atas nampan perak antik', kategori: 'Klasik', isi: 'foto', buka: 'masuk', lapis: 4, efek: 'melati', mode: 'dark', warna: '#34130f', font: 'Italianno&family=Bellefair' },
    'pos-udara': { nama: 'Pos Udara', gaya: 'Surat dengan foto polaroid, prangko cendrawasih, dan cap pos', kategori: 'Modern', isi: 'foto', buka: 'sapu', lapis: 4, mode: 'light', warna: '#f4ead8', font: 'La+Belle+Aurore&family=Courier+Prime:ital,wght@0,400;0,700;1,400' },
    'gerbang-malam': { nama: 'Gerbang Malam', gaya: 'Gerbang emas bergaya art deco di malam biru tua', kategori: 'Klasik', isi: 'foto', buka: 'lingkar', lapis: 3, efek: 'bintang', mode: 'dark', warna: '#111c3d', font: 'Poiret+One&family=Josefin+Sans:ital,wght@0,400;0,500;1,400' },
    'burung-biru': { nama: 'Burung Biru', gaya: 'Pohon dan burung biru dari kertas dinding berumur dua ratus tahun', kategori: 'Alam', isi: 'foto', buka: 'masuk', lapis: 1, efek: 'melati', mode: 'light', warna: '#fbf6ea', font: 'Cormorant+Upright:wght@400;500&family=Alegreya+Sans:wght@400;500' },
    'pita-stroberi': { nama: 'Pita Stroberi', gaya: 'Merah muda stroberi dan hijau matcha dengan pita berumbai', kategori: 'Bunga', isi: 'foto', buka: 'lingkar', lapis: 3, efek: 'sakura', mode: 'light', warna: '#fce4e4', font: 'Gwendolyn:wght@400;700&family=Nunito:ital,wght@0,400;0,600;1,400' },
    'danau-kabut': { nama: 'Danau Kabut', gaya: 'Danau biru pucat, jembatan tua, dan mawar putih', kategori: 'Alam', isi: 'foto', buka: 'masuk', lapis: 3, efek: 'melati', mode: 'light', warna: '#e9f0f3', font: 'Cormorant+Infant:ital,wght@0,400;0,500;1,400&family=Mulish:wght@400;500' },
    'sekar-jawa': { nama: 'Sekar Jawa', gaya: 'Gerbang lengkung di atas batik buketan pesisir', kategori: 'Nusantara', isi: 'foto', buka: 'sapu', lapis: 3, efek: 'mawar', mode: 'light', warna: '#f8f0df', font: 'Rosarivo:ital@0;1&family=Nunito+Sans:wght@400;600' },
    'taman-rahasia': { nama: 'Taman Rahasia', gaya: 'Lukisan taman tua yang rimbun, bingkai emas tergantung di tengahnya', kategori: 'Alam', isi: 'foto', buka: 'masuk', lapis: 2, efek: 'kunang', mode: 'dark', warna: '#18261f', font: 'IM+Fell+Double+Pica:ital@0;1&family=Alegreya+Sans:wght@400;500' }
};

function pasangTema(id) {
    const tema = DAFTAR_TEMA[id];
    const root = document.documentElement;
    Object.assign(root.dataset, { tema: id, mode: tema.mode });
    for (const bagian of ['isi', 'buka', 'latar']) {
        if (tema[bagian]) root.dataset[bagian] = tema[bagian];
        else delete root.dataset[bagian];
    }
    document.querySelector('meta[name="theme-color"]').content = tema.warna;
    document.getElementById('huruf-tema')?.remove();
    const fonts = document.createElement('link');
    fonts.id = 'huruf-tema';
    fonts.rel = 'stylesheet';
    fonts.href = 'https://fonts.googleapis.com/css2?family=' + tema.font + '&display=swap';
    document.head.append(fonts);
    document.dispatchEvent(new Event('gantitema'));
}

// tema.html only needs the list.
if (!('daftarSaja' in document.currentScript.dataset)) {
    const requested = new URLSearchParams(location.search).get('tema');
    pasangTema([requested, TEMA_UTAMA].find(id => Object.keys(DAFTAR_TEMA).includes(id)) || 'bingkai-bunga');
}
