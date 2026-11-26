# Lari Lughah

Game lari tiga jalur untuk belajar kosakata Arab dasar. Tema, karakter, dan arena Bazar Senja dibuat untuk proyek ini. Frontend menggunakan JavaScript dan Canvas 2D. Vercel Function menyediakan papan skor menggunakan Neon Postgres.

## Jalankan di komputer

Gunakan Node.js 22 atau yang lebih baru. Dari folder yang berisi `package.json`, jalankan:

```sh
npm ci
npm run dev
```

Buka http://localhost:4173. Untuk menghasilkan file frontend produksi di `dist/`, jalankan `npm run build`.

Gunakan tombol panah di komputer. Di HP, geser di dalam arena atau gunakan tombol di bawahnya. Pindah jalur untuk menghindari rintangan, lompat melewati peti, dan merunduk melewati palang. Pada gerbang kosakata, masuk ke jalur yang memuat padanan Arab yang tepat. Koin menambah 10 poin dan jawaban benar menambah 100 poin. Kecepatan meningkat seiring jarak.

Rekor dan jumlah jawaban benar tersimpan di browser. Setelah kunjungan pertama selesai dan aset tersimpan, permainan dapat dibuka kembali tanpa internet. Papan skor membutuhkan koneksi internet dan Neon aktif. Untuk memasang PWA dari versi HTTPS, gunakan tombol **Pasang aplikasi** ketika tersedia atau menu pemasangan browser.

## Sambungkan Neon dan deploy ke Vercel

1. Buat proyek Neon. Buka **SQL Editor**, pilih database yang akan dipakai, lalu jalankan isi `db/schema.sql`. Ambil connection string dari menu **Connect**.
2. Buat repositori GitHub dan unggah isi folder proyek. Pastikan `package.json` dan `vercel.json` berada di root repositori atau pilih folder proyek sebagai **Root Directory** di Vercel.
3. Di Vercel, impor repositori GitHub melalui **Add New → Project**. Gunakan preset **Other**. Konfigurasi build dan direktori output sudah tercantum di `vercel.json`.
4. Tambahkan `DATABASE_URL` pada pengaturan **Environment Variables** Vercel untuk lingkungan yang akan digunakan, lalu deploy. Jika environment variable ditambahkan setelah deployment pertama, lakukan redeploy.
5. Buka tab **Peringkat** di game dan kirim satu skor setelah bermain. Pastikan skor muncul di daftar. Jalur API `/api/leaderboard` mengembalikan daftar hingga 10 skor tertinggi.

Untuk koneksi Neon saat menjalankan lokal, salin `.env.example` menjadi `.env.local`, lalu isi `DATABASE_URL` dengan connection string database pengembangan. File `.env.local` dikecualikan dari Git. Simpan connection string di server dan hindari mengunggahnya ke repositori.

### Cakupan versi ini

Papan skor menerima nama panggilan dan skor dari browser. API memvalidasi format dan menyimpan satu skor per ID permainan. Skor dikirim oleh klien dan belum diverifikasi terhadap jalannya permainan. Rekor lokal serta latihan kosakata berjalan tanpa konfigurasi database.

Rujukan konfigurasi: [Vercel dan GitHub](https://vercel.com/docs/git/vercel-for-github), [Vercel Functions](https://vercel.com/docs/functions/runtimes/node-js), [Neon serverless driver](https://neon.com/docs/serverless/serverless-driver).
