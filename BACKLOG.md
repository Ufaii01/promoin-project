# Backlog Promoin

Aturan kerjanya ada di `CLAUDE.md`. Status: `TODO`, `IN PROGRESS`, `BLOCKED`, `DONE`.

Setiap fitur adalah potongan utuh: backend (endpoint) + frontend (halaman) + verifikasi.

## Fase 1: MVP

| # | Fitur | Isi | Acuan PRD | Status |
| --- | --- | --- | --- | --- |
| 1 | Setup proyek | Backend: package, tsconfig, Prisma config, migrasi, seed, struktur `common/`, `GET /health`, `GET /health/db`. Frontend: scaffold Vite, design system kaca, layout + navbar | Milestone 1 | DONE |
| 2 | Katalog & Beranda | `GET /categories`, `GET /payment-methods`, `GET /promos` (filter, urutkan, cari, halaman). Halaman Beranda | FR-01–05, US-01 | DONE |
| 3 | Detail promo | `GET /promos/:id`. Halaman Detail (syarat, hari & jam, metode bayar, cabang, sumber, hitung mundur) | FR-06–07, US-03 | DONE |
| 4 | Halaman brand | `GET /brands/:slug`, `GET /brands/:slug/promos?status=active\|history`. Halaman Brand | FR-08 | DONE |
| 5 | Akun | `POST /auth/register`, `/auth/login`, `/auth/google`, `GET /me`, `requireAuth`, `requireAdmin`. Halaman Masuk / Daftar, status login di navbar | FR-12, US-13, US-14 | DONE |
| 6 | Simpan & Kalender | `GET/POST/DELETE /me/saved-promos`, `GET /me/calendar?month=`. Tombol lonceng di kartu & detail, halaman Kalender | FR-13–14, US-05 | DONE |
| 7 | Lonceng brand | `GET/POST/DELETE /me/brand-reminders`. Tombol lonceng di halaman brand | FR-15 | DONE |
| 8 | Bandingkan | `POST /promos/compare`. Centang Bandingkan di kartu, bar Bandingkan, halaman Bandingkan | FR-10–11, US-04 | DONE |
| 9 | Admin: brand, cabang, promo | CRUD promo + metode bayar + cabang, ubah status, tambah/ubah brand & cabang. Halaman admin | FR-23–25 | DONE |
| 10 | Notifikasi | `GET /me/notifications`, unread-count, read, read-all. Notifikasi `NEW_PROMO` saat promo terbit (+ simpan otomatis `BRAND_REMINDER`). Halaman Notifikasi, titik hijau di navbar | FR-16, FR-18–20, US-06–07 | DONE |
| 11 | Vote | `PUT /promos/:id/vote`, rekap vote di detail | FR-09, FR-21 | DONE |
| 12 | Laporan | `POST /promos/:id/reports`, `GET /admin/reports`, `GET /admin/reports/:id`, `POST /admin/reports/:id/resolve`. Modal Laporkan, halaman admin Laporan & Detail laporan | FR-22, FR-26, FR-32–37, US-08, US-10–12 | DONE |
| 13 | Admin: Tinjauan AI | `GET /admin/review`. Halaman Tinjauan AI (Terbitkan / Simpan draf / Tolak) | FR-31, US-09 | DONE |
| 14 | Email & proses terjadwal | Layanan email, email langsung untuk notifikasi penting, job `node-cron` (hampir berakhir, mulai, berakhir, ringkasan harian) | FR-17, FR-38 | DONE |
| 15 | Kualitas | Rapikan validasi, tes tambahan, cek performa `GET /promos`, cek aksesibilitas FE | Kebutuhan non-fungsional | DONE |

## Catatan per fitur

### 1. Setup proyek (DONE)

