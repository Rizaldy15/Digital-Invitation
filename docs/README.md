# Undangan digital Nadia & Aldy

Website undangan pernikahan dengan link pribadi untuk setiap tamu, RSVP, kartu masuk QR, dan halaman check-in untuk petugas penerima tamu.

| Bagian | File |
| --- | --- |
| Halaman tamu | `index.html`, `invitation.js`, `script.js`, `style.css`, `photo-layout.css` |
| Tema | `themes.js` (daftar dan pilihan tema), `themes.css` (warna, huruf, dan hiasan), `images/tema/` |
| Galeri tema | `tema.html`, `tema.js`, `tema.css` |
| Halaman petugas | `staff.html`, `staff.js`, `staff.css` |
| Sambungan ke Google | `invitation-api.js`, `rsvp-config.js` (alamat Apps Script) |
| Server dan data tamu | `apps-script/`, ditempel ke spreadsheet. Panduannya di [apps-script.md](apps-script.md) |

## Menerbitkan perubahan

- Website menampilkan isi branch `dev`. Perubahan yang masuk ke `dev` tayang dalam beberapa menit.
- Isi `apps-script/` tidak ikut tayang. Setiap perubahan di sana harus ditempel dan diterbitkan lewat editor Apps Script.

## Data pribadi

Repo dan website ini bisa dibaca siapa saja. Jangan menulis nomor rekening, nama orang tua, tanggal, jam, atau lokasi acara di file mana pun di sini. Semuanya dibaca dari spreadsheet dan hanya dikirim ke tamu yang memakai link pribadi yang aktif. Foto di `images/` tetap bisa dilihat siapa saja yang tahu alamatnya.

## Memilih tema

Ada 24 tema: 12 terang dan 12 gelap. Semuanya bisa dilihat dan dicoba di `tema.html` dengan data contoh.

- **Untuk semua tamu:** ganti kode di baris `const TEMA_UTAMA = 'ivory-songket';` pada `themes.js`. Kode setiap tema bisa disalin dari galeri.
- **Untuk tamu tertentu:** tambahkan `&tema=` dan kode temanya di akhir link tamu itu, misalnya `&tema=zamrud`. Kode yang salah ketik kembali ke tema utama.

Halaman petugas tidak ikut berganti tema.

## Mengganti foto

- Timpa file di `images/` dengan nama yang sama.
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
