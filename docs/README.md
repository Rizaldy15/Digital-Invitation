# Undangan digital Maysa & Aldo

Website undangan pernikahan dengan link pribadi untuk setiap tamu, RSVP, kartu masuk QR, dan halaman check-in untuk petugas penerima tamu.

| Bagian | File |
| --- | --- |
| Halaman tamu | `index.html`, `invitation.js`, `script.js`, `style.css`, `photo-layout.css` |
| Tema | `themes.js` (daftar dan pilihan tema), `themes.css` (warna, huruf, dan hiasan tema Bagus dan Sederhana), `istimewa.css` (tema Istimewa), `bingkai.css` dan `latar.js` (tema Bingkai Bunga dan fotonya), `images/tema/`, `images/istimewa/`, `images/bingkai/` |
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

Ada 101 tema: 51 terang dan 50 gelap, dalam tiga grade. Tema utama sekarang Bingkai Bunga.

| Grade | Jumlah | Isinya |
| --- | --- | --- |
| Istimewa | 21 | Foto kain asli, lukisan museum, dan gambar buku kuno. Ada animasi pembuka dan gerakan yang cocok dengan gambarnya. |
| Bagus | 30 | Gambar hiasan di sampul, animasi pembuka, dan efek ringan. |
| Sederhana | 50 | Hiasan tenang tanpa efek bergerak. |

Semuanya bisa dilihat, disaring menurut grade, dicari, dan dicoba di `tema.html` dengan data contoh. Sumber setiap gambar tema Istimewa ada di [SUMBER-GAMBAR.md](SUMBER-GAMBAR.md).

1. Buka `tema.html`, lalu ketuk tema yang disukai untuk mencoba seluruh isinya.
2. Ketuk **Salin kode**, misalnya `zamrud`.
3. Buka `themes.js` dan ganti kode di baris `const TEMA_UTAMA = 'bingkai-bunga';`. Setelah masuk ke `dev`, undangan semua tamu berganti tema.

Untuk tamu tertentu saja, tambahkan `&tema=` dan kode temanya di akhir link tamu itu, misalnya `&tema=zamrud`. Kode yang salah ketik kembali ke tema utama.

Efek setiap tema diatur di barisnya sendiri dalam `themes.js`. `buka` adalah animasi pembuka, misalnya `tirai`, `pintu`, `sobek`, atau `masuk`. `efek` adalah benda yang bergerak, misalnya `mawar`, `kunang`, atau `salju`. Hapus `efek: '…'` untuk mematikannya. Tamu yang mengaktifkan "kurangi gerakan" di HP melihat undangan tanpa efek.

Gambar kecil di galeri tersimpan di `images/sampul/`. Buat ulang dengan `npm run sampul` setelah mengubah tampilan sampul atau foto berdua, atau `npm run sampul -- zamrud` untuk satu tema.

Halaman petugas tidak ikut berganti tema.

## Mengganti foto

- Timpa file di `images/` dengan nama yang sama.
- Tema Bingkai Bunga memakai foto sendiri di `images/bingkai/`:

  | File | Ukuran (piksel) | Tampil di |
  | --- | --- | --- |
  | `foto-utuh.webp`, `foto-utuh-lebar.webp` | 1300 x 2311, 1920 x 1200 | Beranda dan penutup, di HP dan di laptop. Di file HP, pasangan berada di 46% dari kiri dan 46% dari atas; kalau berbeda, ubah `transform-origin` di `bingkai.css` |
  | `foto-berdua.webp`, `foto-berdua-lebar.webp` | 1080 x 1920, 1920 x 1200 | Bagian Acara |
  | `foto-dekat.webp` | 900 x 1306 | Bingkai di sampul |
  | `potret-maysa.webp`, `potret-aldo.webp` | 560 x 793 | Mempelai |
  | `galeri-kucing.webp` | 900 x 1253 | Bingkai besar di galeri |
  | `galeri-selfie.webp`, `galeri-lampu.webp` | lebar 900 | Galeri |
  | `galeri-malam.webp` | 1200 x 800 | Foto lebar di galeri |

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