- Backend: `promoin-backend/` dengan Express 5, Prisma 7, zod, error handler (`{ message, details }`, ZodError → 400, P2002 → 409, P2025 → 404), helper pagination, validasi `.env` (`src/lib/env.ts`).
- Semua endpoint dari README sudah terdaftar di `src/routes.ts` dan membalas **501** sampai fiturnya dibuat. Setiap fitur memindahkan barisnya dari daftar `pending` ke modul sendiri.
- Migrasi `init`, seed (`npm run db:seed`): 5 kategori, 10 metode bayar, 7 brand fiktif + cabang, 13 promo (termasuk 1 DRAFT, 1 ARCHIVED, 1 sudah berakhir, 1 belum mulai), akun `admin@promoin.local` dan `user@promoin.local` / `user12345`.
- Tes: vitest + supertest, memakai database `promoin_test` yang di-migrate dan di-seed ulang setiap `npm test`.
- Frontend: `promoin-frontend/` dengan Vite + React Router, design system kaca di `src/styles/global.css`, navbar (desktop) + tab bar bawah (HP), klien API di `src/api/client.ts`.

### 2. Katalog & Beranda (DONE)

- `GET /categories`, `GET /payment-methods`, `GET /promos`. Filter `category` dan `paymentMethod` (slug, boleh dipisah koma), `type`, `validOn` (`YYYY-MM-DD` atau `today`, WIB, memperhatikan `validDays`), `q` (judul, headline, nama brand), `sort=newest|ending|discount`.
- Kartu promo membawa `savingsPercent` (persen hemat 1 orang, `src/common/domain/pricing.ts`). Urutan `discount` **memakai usulan Q3 sementara** sampai dijawab.
- Beranda: hero + pencarian, 4 kotak jenis promo, chip kategori, filter metode bayar / berlaku / urutkan, section "Segera berakhir", daftar dengan "Muat lebih banyak". Semua filter tersimpan di URL.
- Tanya AI ditampilkan sebagai "segera hadir" (Fase 3).
- 19 tes baru (total 24). Dicek di browser pada 1280 px dan 390 px.

### 3. Detail promo (DONE)

- `GET /promos/:id`: hanya `PUBLISHED`. Promo yang sudah lewat `endsAt` tetap bisa dibuka (`isEnded: true`) karena muncul di riwayat brand. `DRAFT`, `ARCHIVED`, `REMOVED` → 404. Cabang: semua cabang brand jika `allBranches`, selain itu cabang yang dipilih.
- Halaman Detail: hitung mundur (ke `endsAt`, atau ke `startsAt` jika belum mulai), harga, syarat & pengecualian, hari & jam berlaku, layanan, metode bayar, cabang + tautan peta, sumber + "terakhir dicek", tombol Cek brand dan Lihat posting asli.
- Pesan validasi zod sekarang otomatis berbahasa Indonesia (`src/lib/zod-locale.ts`).
- "Promo yang bisa digabung" diganti **"Promo lain dari [brand]"** (Q5): maksimal 4 promo aktif lain dari brand yang sama, memakai `GET /brands/:slug/promos`, tombol "Lihat semua" jika lebih banyak. Kalkulator "hitung harga" (Q6) dibuat bersama fitur 8. Embed Instagram diganti tombol "Lihat posting asli" supaya halaman tidak memuat skrip pihak ketiga.
- Tombol simpan, vote, dan laporkan ditambahkan di fitur 6, 11, dan 12.
- 7 tes baru (total 31). Dicek di browser 1280 px dan 390 px.

### 4. Halaman brand (DONE)

- `GET /brands/:slug`: profil, kategori, cabang, tautan Instagram/website (dari `BrandSource` aktif), `activePromoCount`, `historyPromoCount`.
- `GET /brands/:slug/promos?status=active|history`: aktif urut paling cepat berakhir; riwayat = `PUBLISHED` yang sudah lewat `endsAt`, urut terbaru berakhir. `ARCHIVED` tidak masuk riwayat.
- Halaman Brand: profil + statistik, tab Promo aktif / Riwayat promo dengan "Muat lebih banyak", daftar cabang dengan tombol "Urutkan dari lokasi saya" (geolokasi browser, jarak dihitung di browser).
- **Ditunda ke Fase 2:** "pola promo menurut AI" (butuh Gemini). Lonceng brand dibuat di fitur 7.
- Hook bersama `usePagedList` untuk daftar dengan "Muat lebih banyak".
- 6 tes baru (total 37). Dicek di browser 1280 px dan 390 px tanpa error console.

### 5. Akun (DONE)

