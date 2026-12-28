// TEMA UNDANGAN
// Ganti nama di baris berikut untuk mengubah tema semua tamu. Daftar nama ada di bawah,
// dan contoh tampilannya bisa dilihat di halaman tema.html.
const TEMA_UTAMA = 'ivory-songket';

// Satu link tamu bisa memakai tema lain dengan menambahkan &tema=nama-tema di ujungnya.
// Warna, ornamen, dan susunan sampul setiap tema diatur di themes.css.
const DAFTAR_TEMA = {
    // Mode terang
    'ivory-songket': { nama: 'Ivory Songket', gaya: 'Gading, marun, dan garis songket', kategori: 'Nusantara', mode: 'light', warna: '#faf6ef', font: 'Cormorant+Garamond:wght@400;500;600&family=Great+Vibes&family=Poppins:wght@300;400;600' },
    'roncean-melati': { nama: 'Roncean Melati', gaya: 'Untaian melati pengantin di atas hijau muda', kategori: 'Bunga', mode: 'light', warna: '#d9e7cc', font: 'Rosarivo&family=Alex+Brush&family=Nunito+Sans:wght@400;600' },
    'kebun-mawar': { nama: 'Kebun Mawar', gaya: 'Buket mawar merah muda yang romantis', kategori: 'Bunga', mode: 'light', warna: '#fdf1ee', font: 'Playfair+Display:ital,wght@0,400;1,400&family=Mulish:wght@400;600' },
    'daun-eukaliptus': { nama: 'Daun Eukaliptus', gaya: 'Putih bersih dengan ranting hijau sage', kategori: 'Bunga', mode: 'light', warna: '#fbfcf9', font: 'Tenor+Sans&family=Allura&family=Mulish:wght@400;600' },
    'porselen-biru': { nama: 'Porselen Biru', gaya: 'Bingkai ubin biru kobalt', kategori: 'Klasik', mode: 'light', warna: '#1d4397', font: 'Bellefair&family=Mulish:wght@400;600' },
    'senja-terakota': { nama: 'Senja Terakota', gaya: 'Lengkung bohemian dan rumput pampas', kategori: 'Modern', mode: 'light', warna: '#b9532f', font: 'Gloock&family=Karla:wght@400;600' },
    'ladang-lavender': { nama: 'Ladang Lavender', gaya: 'Hamparan lavender di bawah langit ungu pucat', kategori: 'Bunga', mode: 'light', warna: '#f3edfb', font: 'Sorts+Mill+Goudy:ital@0;1&family=Quattrocento+Sans:wght@400;700' },
    'galeri-putih': { nama: 'Galeri Putih', gaya: 'Minimalis modern, hitam putih, rata kiri', kategori: 'Modern', susunan: 'kiri', mode: 'light', warna: '#ffffff', font: 'Jost:wght@300;400;500' },
    'batik-kawung': { nama: 'Batik Kawung', gaya: 'Cokelat sogan dengan motif kawung', kategori: 'Nusantara', mode: 'light', warna: '#5a2c13', font: 'Philosopher:wght@400;700&family=Nunito+Sans:wght@400;600' },
    'pesisir': { nama: 'Pesisir', gaya: 'Ombak toska dan pasir pantai', kategori: 'Alam', mode: 'light', warna: '#fdf3e4', font: 'Yeseva+One&family=Nunito:wght@400;700' },
    'retro-70an': { nama: 'Retro 70-an', gaya: 'Garis pelangi oranye, mustard, dan toska', kategori: 'Seru', mode: 'light', warna: '#fbeed3', font: 'Shrikhand&family=Rubik:wght@400;600' },
    'sakura': { nama: 'Sakura', gaya: 'Matahari merah dan dahan sakura', kategori: 'Bunga', mode: 'light', warna: '#fffaf8', font: 'Shippori+Mincho:wght@400;600&family=Zen+Kaku+Gothic+New:wght@400;500' },
    'bunga-matahari': { nama: 'Bunga Matahari', gaya: 'Bunga matahari besar di dua sudut, cerah dan hangat', kategori: 'Bunga', susunan: 'tengah', mode: 'light', warna: '#fffdf6', font: 'DM+Serif+Display&family=DM+Sans:wght@400;600' },
    'tulip-belanda': { nama: 'Tulip Belanda', gaya: 'Kincir angin dan ladang tulip warna-warni', kategori: 'Bunga', susunan: 'atas', mode: 'light', warna: '#bfe3f5', font: 'Young+Serif&family=Figtree:wght@400;600' },
    'hortensia': { nama: 'Hortensia', gaya: 'Hortensia biru dan ungu muda dengan nama bertulis tangan', kategori: 'Bunga', susunan: 'tengah', mode: 'light', warna: '#eaf0ff', font: 'Cormorant+Infant:wght@400;600&family=Parisienne&family=Raleway:wght@400;600' },
    'poppy': { nama: 'Poppy', gaya: 'Bunga poppy merah di padang rumput tipis', kategori: 'Bunga', susunan: 'atas', mode: 'light', warna: '#fdf9f0', font: 'Libre+Caslon+Display&family=Libre+Franklin:wght@400;600' },
    'daisy': { nama: 'Daisy', gaya: 'Kartu putih di atas motif bunga daisy biru langit', kategori: 'Bunga', susunan: 'kartu', mode: 'light', warna: '#7db7e2', font: 'Fredoka:wght@400;500&family=Nunito:wght@400;700' },
    'zaitun': { nama: 'Ranting Zaitun', gaya: 'Nama di dalam lingkaran ranting zaitun', kategori: 'Bunga', susunan: 'lingkar', mode: 'light', warna: '#fffef8', font: 'Marcellus&family=Lato:wght@400;700' },
    'bugenvil': { nama: 'Bugenvil', gaya: 'Bugenvil merah muda yang merambat dari atas', kategori: 'Bunga', susunan: 'tengah', mode: 'light', warna: '#ffeaf3', font: 'Cormorant+Upright:wght@400;600&family=Questrial' },
    'kamboja': { nama: 'Kamboja', gaya: 'Lingkaran bunga kamboja putih kuning', kategori: 'Bunga', susunan: 'lingkar', mode: 'light', warna: '#f7fffc', font: 'Belleza&family=Petit+Formal+Script&family=Open+Sans:wght@400;600' },
    'cat-air': { nama: 'Cat Air', gaya: 'Sapuan cat air persik dan biru dengan ranting halus', kategori: 'Bunga', susunan: 'tengah', mode: 'light', warna: '#fffdfb', font: 'Cardo:wght@400;700&family=Pinyon+Script&family=Cabin:wght@400;600' },
    'mega-mendung': { nama: 'Mega Mendung', gaya: 'Awan batik Cirebon biru bertingkat', kategori: 'Nusantara', susunan: 'tengah', mode: 'light', warna: '#fff6e3', font: 'Berkshire+Swash&family=Nunito+Sans:wght@400;600' },
    'sekar-jagad': { nama: 'Sekar Jagad', gaya: 'Batik sekar jagad beraneka warna membingkai kartu krem', kategori: 'Nusantara', susunan: 'kartu', mode: 'light', warna: '#f7e6bd', font: 'Elsie:wght@400;900&family=Mukta:wght@400;600' },
    'joglo': { nama: 'Joglo Jawa', gaya: 'Rumah joglo di antara pohon kelapa saat matahari naik', kategori: 'Nusantara', susunan: 'bawah', mode: 'light', warna: '#f9d9a0', font: 'Kurale&family=Hind+Madurai:wght@400;600' },
    'gapura-bali': { nama: 'Gapura Bali', gaya: 'Candi bentar dan penjor di bawah langit sore', kategori: 'Nusantara', susunan: 'bawah', mode: 'light', warna: '#f6b384', font: 'Caudex:wght@400;700&family=Source+Sans+3:wght@400;600' },
    'betawi': { nama: 'Betawi', gaya: 'Gigi balang dan kembang kelapa yang meriah', kategori: 'Nusantara', susunan: 'tengah', mode: 'light', warna: '#fff6dd', font: 'Chonburi&family=Sarabun:wght@400;600' },
    'bugis': { nama: 'Lipa Sabbe Bugis', gaya: 'Kotak-kotak sarung sutra Bugis merah muda dan hijau', kategori: 'Nusantara', susunan: 'kartu', mode: 'light', warna: '#b8336a', font: 'Rufina:wght@400;700&family=Assistant:wght@400;600' },
    'pucuk-rebung': { nama: 'Pucuk Rebung Melayu', gaya: 'Pucuk rebung hijau emas di tepi atas dan bawah', kategori: 'Nusantara', susunan: 'tengah', mode: 'light', warna: '#fff8df', font: 'Aref+Ruqaa:wght@400;700&family=Almarai:wght@400;700' },
    'rumah-gadang': { nama: 'Rumah Gadang', gaya: 'Atap gonjong Minangkabau di bawah langit keemasan', kategori: 'Nusantara', susunan: 'atas', mode: 'light', warna: '#fbe0ab', font: 'Della+Respira&family=PT+Sans:wght@400;700' },
    'arabesk': { nama: 'Arabesk Sage', gaya: 'Lengkung masjid di atas pola geometris hijau sage', kategori: 'Islami', susunan: 'lengkung', mode: 'light', warna: '#cfe0cb', font: 'Amiri:wght@400;700&family=Cairo:wght@400;600' },
    'maroko': { nama: 'Zellige Maroko', gaya: 'Ubin Maroko biru dan terakota mengelilingi lengkung putih', kategori: 'Islami', susunan: 'lengkung', mode: 'light', warna: '#c4623a', font: 'Reem+Kufi:wght@400;600&family=IBM+Plex+Sans:wght@400;600' },
    'gunung-fajar': { nama: 'Gunung Fajar', gaya: 'Pegunungan merah muda saat matahari terbit', kategori: 'Alam', susunan: 'atas', mode: 'light', warna: '#fdf0e2', font: 'Spectral:wght@400;600&family=Work+Sans:wght@400;600' },
    'kebun-teh': { nama: 'Kebun Teh', gaya: 'Hamparan kebun teh hijau di kaki bukit', kategori: 'Alam', susunan: 'atas', mode: 'light', warna: '#d8edf0', font: 'Rozha+One&family=Catamaran:wght@400;600' },
    'salju': { nama: 'Kabin Bersalju', gaya: 'Kabin kayu hangat di tengah salju', kategori: 'Alam', susunan: 'atas', mode: 'light', warna: '#cfe4f3', font: 'Federo&family=Nunito+Sans:wght@400;600' },
    'daun-gugur': { nama: 'Daun Gugur', gaya: 'Daun maple merah, jingga, dan kuning', kategori: 'Alam', susunan: 'tengah', mode: 'light', warna: '#fffaf0', font: 'Vidaloka&family=Cabin:wght@400;600' },
    'kupu-kupu': { nama: 'Kupu-Kupu', gaya: 'Kupu-kupu pastel di atas taman bunga kecil', kategori: 'Alam', susunan: 'tengah', mode: 'light', warna: '#f3ecfd', font: 'Courgette&family=Quicksand:wght@500;700' },
    'angsa': { nama: 'Danau Angsa', gaya: 'Sepasang angsa putih di danau yang tenang', kategori: 'Alam', susunan: 'atas', mode: 'light', warna: '#fde3ea', font: 'Bellota+Text:wght@400;700&family=Italianno' },
    'balon-udara': { nama: 'Balon Udara', gaya: 'Balon udara warna-warni di langit cerah', kategori: 'Alam', susunan: 'bawah', mode: 'light', warna: '#b5e2f6', font: 'Comfortaa:wght@500;700&family=Quicksand:wght@500;700' },
    'marmer': { nama: 'Marmer Putih', gaya: 'Marmer putih berurat emas yang elegan', kategori: 'Klasik', susunan: 'kartu', mode: 'light', warna: '#ffffff', font: 'Cinzel:wght@400;600&family=Montserrat:wght@400;600' },
    'renda': { nama: 'Renda Vintage', gaya: 'Tepi renda putih di atas merah muda pudar', kategori: 'Klasik', susunan: 'tengah', mode: 'light', warna: '#f4dcd8', font: 'Quattrocento:wght@400;700&family=Rochester&family=Quattrocento+Sans:wght@400;700' },
    'surat-cinta': { nama: 'Surat Cinta', gaya: 'Amplop dengan segel lilin merah dan tulisan tangan', kategori: 'Klasik', susunan: 'tengah', mode: 'light', warna: '#f6e6d0', font: 'La+Belle+Aurore&family=Cutive' },
    'terazo': { nama: 'Terazo', gaya: 'Serpihan terazo ceria dan huruf modern', kategori: 'Modern', susunan: 'kartu', mode: 'light', warna: '#f7f1ea', font: 'Syne:wght@500;700&family=Inter:wght@400;600' },
    'bauhaus': { nama: 'Bauhaus', gaya: 'Bentuk geometris merah, kuning, dan biru', kategori: 'Modern', susunan: 'kiri', mode: 'light', warna: '#f6efe1', font: 'Archivo+Black&family=Archivo:wght@400;600' },
    'memphis': { nama: 'Memphis 90-an', gaya: 'Coretan dan bentuk pop bergaya 90-an', kategori: 'Seru', susunan: 'kartu', mode: 'light', warna: '#fff2e4', font: 'Bungee&family=Poppins:wght@400;600' },
    'gradasi-peach': { nama: 'Gradasi Peach', gaya: 'Gradasi lembut persik, merah muda, dan ungu', kategori: 'Modern', susunan: 'kiri', mode: 'light', warna: '#ff9e7d', font: 'Instrument+Serif&family=Instrument+Sans:wght@400;600' },
    'gingham': { nama: 'Piknik Gingham', gaya: 'Taplak kotak merah putih dan stroberi', kategori: 'Seru', susunan: 'kartu', mode: 'light', warna: '#f6b9c1', font: 'Pacifico&family=Nunito:wght@400;700' },
    'santorini': { nama: 'Santorini', gaya: 'Rumah putih berkubah biru di tepi laut', kategori: 'Alam', susunan: 'atas', mode: 'light', warna: '#97d3f1', font: 'GFS+Didot&family=Commissioner:wght@400;600' },
    'tiket-pesawat': { nama: 'Tiket Pesawat', gaya: 'Undangan berbentuk boarding pass', kategori: 'Seru', susunan: 'kartu', mode: 'light', warna: '#9fd3ee', font: 'Saira+Condensed:wght@500;700&family=Saira:wght@400;600' },
    'majalah': { nama: 'Sampul Majalah', gaya: 'Foto berdua sebagai sampul majalah mode', kategori: 'Modern', susunan: 'bawah', mode: 'light', warna: '#ffffff', font: 'Noto+Serif+Display:wght@400;600&family=Manrope:wght@400;600' },
    'polaroid': { nama: 'Polaroid', gaya: 'Foto polaroid berselotip dan tulisan spidol', kategori: 'Seru', susunan: 'bawah', mode: 'light', warna: '#f1e8d8', font: 'Caveat:wght@400;700&family=Karla:wght@400;600' },
    // Mode gelap
    'songket-malam': { nama: 'Songket Malam', gaya: 'Versi gelap Ivory Songket, marun tua dan emas', kategori: 'Nusantara', mode: 'dark', warna: '#1d0a0e', font: 'Cormorant+Garamond:wght@400;500;600&family=Great+Vibes&family=Poppins:wght@300;400;600' },
    'zamrud': { nama: 'Zamrud', gaya: 'Mihrab dan bintang Islami di atas hijau zamrud', kategori: 'Islami', mode: 'dark', warna: '#04382a', font: 'El+Messiri:wght@400;600&family=Tajawal:wght@400;500' },
    'malam-berbintang': { nama: 'Malam Berbintang', gaya: 'Bulan sabit, bintang, dan awan biru malam', kategori: 'Alam', mode: 'dark', warna: '#080d26', font: 'Italiana&family=Lato:wght@400;700' },
    'gatsby': { nama: 'Gatsby', gaya: 'Art deco hitam dan emas', kategori: 'Klasik', mode: 'dark', warna: '#0d0d0f', font: 'Poiret+One&family=Josefin+Sans:wght@400;600' },
    'anggrek-malam': { nama: 'Anggrek Malam', gaya: 'Anggrek bulan di atas ungu terung', kategori: 'Bunga', mode: 'dark', warna: '#1e0f2d', font: 'Bodoni+Moda:ital,wght@0,400;1,400&family=Figtree:wght@400;600' },
    'sinema': { nama: 'Sinema', gaya: 'Poster film dengan foto berdua sebagai latar', kategori: 'Modern', mode: 'dark', warna: '#0b0b0c', font: 'Oswald:wght@400;500&family=Barlow:wght@400;600' },
    'rimba-malam': { nama: 'Rimba Malam', gaya: 'Daun tropis lebat, hijau tua dan lime', kategori: 'Alam', mode: 'dark', warna: '#07190f', font: 'Fraunces:ital,wght@0,400;1,400&family=Work+Sans:wght@400;600' },
    'aurora': { nama: 'Aurora', gaya: 'Cahaya utara di atas hutan pinus', kategori: 'Alam', mode: 'dark', warna: '#070d22', font: 'Outfit:wght@200;400;600' },
    'neon-kota': { nama: 'Neon Kota', gaya: 'Lampu neon merah muda dan sian', kategori: 'Seru', mode: 'dark', warna: '#150c2b', font: 'Tilt+Neon&family=Rubik:wght@400;600' },
    'gunungan-wayang': { nama: 'Gunungan Wayang', gaya: 'Bayangan gunungan di cahaya blencong', kategori: 'Nusantara', mode: 'dark', warna: '#1a0b05', font: 'Almendra:wght@400;700&family=Alegreya+Sans:wght@400;700' },
    'laut-mutiara': { nama: 'Laut Mutiara', gaya: 'Kerang dan untaian mutiara di laut dalam', kategori: 'Alam', mode: 'dark', warna: '#04303a', font: 'Gilda+Display&family=Mulish:wght@400;600' },
    'papan-tulis': { nama: 'Papan Tulis', gaya: 'Gambar tangan dari kapur, santai dan hangat', kategori: 'Seru', mode: 'dark', warna: '#26352f', font: 'Fredericka+the+Great&family=Patrick+Hand' },
    'peoni-malam': { nama: 'Peoni Malam', gaya: 'Peoni merah anggur di atas gelap beludru', kategori: 'Bunga', susunan: 'tengah', mode: 'dark', warna: '#34121f', font: 'Cormorant:wght@400;600&family=Ephesis&family=Nunito+Sans:wght@400;600' },
    'teratai-malam': { nama: 'Teratai Malam', gaya: 'Kolam teratai dan lentera apung', kategori: 'Bunga', susunan: 'atas', mode: 'dark', warna: '#030f12', font: 'Forum&family=Hind:wght@400;600' },
    'wijaya-kusuma': { nama: 'Wijaya Kusuma', gaya: 'Bunga putih yang mekar di tengah malam', kategori: 'Bunga', susunan: 'bawah', mode: 'dark', warna: '#34306a', font: 'Bentham&family=Cabin:wght@400;600' },
    'daun-emas': { nama: 'Daun Emas', gaya: 'Ranting daun emas di atas hijau hampir hitam', kategori: 'Klasik', susunan: 'tengah', mode: 'dark', warna: '#17261f', font: 'Cinzel+Decorative:wght@400;700&family=Raleway:wght@400;600' },
    'anggur': { nama: 'Kebun Anggur', gaya: 'Untaian anggur ungu dan merah dari atas', kategori: 'Alam', susunan: 'tengah', mode: 'dark', warna: '#2c1538', font: 'Ovo&family=Corinthia:wght@700&family=Questrial' },
    'sidomukti': { nama: 'Batik Sidomukti', gaya: 'Batik sogan Sidomukti yang dipakai pengantin Jawa', kategori: 'Nusantara', susunan: 'kartu', mode: 'dark', warna: '#3a1d0f', font: 'Trirong:wght@400;600&family=Open+Sans:wght@400;600' },
    'truntum': { nama: 'Batik Truntum', gaya: 'Bunga truntum bertaburan di langit nila', kategori: 'Nusantara', susunan: 'lengkung', mode: 'dark', warna: '#17234f', font: 'Bona+Nova:wght@400;700&family=Nunito+Sans:wght@400;600' },
    'tenun-sumba': { nama: 'Tenun Sumba', gaya: 'Kuda dan pucuk tumpal dari kain tenun Sumba', kategori: 'Nusantara', susunan: 'tengah', mode: 'dark', warna: '#1c0f0c', font: 'Modern+Antiqua&family=Alegreya+Sans:wght@400;700' },
    'ulos': { nama: 'Ulos Batak', gaya: 'Lajur ulos merah hitam dan rambu di tepi', kategori: 'Nusantara', susunan: 'tengah', mode: 'dark', warna: '#160b0b', font: 'Inknut+Antiqua:wght@400;600&family=Mukta:wght@400;600' },
    'toraja': { nama: 'Ukiran Toraja', gaya: 'Pa’barre allo dan kepala kerbau khas Toraja', kategori: 'Nusantara', susunan: 'kartu', mode: 'dark', warna: '#17100c', font: 'Rakkas&family=Cairo:wght@400;600' },
    'tapis-lampung': { nama: 'Tapis Lampung', gaya: 'Mahkota siger dan sulaman benang emas', kategori: 'Nusantara', susunan: 'tengah', mode: 'dark', warna: '#5c1530', font: 'Quando&family=Lato:wght@400;700' },
    'cendrawasih': { nama: 'Cendrawasih', gaya: 'Burung cendrawasih Papua berekor emas', kategori: 'Nusantara', susunan: 'bawah', mode: 'dark', warna: '#1c4434', font: 'Merienda:wght@400;700&family=Nunito:wght@400;700' },
    'borobudur': { nama: 'Borobudur', gaya: 'Siluet Borobudur saat matahari terbit', kategori: 'Nusantara', susunan: 'atas', mode: 'dark', warna: '#170c28', font: 'Castoro+Titling&family=Source+Sans+3:wght@400;600' },
    'dayak': { nama: 'Ukiran Dayak', gaya: 'Sulur pakis Dayak kuning, merah, dan hitam', kategori: 'Nusantara', susunan: 'tengah', mode: 'dark', warna: '#100d0a', font: 'Akaya+Kanadaka&family=Catamaran:wght@400;600' },
    'lentera': { nama: 'Lentera Ramadan', gaya: 'Lentera warna-warni yang bergantung di malam biru', kategori: 'Islami', susunan: 'tengah', mode: 'dark', warna: '#182a63', font: 'Lemonada:wght@400;600&family=Tajawal:wght@400;500' },
    'masjid-senja': { nama: 'Masjid Senja', gaya: 'Siluet masjid di depan matahari terbenam', kategori: 'Islami', susunan: 'atas', mode: 'dark', warna: '#231238', font: 'Mirza:wght@400;600&family=Almarai:wght@400;700' },
    'andalusia': { nama: 'Andalusia', gaya: 'Lengkung Alhambra dan pola emas di atas marun', kategori: 'Islami', susunan: 'lengkung', mode: 'dark', warna: '#6d1a2a', font: 'Aboreto&family=Cairo:wght@400;600' },
    'hujan': { nama: 'Hujan Bulan Juni', gaya: 'Berdua di bawah payung merah saat hujan', kategori: 'Alam', susunan: 'atas', mode: 'dark', warna: '#0f1724', font: 'Gowun+Batang:wght@400;700&family=Gowun+Dodum' },
    'kunang-kunang': { nama: 'Kunang-Kunang', gaya: 'Kunang-kunang di atas rumput tepi hutan', kategori: 'Alam', susunan: 'atas', mode: 'dark', warna: '#04110e', font: 'Delius+Swash+Caps&family=Delius' },
    'galaksi': { nama: 'Galaksi', gaya: 'Planet bercincin dan nebula ungu', kategori: 'Alam', susunan: 'bawah', mode: 'dark', warna: '#2a1556', font: 'Michroma&family=Exo+2:wght@400;600' },
    'kembang-api': { nama: 'Kembang Api', gaya: 'Pesta kembang api di atas kota tepi sungai', kategori: 'Seru', susunan: 'bawah', mode: 'dark', warna: '#0a0e2a', font: 'Righteous&family=Nunito:wght@400;700' },
    'purnama': { nama: 'Bulan Purnama', gaya: 'Purnama di atas laut dan perahu layar', kategori: 'Alam', susunan: 'bawah', mode: 'dark', warna: '#0a1428', font: 'Antic+Didone&family=Raleway:wght@400;600' },
    'ubur-ubur': { nama: 'Taman Ubur-Ubur', gaya: 'Ubur-ubur bercahaya di laut dalam', kategori: 'Alam', susunan: 'bawah', mode: 'dark', warna: '#1a1a66', font: 'MuseoModerno:wght@400;600&family=Nunito:wght@400;700' },
    'merak': { nama: 'Bulu Merak', gaya: 'Bulu merak hijau biru dengan aksen emas', kategori: 'Klasik', susunan: 'tengah', mode: 'dark', warna: '#0a444a', font: 'Elsie+Swash+Caps:wght@400;900&family=Lato:wght@400;700' },
    'gurun': { nama: 'Gurun Malam', gaya: 'Kafilah unta dan tenda di bawah bulan sabit', kategori: 'Alam', susunan: 'atas', mode: 'dark', warna: '#150d2a', font: 'Katibeh&family=Mada:wght@400;600' },
    'barok': { nama: 'Barok Kerajaan', gaya: 'Damask biru tua dan ukiran mahkota emas', kategori: 'Klasik', susunan: 'kartu', mode: 'dark', warna: '#1a2650', font: 'Goudy+Bookletter+1911&family=Lato:wght@400;700' },
    'tirai': { nama: 'Tirai Panggung', gaya: 'Tirai beludru merah dan lampu sorot', kategori: 'Klasik', susunan: 'tengah', mode: 'dark', warna: '#17070b', font: 'Abril+Fatface&family=Lato:wght@400;700' },
    'kristal': { nama: 'Lampu Kristal', gaya: 'Lampu gantung kristal di ruang dansa', kategori: 'Klasik', susunan: 'bawah', mode: 'dark', warna: '#3b4054', font: 'Oranienbaum&family=Raleway:wght@400;600' },
    'marmer-hitam': { nama: 'Marmer Hitam', gaya: 'Marmer hitam berurat rose gold', kategori: 'Klasik', susunan: 'kartu', mode: 'dark', warna: '#121213', font: 'Cormorant+SC:wght@400;600&family=Montserrat:wght@400;600' },
    'mandala': { nama: 'Mandala', gaya: 'Mandala emas, jingga, dan merah muda melingkari nama', kategori: 'Klasik', susunan: 'lingkar', mode: 'dark', warna: '#5c1f66', font: 'Yatra+One&family=Poppins:wght@400;600' },
    'lampion': { nama: 'Lampion Merah', gaya: 'Lampion merah emas pembawa keberuntungan', kategori: 'Nusantara', susunan: 'tengah', mode: 'dark', warna: '#7a0f18', font: 'ZCOOL+XiaoWei&family=Noto+Sans:wght@400;600' },
    'monokrom': { nama: 'Monokrom', gaya: 'Hitam putih tegas dengan huruf besar', kategori: 'Modern', susunan: 'kiri', mode: 'dark', warna: '#0a0a0a', font: 'Anton&family=Inter:wght@400;600' },
    'synthwave': { nama: 'Synthwave', gaya: 'Matahari neon dan kisi cahaya tahun 80-an', kategori: 'Seru', susunan: 'atas', mode: 'dark', warna: '#10041f', font: 'Orbitron:wght@500;700&family=Mr+Dafoe&family=Exo+2:wght@400;600' },
    'piksel': { nama: 'Piksel 8-bit', gaya: 'Permainan 8-bit dengan pengantin piksel', kategori: 'Seru', susunan: 'atas', mode: 'dark', warna: '#150c30', font: 'Press+Start+2P&family=VT323' },
    'cetak-biru': { nama: 'Cetak Biru', gaya: 'Denah rumah impian di atas kertas cetak biru', kategori: 'Modern', susunan: 'atas', mode: 'dark', warna: '#0f3b73', font: 'Architects+Daughter&family=Share+Tech+Mono' },
    'piringan-hitam': { nama: 'Piringan Hitam', gaya: 'Nama kalian di label piringan hitam', kategori: 'Seru', susunan: 'lingkar', mode: 'dark', warna: '#5c3a28', font: 'Lobster&family=Cabin:wght@400;600' },
    'paris': { nama: 'Malam di Paris', gaya: 'Menara Eiffel dan lampu jalan kota Paris', kategori: 'Klasik', susunan: 'atas', mode: 'dark', warna: '#120c28', font: 'Prata&family=Rouge+Script&family=Raleway:wght@400;600' },
    'lampu-taman': { nama: 'Lampu Taman', gaya: 'Untaian lampu di bawah rimbun daun, latar kayu', kategori: 'Alam', susunan: 'tengah', mode: 'dark', warna: '#1d140e', font: 'Josefin+Slab:wght@400;600&family=Sacramento&family=Josefin+Sans:wght@400;600' }
};

function pasangTema(id) {
    const tema = DAFTAR_TEMA[id];
    const root = document.documentElement;
    Object.assign(root.dataset, { tema: id, mode: tema.mode });
    delete root.dataset.susunan;
    if (tema.susunan) root.dataset.susunan = tema.susunan;
    document.querySelector('meta[name="theme-color"]').content = tema.warna;
    document.getElementById('huruf-tema')?.remove();
    const fonts = document.createElement('link');
    fonts.id = 'huruf-tema';
    fonts.rel = 'stylesheet';
    fonts.href = 'https://fonts.googleapis.com/css2?family=' + tema.font + '&display=swap';
    document.head.append(fonts);
}

// tema.html only needs the list.
if (!('daftarSaja' in document.currentScript.dataset)) {
    const requested = new URLSearchParams(location.search).get('tema');
    pasangTema([requested, TEMA_UTAMA].find(id => Object.keys(DAFTAR_TEMA).includes(id)) || 'ivory-songket');
}
