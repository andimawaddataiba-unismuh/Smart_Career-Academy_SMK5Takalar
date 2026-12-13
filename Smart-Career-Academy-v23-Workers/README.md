# Smart Career Academy v2.3 — Cloudflare Workers
Andi Ayu Pati Angganita · SMKN 5 Takalar

## Upload melalui dashboard (Git)
1. Ekstrak ZIP. Upload ISI folder ke repository GitHub private baru milik guru/sekolah. File wrangler.json, package.json, public dan src harus langsung di root repository. Jangan upload ZIP sebagai satu file.
2. Cloudflare > Workers & Pages > Create application > From Git repository > GitHub. Pilih repo dan branch main. Beri izin hanya pada repo ini.
3. Worker name: andi-ayu-pati-angganita (sesuaikan juga wrangler.json jika memilih nama lain). Root directory: root repo (kosong atau .). Build command: kosong. Deploy command: npx --yes wrangler@4.173.1 deploy. Jangan pilih Upload your static files.
4. Wrangler mendukung automatic provisioning D1 (sejak 4.45). Konfigurasi DB tanpa ID dimaksudkan untuk membuat resource saat deploy. Jika provisioning gagal karena izin atau fitur akun, buat D1 melalui dashboard, salin database ID lalu isi database_name dan database_id pada entri d1_databases di wrangler.json dan deploy ulang. Jangan membuat database baru bila sudah ada data yang diperlukan.

## Alternatif Windows tanpa Git
Install Node.js LTS jika belum ada. Ekstrak ZIP, buka folder, klik dua kali DEPLOY-WINDOWS.bat. Login dan setujui izin pada browser. Ikuti pesan terminal. File ini menjalankan Wrangler login dan deploy, bukan upload statis. Tidak mengatur secret secara otomatis.

## Sekali saja: pengaturan admin
Buka Worker yang baru -> Settings -> Variables and Secrets. Tambahkan ADMIN_PASSWORD (Secret, 12–128 karakter, pilihan guru) dan AUTH_PEPPER (Secret, nilai acak minimal 32 karakter, berbeda dari password). Jangan commit secret ke GitHub. ADMIN_USERNAME=guru dan ADMIN_NAME sudah di wrangler.json. Pastikan binding DB mengarah ke D1 dan ASSETS tersedia. Deploy perubahan konfigurasi jika dashboard meminta.
Buka URL Worker sebenarnya + /ping: diharapkan JSON ok:true, version:2.3-workers. Buka /healthz untuk membuat tabel dan admin, diharapkan {"ok":true}. Login melalui /login menggunakan guru dan password pilihan guru. Setelah berhasil, hapus ADMIN_PASSWORD dari secret; pertahankan AUTH_PEPPER dan simpan cadangannya secara aman. Jangan rotasi pepper tanpa migrasi hash. Jangan mengatur ulang secret yang sudah digunakan akun lama.

## Serah terima
Guru mengelola materi, kuis, kelas, akun, nilai, dan penerbitan sertifikat termasuk logo dan tanda tangan dari /admin dan /studio. Sandi asli tidak bisa dibaca; admin membuat/reset sandi sementara. Akun Cloudflare, database D1, repo, recovery dan backup harus dimiliki guru/sekolah. Hapus deployment statis percobaan setelah Worker baru berhasil diuji; jangan bagikan data siswa. Paket tidak memigrasikan data Neon lama. Backup D1 lengkap tetap diperlukan. Perubahan desain/fitur baru membutuhkan pengembang. Penggunaan resmi sekolah memerlukan pengujian dan persetujuan privasi.

## Status
Paket berasal dari v2.2 Pages Fix. Backend dipindah ke src/worker.mjs, frontend ke public, asset binding ASSETS dan run_worker_first:true melindungi routing halaman admin, html_handling:none dengan path /index.html eksplisit. Uji sintaks Node dan uji API adapter SQLite-D1 lulus. Belum diuji deploy remote Cloudflare, batas CPU paket gratis, provisioning sebenarnya atau browser produksi. Jangan menganggap aplikasi siap untuk data siswa asli sebelum pengujian end-to-end. Fitur dan batasan v2.2 tetap berlaku.

Dokumentasi: https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/ ; https://developers.cloudflare.com/workers/wrangler/configuration/#automatic-provisioning