- `POST /auth/register` (201), `POST /auth/login`, `POST /auth/google` (`{ idToken }`), `GET /me`. Balikan `{ data: { token, user } }`; `user` punya `hasPassword` dan `hasGoogle`.
- Password di-hash bcryptjs; JWT HS256, masa berlaku `JWT_EXPIRES_IN` (bawaan 7 hari). `requireAuth` mengecek user masih ada di database; `requireAdmin` → 403. Helper `currentUser(req)` untuk semua data `/me`.
- Login gagal (email tidak ada atau password salah) memberi pesan dan waktu respons yang sama. Batas 20 percobaan per 10 menit per IP untuk `/auth/*` (mati saat tes).
- Google: cari lewat `googleId` → lewat email (disambungkan) → buat akun baru. Wajib `email_verified`. Tanpa `GOOGLE_CLIENT_ID` → 501.
- Endpoint yang belum dibuat di `/me` dan `/admin` sudah dijaga login/admin (401/403 sebelum 501).
- Frontend: `AuthProvider` (token di localStorage, profil dari `/me`), `RequireAuth`, halaman Masuk/Daftar dengan error per kolom, tombol resmi Google (muncul jika `VITE_GOOGLE_CLIENT_ID` diisi), menu akun di navbar. `?next=` hanya menerima path internal.
- Tes: 16 tes baru (total 53). Alur login diuji end-to-end di browser: redirect ke Masuk, password salah, login, reload, keluar, validasi daftar, open redirect, user biasa ke `/admin`.
- Perbaikan tes: `npm test` menjalankan Vitest lewat `scripts/vitest.mjs`. Di Windows, terminal yang dibuka di `d:\` (huruf kecil) membuat Vitest memuat dirinya dua kali dan semua tes gagal ("reading 'config'"). Skrip itu menyamakan huruf drive jadi besar.

### 6. Simpan & Kalender (DONE)

- `GET /me/saved-promos?status=active|ended` (hanya promo `PUBLISHED`, membawa `savedAt` dan `origin`), `POST /me/saved-promos/:promoId` (201 baru, 200 jika sudah tersimpan), `DELETE /me/saved-promos/:promoId` (204, tetap 204 jika memang tidak tersimpan; 404 jika promonya tidak ada).
- Simpan ditolak untuk promo yang bukan `PUBLISHED` (404) atau sudah berakhir (400).
- Tambahan: `GET /me/saved-promos/ids` (id promo aktif yang tersimpan) supaya semua tombol lonceng di daftar tahu statusnya dengan satu panggilan.
- `GET /me/calendar?month=YYYY-MM` (bawaan bulan ini, WIB): `{ month, days: [{ date, count, promoIds }], promos }`. Hitungan per tanggal memperhatikan `validDays`.
- Frontend: `SavedProvider` (status simpan + toggle optimistis), tombol lonceng oranye di kartu dan Detail (belum login → Masuk), toast. Halaman Kalender: tampilan Bulan (jumlah promo per tanggal, klik tanggal → daftar promo) dan Timeline (bar per promo berwarna jenis, garis hari ini), daftar Promo tersimpan dengan tab Masih berlaku / Sudah berakhir. Bulan dan tampilan tersimpan di URL (`?bulan=`, `?tampilan=`).
- "Tanggal spesial" (Q7) = hari libur nasional. Data SKB 3 Menteri 2026 dan 2027 di `src/common/domain/holidays.ts` (tanpa cuti bersama; **perlu ditambah setiap SKB tahun baru terbit**). `GET /me/calendar` membawa `holidays: [{ date, name }]`. Frontend: angka tanggal merah + nama libur (desktop), pita merah di timeline, daftar "Libur nasional" di bawah kalender. 1 tes tambahan (total 68).
- 8 tes baru (total 61). Alur simpan → kalender → batal simpan diuji end-to-end di browser, 1280 px dan 390 px.

### 7. Lonceng brand (DONE)

- `GET /me/brand-reminders`: semua brand yang diikuti (`id`, `name`, `slug`, `logoUrl`, `category`, `activePromoCount`, `followedAt`), terbaru diikuti di atas, **tanpa halaman**.
- `POST /me/brand-reminders/:brandId` (201 baru, 200 jika sudah diikuti, aman untuk klik bersamaan), `DELETE` (204, tetap 204 jika tidak diikuti). Brand tidak ada → 404, id rusak → 400, tanpa login → 401.
- Frontend: tombol oranye "Aktifkan lonceng" / "Lonceng aktif" di profil brand (`FollowBrandButton`), belum login → Masuk, toast, status dikembalikan jika request gagal.
- Notifikasi promo baru dan simpan otomatis (`origin: BRAND_REMINDER`) dibuat di fitur 10.
- 6 tes baru (total 67). Diuji di browser: tanpa login, ikuti, matikan, reload, 1280 px dan 390 px.

### 8. Bandingkan (DONE)

- `POST /promos/compare`: validasi 2–4 `promoIds` unik dan `people` (1–50), menghitung harga dengan `calculatePromoPrice` (rumus Q1: persen diskon, Beli X Gratis Y, cashback dengan batas `maxCashback` & `minPurchase`, harga spesial dengan `minPeople`), menandai promo termurah (`isCheapest: true`).
- Frontend: `CompareProvider` (disimpan di `localStorage`), `CompareButton` di kartu promo & halaman detail, `CompareBar` mengambang di bawah, halaman `/bandingkan` (tabel di desktop, kartu di HP, stepper jumlah orang, badge "Paling hemat"), dan kalkulator "Simulasi untuk N orang" di Detail promo (Q6).
- 7 tes baru (total 75). Backend typecheck + test lolos, frontend typecheck + build lolos.

### 9. Admin: brand, cabang, promo (DONE)

- Backend: `GET/POST/PUT /admin/brands`, `POST/PUT /admin/brands/:brandId/branches`, `PUT /admin/branches/:id`, `GET/POST/PUT/DELETE /admin/promos`, `PATCH /admin/promos/:id/status` (semua dijaga `requireAuth` + `requireAdmin`). Relasi `paymentMethodIds` & `branchIds` divalidasi dan diperbarui dalam transaksi.
- Frontend: halaman `/admin` dengan tab Promo (filter status, pencarian, ubah status cepat, form tambah/edit promo dinamis sesuai jenis promo) dan tab Brand & Cabang.
- 3 tes baru (total 78). Backend typecheck + test lolos, frontend typecheck + build lolos.

### 10. Notifikasi (DONE)

- Backend: `GET /me/notifications?filter=all|unread|ending|new|report`, `GET /me/notifications/unread-count`, `PATCH /me/notifications/:id/read`, `PATCH /me/notifications/read-all`. Saat promo terbit (`PUBLISHED` dan belum berakhir), pengikut brand otomatis menerima notifikasi `NEW_PROMO` (dedupeKey `NEW_PROMO:<promoId>`) dan promo tersimpan ke kalender (`origin: BRAND_REMINDER`).
- Frontend: `NotificationProvider` untuk `unreadCount` + titik hijau di lonceng navbar, halaman `/notifikasi` dengan filter, pengelompokan waktu (Hari ini / Kemarin / Minggu ini / Lebih lama), dan tandai dibaca satuan atau semua.
- 2 tes baru (total 80). Backend typecheck + test lolos, frontend typecheck + build lolos.

### 11. Vote (DONE)

- Backend: `PUT /promos/:id/vote` (`requireAuth`) dengan upsert `PromoVote` dan rekap `{ validCount, invalidCount, total, userVote }`; `GET /promos/:id` memakai `optionalAuth` dan menyertakan `voteSummary`.
- Frontend: kartu suara "Apakah promo masih berlaku?" di Detail promo dengan tombol interaktif "Masih berlaku" / "Tidak berlaku".
- 3 tes baru (total 83). Backend typecheck + test lolos, frontend typecheck + build lolos.

### 12. Laporan (DONE)

- Backend: `POST /promos/:id/reports` (maksimal 1 laporan `OPEN` per user per promo → 409, email ke `ADMIN_EMAIL`), `GET /admin/reports`, `GET /admin/reports/:id` (lengkap dengan laporan lain & jumlah penyimpan/pengikut), `POST /admin/reports/:id/resolve` (`NOT_SYSTEM_ERROR` / `SYSTEM_ERROR` dengan `FIXED` + `promoPatch` atau `REMOVED`, opsi `includeSimilar`, notifikasi + email langsung ke pelapor, penyimpan, dan pengikut).
- Frontend: `ReportModal` di Detail promo, tab **Laporan** & panel **Detail laporan** di `/admin`.
- 2 tes baru (total 85). Backend typecheck + test lolos, frontend typecheck + build lolos.

### 13. Admin: Tinjauan AI (DONE)

- Backend: `GET /admin/review` (antrean draf `aiConfidence < AI_CONFIDENCE_THRESHOLD` atau `aiIssues` tidak kosong).
- Frontend: tab **Tinjauan AI** di `/admin` dengan badge skor keyakinan AI, daftar kolom diragukan, serta aksi Terbitkan, Edit & simpan draf, dan Tolak.
- 1 tes baru (total 85, mengganti 1 tes 501 usang di `health.test.ts`). Backend typecheck + test lolos, frontend typecheck + build lolos.

### 14. Email & proses terjadwal (DONE)

- Backend: layanan email di `src/modules/email/email.service.ts` memakai `nodemailer` jika `SMTP_HOST` diisi dan menulis ke log/outbox lokal jika kosong.
- Job `node-cron` (zona `Asia/Jakarta`) di `src/jobs/notification.jobs.ts` dijalankan dari `src/server.ts`: `runEndingSoonJob` (tiap jam), `runStartingTodayJob` (07:00 WIB), `runEndedYesterdayJob` (00:05 WIB), dan `runDailyDigestJob` (19:00 WIB, menandai `emailedAt`).
- 1 tes baru (total 86). Backend typecheck + test lolos.

### 15. Kualitas (DONE)

- Seluruh endpoint MVP di `src/routes.ts` telah diimplementasikan (daftar `pending` 501 kosong).
- Verifikasi akhir: `npm run typecheck` backend & frontend lolos, `npm test` backend (14 file tes, 86 tes) lolos, `npm run build` frontend lolos.

## Fase 2–3 (setelah Fase 1 selesai)

| # | Fitur | Status |
| --- | --- | --- |
| 16 | Ingest Instagram + website + ekstraksi Gemini (FR-27–29) | TODO |
| 17 | Tanya AI (FR-30, US-02) | TODO |

## Pertanyaan terbuka

Pertanyaan untuk user. Fitur yang bergantung padanya ditandai `BLOCKED` sampai dijawab.

| # | Pertanyaan | Mempengaruhi fitur | Jawaban |
| --- | --- | --- | --- |
| Q1 | Rumus Bandingkan untuk N orang belum dijelaskan per jenis promo. Usulan: `PERCENT_DISCOUNT` = normalPrice × N × (1 − diskon%); `BUY_X_GET_Y` = bayar ⌈N ÷ (X+Y)⌉ × X porsi + sisa; `CASHBACK` = normalPrice × N − min(cashback%, maxCashback); `SPECIAL_PRICE` = promoPrice × N (atau per paket jika ada `minPeople`). Setuju? | 8 | **Setuju (2026-12-19).** Rumus pasti: Beli X Gratis Y → porsi dibayar = ⌊N ÷ (X+Y)⌋ × X + min(N mod (X+Y), X). Cashback = min(total × %, maxCashback), hanya jika total ≥ minPurchase. Harga spesial dengan `minPeople` → tidak berlaku jika N < minPeople. |
| Q2 | PRD menyebut jenis AYCE dan "harga paket", tapi enum `PromoType` hanya punya 4 jenis. Usulan: AYCE dan paket disimpan sebagai `SPECIAL_PRICE` (paket memakai `minPeople`). Setuju? | 2, 8 | **Setuju (2026-12-19).** |
| Q3 | Urutan "diskon terbesar" untuk jenis yang berbeda-beda. Usulan: pakai persen hemat = (normalPrice − harga akhir 1 orang) ÷ normalPrice; promo tanpa harga normal ditaruh paling bawah. Setuju? | 2 | **Setuju (2026-12-19).** Sudah dipakai di fitur 2. |
| Q4 | Layanan email (Resend atau SMTP?) dan Google Client ID belum ada. Sementara email ditulis ke log/outbox lokal dan login Google aktif begitu `GOOGLE_CLIENT_ID` diisi. | 5, 14 | **SMTP (2026-12-19).** Pakai `nodemailer`. Selama `SMTP_HOST` kosong, email ditulis ke log. Google Client ID menyusul dari user. |
| Q5 | "Promo yang bisa digabung" = promo lain yang bisa dipakai bersamaan dalam satu transaksi. Schema tidak punya datanya. Pilihan: (a) ganti dengan "Promo lain dari brand ini" (saran), (b) kolom `bisa digabung` ya/tidak diisi admin/AI, (c) admin memasangkan promo secara manual. | 3 | **(a) (2026-12-19).** Diganti "Promo lain dari brand ini" di Detail. |
| Q6 | "Hitung harga" di Detail memakai rumus yang sama dengan Q1. Kalkulatornya dibuat setelah Q1 dijawab (bersama fitur 8). | 3, 8 | **Tidak terblokir lagi (Q1 dijawab).** Dibuat bersama fitur 8. |
| Q7 | PRD halaman Kalender menyebut "tanggal spesial" tanpa penjelasan. Pilihan: (a) tanggal kembar & tanggal gajian (mis. 11.11, 12.12, tanggal 25) ditandai dari daftar tetap di kode (saran), (b) hari libur nasional, (c) tanggal yang paling banyak promonya. | 6 | **(b) hari libur nasional (2026-12-19).** Data dari SKB 3 Menteri 2026 dan 2027 (setneg.go.id), hanya libur nasional, tanpa cuti bersama. |

## Keputusan

| Tanggal | Keputusan | Alasan |
| --- | --- | --- |
| 2026-12-19 | Backend dibangun di `promoin-backend/`, frontend di `promoin-frontend/` | README menggambarkan `promoin-backend/` sebagai repo backend; kode di root hanya percobaan |
| 2026-12-19 | Database lokal: Postgres di Docker (`docker-compose.yml` root, service `db`, port 5433), database `promoin_backend` | Tidak mengganggu database lama di container yang sama; Supabase dipakai saat staging/produksi |
| 2026-12-19 | Frontend: React + Vite + TypeScript + React Router, CSS biasa | Ringan dan cukup untuk 10 halaman |
| 2026-12-19 | `bcryptjs` dipakai, bukan `bcrypt` | Tidak butuh kompilasi native di Windows/Docker |
| 2026-12-19 | Warna jenis promo: Diskon = sage, Beli X Gratis Y = kuning, Cashback = pink, Harga spesial = oranye | PRD menyebut 4 warna untuk jenis promo tanpa memasangkannya |
| 2026-12-19 | Ikon memakai `lucide-react` (ikon garis) | PRD: "ikon garis sederhana" |
| 2026-12-19 | Daftar dengan password memakai email yang sudah terdaftar lewat Google → 409, tidak disambung | Belum ada verifikasi email; penyambungan otomatis hanya dari arah login Google (email sudah diverifikasi Google) |
| 2026-12-19 | Detail promo yang sudah berakhir tetap bisa dibuka; ARCHIVED/REMOVED/DRAFT → 404 | Riwayat brand menautkan ke promo yang sudah berakhir |
| 2026-12-19 | Endpoint tambahan `GET /me/saved-promos/ids` | Tombol lonceng di banyak kartu butuh status simpan tanpa memuat seluruh daftar |
| 2026-12-19 | `GET /me/brand-reminders` tidak berhalaman | Jumlah brand yang diikuti kecil, dan halaman brand butuh daftar lengkap untuk status lonceng |
| 2026-12-19 | Sisa percobaan awal di root (`src/`, `prisma/`, `package.json`, `Dockerfile`, `.env`, service `app`) dihapus | Membuat folder terlihat ganda dengan `promoin-backend/`; isinya sudah digantikan seluruhnya. Masih bisa dilihat di commit `0b95ffa` |
| 2026-12-19 | `npm run dev:all` di `promoin-frontend/` (paket `concurrently`) menyalakan database, backend, dan frontend sekaligus | Satu perintah untuk menjalankan web; ditaruh di frontend karena root tidak boleh punya `package.json`. Skrip `dev` backend diganti dari `tsx watch` ke `node --watch --import tsx` karena `tsx watch` macet di bawah concurrently di Windows |
