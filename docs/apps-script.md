# Spreadsheet dan Apps Script

Spreadsheet menyimpan daftar tamu, detail acara, rekening, dan RSVP. Apps Script membacanya untuk website. Spreadsheet harus tetap pribadi: di menu Bagikan, akses umum harus "Dibatasi".

## Memperbarui ke versi terbaru

1. Di spreadsheet, buka **Ekstensi > Apps Script**.
2. Di bagian `CONFIG` paling atas, catat nilai `sources` milik Anda.
3. Ganti seluruh isi `Code.gs` dengan [apps-script/Code.gs](../apps-script/Code.gs), tulis kembali nilai `sources` tadi, lalu simpan. Lakukan hal yang sama untuk [Bridge.html](../apps-script/Bridge.html) bila file itu berubah.
4. Muat ulang spreadsheet, lalu pilih menu **Undangan Aman > 1. Siapkan tab**. Tab yang belum ada akan dibuat, isi tab lama tidak berubah.
5. Isi tab yang baru, lalu pilih **3. Periksa kesiapan**.
6. Kembali ke editor Apps Script: **Deploy > Manage deployments**, pilih yang aktif, klik **Edit** (ikon pensil), pilih **New version** pada bagian Version, lalu **Deploy**.

Jangan memakai "New deployment" untuk pembaruan. Alamatnya akan berbeda dari yang tertulis di `rsvp-config.js`, sehingga website tetap memakai versi lama.

## Tab yang diisi sendiri

| Tab | Isi |
| --- | --- |
| Tab daftar tamu | Nama tab bebas, asalkan sama dengan `sources` di `CONFIG`. Harus punya kolom `Nama`. |
| `Event` | Satu baris. Tanggal seperti `2027-11-06`, jam seperti `09:30`. `Selesai Akad` dan `Embed Maps` boleh kosong. |
| `Undangan_Rekening` | Satu baris per rekening: bank, nomor, atas nama. Bila kosong, bagian Tanda Kasih tidak tampil. |
| `Undangan_Orang_Tua` | Satu baris berisi nama orang tua, tanpa "Bapak" atau "Ibu". Nama yang kosong tidak tampil. |

Menu **3. Periksa kesiapan** menunjukkan apa yang akan dilihat tamu, dan menyebut isian yang masih salah.

## Tamu, ucapan, dan petugas

- **Menambah atau mengganti nama tamu:** ubah tab daftar tamu, lalu pilih **2. Sinkronkan nama tamu**. Link pribadi muncul di tab `Invitations`, kolom `Link Undangan`. Link tamu lama tidak berubah. Tamu yang dihapus dari daftar tidak bisa lagi membuka undangan.
- **Mengganti link yang bocor atau rusak:** di tab `Invitations`, kosongkan `Token Undangan` milik tamu itu, lalu pilih **2. Sinkronkan nama tamu**. Link lama langsung mati, dan link penggantinya muncul di baris yang sama. Untuk QR, kosongkan `Token QR`.
- **Menampilkan ucapan:** di tab `RSVP_Secure`, ubah `Status Tampil` dari `MENUNGGU` menjadi `TAMPIL`. Hanya ucapan dengan `Izin Publikasi` TRUE yang tampil.
- **Memberi akses petugas:** pilih **Buat akses petugas**, lalu masukkan kodenya di halaman `staff.html` pada HP petugas. Kode berlaku 24 jam dan sekali pakai. Setelah aktif, HP itu bisa dipakai selama 36 jam, jadi aktivasi bisa dilakukan sehari sebelum acara. Pakai HP yang hanya masuk ke satu akun Google, karena dengan beberapa akun setiap pemindaian bisa tertunda sekitar 10 detik.
- **Mencabut akses:** ubah kolom `Aktif` menjadi FALSE di tab `Staff` atau `Invitations`.

## Menyiapkan dari awal

1. Buat spreadsheet dengan tab daftar tamu, lalu buka **Ekstensi > Apps Script**.
2. Tempel `Code.gs`. Tambahkan file HTML bernama `Bridge` dan tempel isi `Bridge.html`.
3. Isi `CONFIG`: ID spreadsheet (bagian antara `/d/` dan `/edit` pada alamatnya), alamat website, serta nama tab dan kolom daftar tamu.
4. Buka **Project Settings**. Di bagian **Script Properties**, klik **Add script property**. Isi `TOKEN_SECRET` sebagai Property, dan hasil perintah di bawah (64 karakter acak dari 0-9 dan a-f) sebagai Value. Jangan membagikannya kepada siapa pun.

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

5. Muat ulang spreadsheet. Jalankan menu 1, isi tab di atas, lalu jalankan menu 2 dan 3. Google akan meminta izin saat menu pertama kali dipakai.
6. Di editor Apps Script, pilih **Deploy > New deployment**, jenis **Web app**. Jalankan sebagai diri Anda sendiri dan beri akses kepada siapa saja (Anyone), supaya tamu tidak perlu login Google.
7. Salin alamat yang berakhiran `/exec` ke `rsvp-config.js`.
