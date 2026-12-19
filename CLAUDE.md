# Aturan Kerja Proyek Promoin

File ini dibaca otomatis di setiap sesi. Ikuti aturan di bawah setiap kali melanjutkan proyek.

## Sumber kebenaran

Urutan prioritas kalau ada yang bertentangan:

1. `promoin-backend/docs/PRD.md`: kebutuhan produk (FR-xx, US-xx).
2. `promoin-backend/README.md`: arsitektur, endpoint, struktur folder.
3. `promoin-backend/prisma/schema.prisma`: model data.
4. `BACKLOG.md`: urutan fitur, status, dan keputusan yang sudah diambil.

Struktur root:

- `promoin-backend/`: API (Express + Prisma), dengan `src/`, `prisma/`, `tests/` sendiri.
- `promoin-frontend/`: web (React + Vite), dengan `src/` sendiri.
- `docker-compose.yml`: hanya database Postgres lokal (service `db`, port 5433).
- `BACKLOG.md`, `CLAUDE.md`.

Jangan membuat `src/`, `prisma/`, atau `package.json` di root. Percobaan awal di root sudah dihapus pada 2026-12-19 (masih ada di riwayat git).

## Alur kerja per fitur

Kerjakan **satu fitur sampai selesai** sebelum pindah ke fitur berikutnya.

1. Buka `BACKLOG.md` dan ambil fitur teratas yang berstatus `TODO`.
2. **Baca ulang** bagian README dan PRD yang berhubungan dengan fitur itu (FR, US, endpoint, model).
3. Ubah statusnya menjadi `IN PROGRESS`.
4. Kerjakan backend dulu, lalu frontend.
5. Verifikasi (wajib, semua harus lolos):
   - `npm run typecheck` di backend dan frontend.
   - `npm test` di backend.
   - Panggil setiap endpoint baru dengan `curl` ke server yang sedang jalan, termasuk kasus gagal (400/401/403/404/409).
   - `npm run build` di frontend, lalu cek halamannya di browser jika memungkinkan.
6. Ubah statusnya menjadi `DONE` dan isi catatan singkat (apa yang dibuat, keputusan yang diambil).
7. Kembali ke langkah 1.

## Kalau bingung

- Jangan menebak aturan bisnis. Kalau PRD/README tidak menjawab atau saling bertentangan, tulis pertanyaannya di bagian **Pertanyaan terbuka** di `BACKLOG.md`, lalu tanyakan ke user.
- Selama menunggu jawaban, boleh lanjut ke fitur lain yang tidak bergantung pada jawaban itu. Tandai fitur yang tertunda dengan status `BLOCKED`.
- Keputusan teknis kecil (nama variabel, library kecil) boleh diambil sendiri; catat di bagian **Keputusan** di `BACKLOG.md`.
- Keputusan desain yang belum ditentukan di bagian Desain di bawah: tanyakan ke user.

## Konvensi backend (`promoin-backend/`)

- TypeScript ESM, Express 5, Prisma 7 (`prisma-client` + `@prisma/adapter-pg`), dijalankan dengan `tsx`.
- Alur request: `*.routes.ts` → `*.controller.ts` → `*.service.ts` → `*.repository.ts`.
  - routes: URL, method, middleware saja.
  - controller: validasi input dengan zod, panggil service, kirim response.
  - service: aturan bisnis; tidak menyentuh `req`/`res`.
  - repository: satu-satunya tempat yang memanggil Prisma.
- Response: `{ data }`, list ber-halaman `{ data, meta: { page, limit, total, totalPages } }`, error `{ message, details }`.
- Status HTTP: 200, 201, 204, 400, 401, 403, 404, 409, 501.
- Data milik user hanya lewat `/me/...` dan selalu memakai id dari token (cegah IDOR). Milik orang lain → 404.
- Promo publik hanya yang `PUBLISHED` dan `endsAt` belum lewat. `DRAFT` tidak pernah tampil ke publik.
- Harga dalam rupiah bulat (`Int`). Perhitungan harga dengan kode biasa, bukan AI.
- Jangan commit `.env`. Jangan commit atau push tanpa diminta user.

## Konvensi frontend (`promoin-frontend/`)

- React + Vite + TypeScript, React Router. CSS biasa dengan CSS variables (tanpa framework UI).
- Semua panggilan API lewat satu modul `src/api/`.
- Responsif: desktop 1280 px dan HP 390 px.

## Desain

Dari PRD bagian "Halaman & alur pengguna" dan "Kebutuhan non-fungsional":

- Gaya minimalis tapi tidak polos, dengan **efek kaca (glass)**: latar gradasi lembut + kartu semi transparan dengan `backdrop-filter: blur`.
- Font **Plus Jakarta Sans**. Ikon garis sederhana.
- Warna kode jenis promo: **sage**, **kuning**, **pink**, **oranye**.
- Semua tombol lonceng berwarna **oranye**. Titik **hijau** di lonceng navbar = ada notifikasi belum dibaca.
- Tombol minimal 44 px, kontras teks minimal 4,5:1, ada state fokus yang terlihat.
