# Undangan digital Nadia & Aldy

Website undangan pernikahan dengan link pribadi untuk setiap tamu, RSVP, kartu masuk QR, dan halaman check-in untuk petugas penerima tamu.

| Bagian | File |
| --- | --- |
| Halaman tamu | `index.html`, `invitation.js`, `script.js`, `style.css`, `photo-layout.css` |
| Tema | `themes.js` (daftar dan pilihan tema), `themes.css` (aturan bersama dan Ivory Songket), `bingkai.css` (Bingkai Bunga), `koleksi.css` (12 tema lain), `latar.js` (foto setiap bab), `images/bingkai/`, `images/koleksi/` |
| Efek | `effects.js` (kelopak jatuh, kunang-kunang, dan lainnya), `effects.css` (animasi pembuka) |
| Galeri tema | `tema.html`, `tema.js`, `tema.css`, `images/sampul/` |
| Halaman petugas | `staff.html`, `staff.js`, `staff.css` |
| Sambungan ke Google | `invitation-api.js`, `rsvp-config.js` (alamat Apps Script) |
| Server dan data tamu | `apps-script/`, ditempel ke spreadsheet. Panduannya di [apps-script.md](apps-script.md) |

## Menerbitkan perubahan

- Website menampilkan isi branch `dev`. Perubahan yang masuk ke `dev` tayang dalam beberapa menit.
- Isi `apps-script/` tidak ikut tayang. Setiap perubahan di sana harus ditempel dan diterbitkan lewat editor Apps Script.

## Data pribadi

Repo dan website ini bisa dibaca siapa saja. Jangan menulis nomor rekening, nama orang tua, tanggal, jam, atau lokasi acara di file mana pun di sini. Semuanya dibaca dari spreadsheet dan hanya dikirim ke tamu yang memakai link pribadi yang aktif. Foto di `images/` tetap bisa dilihat siapa saja yang tahu alamatnya.

## Memilih tema

Ada 14 tema. Tema utama sekarang Bingkai Bunga.

| Kode | Tampilan | Mode |
| --- | --- | --- |
| `bingkai-bunga` | Foto kalian dalam bingkai emas ukir, dikelilingi bunga merah marun | Terang |
| `ivory-songket` | Dua lembar songket Palembang asli di atas kertas gading | Terang |
| `tirai-beludru` | Foto dalam bingkai oval emas, di balik tirai beludru merah marun | Gelap |
| `kebun-istana` | Bingkai emas bermahkota dengan mawar merah muda di atas krem persik | Terang |
| `sampul-majalah` | Foto hitam putih sepenuh layar seperti sampul majalah | Terang |
| `layar-perak` | Foto kalian di pita film, seperti judul film bioskop | Gelap |
| `nampan-perak` | Cetakan foto dan mawar putih di atas nampan perak antik | Gelap |
| `pos-udara` | Surat dengan foto polaroid, prangko cendrawasih, dan cap pos | Terang |
| `gerbang-malam` | Gerbang emas bergaya art deco di malam biru tua | Gelap |
| `burung-biru` | Pohon dan burung biru dari kertas dinding berumur dua ratus tahun | Terang |
| `pita-stroberi` | Merah muda stroberi dan hijau matcha dengan pita berumbai | Terang |
| `danau-kabut` | Danau biru pucat, jembatan tua, dan mawar putih | Terang |
| `sekar-jawa` | Gerbang lengkung di atas batik buketan pesisir | Terang |
| `taman-rahasia` | Lukisan taman tua yang rimbun, bingkai emas tergantung di tengahnya | Gelap |

Semuanya bisa dilihat, disaring, dicari, dan dicoba di `tema.html` dengan data contoh. Sumber setiap gambar hiasan ada di [SUMBER-GAMBAR.md](SUMBER-GAMBAR.md).

1. Buka `tema.html`, lalu ketuk tema yang disukai untuk mencoba seluruh isinya.
2. Ketuk **Salin kode**, misalnya `ivory-songket`.
3. Buka `themes.js` dan ganti kode di baris `const TEMA_UTAMA = 'bingkai-bunga';`. Setelah masuk ke `dev`, undangan semua tamu berganti tema.

Untuk tamu tertentu saja, tambahkan `&tema=` dan kode temanya di akhir link tamu itu, misalnya `&tema=ivory-songket`. Kode yang salah ketik kembali ke tema utama.

Efek setiap tema diatur di barisnya sendiri dalam `themes.js`. `buka` adalah animasi pembuka, yaitu `lewat` (khusus Bingkai Bunga), `panggung` (khusus Tirai Beludru), `gerbang`, `lingkar`, `masuk`, atau `sapu`. `efek` adalah benda yang bergerak, yaitu `mawar`, `sakura`, `melati`, `kunang`, `bintang`, atau `emas`. Hapus `efek: '…'` untuk mematikannya. Tamu yang mengaktifkan "kurangi gerakan" di HP melihat undangan tanpa efek.

Gambar kecil di galeri tersimpan di `images/sampul/`. Buat ulang dengan `npm run sampul` setelah mengubah tampilan sampul atau foto berdua, atau `npm run sampul -- pos-udara` untuk satu tema.

Halaman petugas tidak ikut berganti tema.

## Mengganti foto

- Ivory Songket memakai foto di `images/`. Timpa file di sana dengan nama yang sama.
- Semua tema lain memakai foto di `images/bingkai/`:

  | File | Ukuran (piksel) | Tampil di |
  | --- | --- | --- |
  | `foto-utuh.webp`, `foto-utuh-lebar.webp` | 1300 x 2311, 1920 x 1200 | Penutup, sampul Sampul Majalah, dan beranda Bingkai Bunga, di HP dan di laptop. Di file HP, wajah berada di 45% dari kiri dan 17% dari atas |
  | `foto-berdua.webp`, `foto-berdua-lebar.webp` | 1080 x 1920, 1920 x 1200 | Halaman pertama setelah sampul, dan bagian Acara di Bingkai Bunga |
  | `foto-dekat.webp` | 900 x 1306 | Foto di sampul |
  | `potret-nadia.webp`, `potret-aldy.webp` | 560 x 793 | Mempelai |
  | `galeri-kucing.webp` | 900 x 1253 | Foto besar di galeri |
  | `galeri-selfie.webp`, `galeri-nadia.webp`, `galeri-malam.webp` | lebar 900 | Galeri. `galeri-selfie` dan `galeri-nadia` juga ada di sampul Layar Perak, `galeri-selfie` di sampul Nampan Perak |

- Lebar 1080 piksel sudah cukup, dan ukurannya harus di bawah 500 KB. Foto langsung dari HP bisa lebih dari 10 MB dan kadang menyimpan video pendek di dalamnya. Perkecil dulu, misalnya di <https://squoosh.app>.
- `images/preview.jpg` (1200 x 630 piksel) adalah gambar yang muncul saat link dibagikan di WhatsApp.

## Menjalankan di komputer

Perlu [Node.js](https://nodejs.org) versi 22 atau lebih baru.

```sh
npm run dev   # melihat halaman di http://127.0.0.1:5173
npm test      # menguji server dan data yang boleh tampil
```

Halaman di komputer sendiri tidak bisa membuka data tamu, karena Apps Script hanya menjawab website resmi. Untuk menguji alur lengkap memakai tamu contoh:

```sh
npm install
npx playwright install chromium
npm run test:ui
```

Tes itu juga menyimpan contoh tampilan HP di `tests/guest-mobile.png` dan `tests/staff-mobile.png`. GitHub menjalankan semua tes secara otomatis pada setiap pull request dan setiap perubahan di `dev`.
