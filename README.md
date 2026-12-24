# Astra Vault Website

[Situs resmi Astra Vault](https://astravaultapp.pages.dev/) · [English](https://astravaultapp.pages.dev/index-en)

Source website statis Astra Vault untuk deployment otomatis melalui GitHub dan Cloudflare Pages.

## Struktur

- `dist/` — direktori publik website. `index.html` berada di dalamnya.
- `README.md` — panduan deployment dan pemeliharaan.

## Cloudflare Pages melalui GitHub

Hubungkan repository ini melalui **Workers & Pages → Create → Pages → Connect to Git**.

Gunakan konfigurasi berikut:

| Pengaturan | Nilai |
|---|---|
| Production branch | `main` |
| Framework preset | `None` |
| Root directory | kosong (`/`) |
| Build command | kosong |
| Build output directory | `dist` |

Tidak diperlukan instalasi paket atau perintah build. Cloudflare menerbitkan isi `dist/` secara langsung.

Setelah deployment, uji halaman Indonesia dan Inggris, FAQ, keamanan, privasi, ketentuan, lisensi, gambar, video, komik, demo, dan unduhan APK.

## Pembaruan website

Edit file di `dist/`, lalu commit dan push ke branch `main`. Cloudflare Pages akan membuat deployment baru secara otomatis. Pull request ke `main` dapat digunakan untuk memeriksa perubahan sebelum diterbitkan.

## Pemeliharaan

- Simpan arsip ekspor asli di lokasi cadangan terpisah.
- Jangan menghapus hosting lama sampai deployment baru dan semua tautan telah diuji.
- Perbarui tautan APK hanya setelah rilis Android yang baru tersedia.
- Periksa tautan internal, aset media, metadata berbagi, dan tampilan seluler setelah perubahan.

## Batas fitur

Website ini merupakan website statis. Demo brankas dan demo Bluetooth adalah simulasi di browser, bukan penyimpanan brankas atau transfer Bluetooth sungguhan. Informasi rilis dan tautan APK bergantung pada layanan GitHub publik.
