# Katalog privat melalui Service Binding

Paket Worker menjalankan SvelteKit SSR dan modul katalog Rust/WASM. Paket memakai data contoh asli tanpa mengubah Convex. Biarkan PORTAL_CONVEX_URL, PORTAL_ADMIN_ENABLED dan RUST_API_URL kosong. Menetapkan URL Convex saja sudah mengaktifkan pembacaan katalog dan pengaturan. Admin serta sumber CMS aktif memerlukan pengujian otorisasi dan tenant tersendiri.

## Reproduksi lokal

Gunakan Node 24, Bun sesuai lockfile dan Rust dengan target wasm32-unknown-unknown. Dari svelte-rust-candidate jalankan langkah berikut. Lewati build jika sudah memulihkan paket teruji sesuai manifes.

```sh
bun install --frozen-lockfile --ignore-scripts
node scripts/build-worker.mjs
node tests/validate-caller.mjs
node tests/private-binding.mjs
```

PORTAL_BUILD dapat menunjuk ke direktori hasil ekstraksi yang memuat worker.config.json, assets dan bundle. Isi EXPECTED_WORKER_SHA256 dengan digest dari tanda terima untuk mengunci paket tersebut. Nilai bawaan versi SvelteKit bersumber dari waktu build. Hitung digest baru untuk keluaran build baru dan verifikasi ulang sebelum promosi.

Dua Worker berjalan di workerd melalui Miniflare dengan pengikatan layanan HTTP. Hanya pemanggil sementara yang memiliki listener loopback. Setiap proses mendapat nonce uji baru. Hanya lima rute GET yang diizinkan. Permintaan baru memakai host tetap dan tidak meneruskan kuki, otorisasi, query atau nonce. Pengujian menolak akses keluar dan gagal bila terjadi panggilan jaringan ke backend. Hasil waktu adalah durasi lokal dari sisi klien.

## Gerbang tahap Cloudflare

1. Cocokkan akun pemilik, paket Workers Paid yang aktif, ruang kuota dan izin autentikasi pada integrasi resmi. Pastikan nama layanan khusus belum dipakai. Jangan menyimpan token di Git atau pada laporan.
2. Cocokkan SHA bundle, modul, dan artefak dengan tanda terima. Verifikasi hasil build dan variabel yang diwariskan di penyedia. Hanya ASSETS yang diizinkan. Pastikan workers.dev, Preview URLs, domain, rute publik, pemicu, dan koneksi data produksi tetap nonaktif.
3. Setelah semua gerbang lolos, tahap jarak jauh memakai Worker terpisah bernama templates-portal-stage tanpa rute. Jalankan pemanggil ini hanya sebagai proses pengembangan lokal terautentikasi yang diikat ke 127.0.0.1. Jangan menerbitkan pemanggil. Berikan NONCE acak sekali pakai melalui lingkungan lokal proses, tanpa mencetak nilainya. Jika lingkungan tidak menyediakannya, permintaan gagal tertutup.
4. Hanya nilai CONNECT_PRIVATE_STAGE yang persis sama dengan nama layanan tahap mengizinkan dev.remote pada satu pengikatan. Opsi global dev --remote, URL versi publik dan Access tingkat akun tidak dibutuhkan. Periksa akses anonim, rute privat, kesehatan, aset dan katalog, lalu ukur CPU penyedia dan anggaran sebelum mempromosikan apa pun. Hentikan jika nama atau akun berbeda.
5. Tutup pemanggil, buang nonce dan biarkan layanan tanpa rute jika pengujian gagal. Untuk pemulihan produksi, cadangkan konfigurasi DNS dan ID versi sebelumnya, kembalikan versi atau rekaman persis sebelum perubahan, lalu periksa HTTPS dari luar. Titik asal yang masih dijeda tidak memulihkan ketersediaan. Pertahankan jalur pemulihan yang terbukti sehat.

Opsi Deploy with Vercel pada repo template lama tetap milik pengguna akhir. Integrasi Cloudflare untuk pemilik portal tidak mengubah kemampuan deploy tiap template. Verifikasi URL repo, perintah build, variabel milik pengguna akhir dan kompatibilitas runtime sebelum menampilkan tombol baru. Jangan menyalin kredensial pemilik ke proyek hasil clone.
