# Astra Vault Website

[Situs resmi](https://astravaultapp.pages.dev/) · [English](https://astravaultapp.pages.dev/index-en) · [Android](https://github.com/Dywxsh/Private-vault)

Situs Cloudflare Pages ini berisi halaman statis, demo lokal dan satu fungsi untuk menerima laporan diagnostik opsional. Contoh brankas dan Bluetooth hanya memakai media demo.

## Penerbitan melalui GitHub

| Pengaturan Pages | Nilai |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Root directory | Akar repositori, kosong |
| Build command | Kosong |
| Build output directory | `dist` |

Simpan `functions/` dan `maintenance/` di akar repositori. Jangan publikasikan keduanya sebagai aset statis. Produksi memakai binding D1 privat `REPORTS`. Jangan hubungkan basis data produksi ke preview. Fungsi menolak hostname selain `astravaultapp.pages.dev`. Perubahan domain harus mempertimbangkan alamat yang masih dipakai aplikasi lama.

Tinjau preview sebelum menggabungkan branch ke main. Periksa kedua bahasa, halaman kebijakan, demo di ponsel, izin aset dan unduhan. Tanpa JavaScript atau ketika metadata belum lengkap, kedua tombol menuju rilis resmi terbaru di GitHub. Tautan langsung memerlukan aset APK dan SHA-256 dengan nama yang sesuai pada rilis stabil yang sama. Verifikasi isi unduhan dan sertifikat secara terpisah.

## Laporan opsional

Aplikasi mengirim POST JSON ke `/api/crash` setelah persetujuan pengguna. Batas badan permintaan 8 KiB, maksimal 22 baris jejak kode. Layanan menyimpan tujuh bidang terpilih beserta waktu penerimaan dan membulatkan RAM ke kelipatan 512 MiB. Jangan mencatat badan permintaan, header atau baris laporan di log. Perlakukan semua kolom sebagai data dari luar.

Hanya respons 201 dengan header `X-Astra-Report: stored` mengonfirmasi penyimpanan. HEAD memeriksa keberadaan binding tanpa membaca isi tabel. Tidak ada akses baca publik. Batas global 120 kiriman per jam melindungi volume penyimpanan, tetapi tidak menjamin setiap pengguna bisa mengirim saat layanan sibuk.

Jalankan `node --test test/*.test.mjs` dengan Node 24. Pengujian memakai SQLite sementara, jam terkendali dan respons GitHub sintetis. Jangan memakai data pengguna dalam pengujian.

## Retensi D1

Penulisan laporan juga membersihkan baris berusia 30 hari atau lebih. Saat tidak ada kiriman, penghapusan berkala memerlukan Worker terpisah. Merge situs saja tidak mengaktifkannya.

1. Buat konfigurasi lokal dari `maintenance/wrangler.toml.example` di direktori yang sama. Jangan commit konfigurasi lokal, kredensial atau ID basis data. Untuk uji gunakan nama Worker berbeda dan D1 uji kosong. Isi nama dan UUID D1 dengan binding REPORTS. Pertahankan workers_dev dan preview_urls nonaktif.
2. Jalankan `npx wrangler deploy --config maintenance/wrangler.local.toml` untuk Worker uji. Gunakan data sintetis sebelum, pada dan sesudah batas 30 hari. Periksa Cron Events setelah menit ke-17 UTC, termasuk satu siklus tanpa kiriman baru. Pastikan hanya laporan kedaluwarsa yang hilang.
3. Setelah verifikasi dan persetujuan pemilik, cocokkan target dengan binding produksi Pages. Aktifkan Worker produksi terpisah. Batasi akses operator, periksa log dan pantau kegagalan jadwal. Perbarui keterangan status jadwal di kedua halaman privasi hanya setelah terverifikasi.
4. Riwayat pemulihan D1 terpisah dari tabel aktif. Setelah pemulihan, jalankan kembali pembersihan sebelum membuka akses. Verifikasi retensi log, izin akses dan kontak privat sebelum rilis. Jangan memakai GitHub Issues untuk rincian pribadi.

[Binding D1](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases) · [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)

## Atribusi

Perbarui `dist/notices.txt` dan kedua halaman lisensi jika dependensi berubah. Sumber inventaris Android berasal dari tugas prepareNotices dan berkas aset licenses/NOTICE.txt pada versi yang sama. Jangan menyimpulkan hak pakai logo atau ilustrasi dari lisensi kode.

Kredit media tersedia di [sumber demo](https://astravaultapp.pages.dev/#sumber). Dua gambar Little Nemo cocok dengan berkas Wikimedia Commons berdasarkan SHA-256. Gambar Bima Sakti merupakan versi yang diperkecil dari PIA12348 dan video bunga berasal dari contoh MDN yang dikompresi tanpa suara. Simpan bukti asal serta izin pemakaian setiap aset dan tinjau kembali bila materi berubah.
