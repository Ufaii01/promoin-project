# Promoin — Deskripsi Project & PRD

Dec 7, 2026 · @Zaki

## Deskripsi project

Promoin adalah website yang mengumpulkan promo dari banyak brand di satu tempat, lalu menyajikannya sebagai data yang bisa disaring, dibandingkan, dan dijadwalkan. Kategorinya mencakup makanan, minuman, pakaian, aksesoris, dan furniture.

Sumber promonya adalah posting Instagram brand (lewat Instagram Business Discovery API) dan website brand (lewat crawler). AI (Gemini) membaca caption dan poster, lalu mengubahnya menjadi data terstruktur: jenis promo, harga, periode, hari berlaku, metode pembayaran, cabang, dan syarat. Promo yang dibaca AI dengan yakin langsung tayang; hanya yang AI ragukan masuk antrean Tinjauan AI. Kesalahan lain ditangkap lewat laporan pengguna, yang dicek admin dan dibalas lewat email dan notifikasi.

Yang membedakan Promoin dari akun Instagram promo: pengguna tidak perlu menggulir poster satu per satu. Mereka bisa memfilter promo yang berlaku hari ini dengan metode bayar tertentu, membandingkan harga per orang dalam tabel, menyimpan promo ke kalender, dan mendapat notifikasi saat brand favorit punya promo baru atau promo tersimpan hampir berakhir.

Stack: TypeScript, Express, Prisma 7, dan Supabase (PostgreSQL) untuk backend; Gemini untuk pembacaan promo dan fitur Tanya AI.

## Masalah & latar belakang

Info promo brand tersebar di Instagram feed, Story, dan website masing-masing, sehingga pengguna harus mengikuti banyak akun dan tetap sering ketinggalan.

- **Format tidak terstruktur.** Detail penting (syarat minimal pembelian, hari berlaku, bank yang didukung, cabang) terkunci di dalam gambar poster dan caption panjang.
- **Akun promo agregator manual** hanya mengunggah ulang poster. Tidak bisa difilter, tidak bisa dibandingkan, dan tidak tahu kapan promo berakhir.
- **Sulit membandingkan.** Pengguna yang ingin makan berempat harus menghitung sendiri mana yang lebih murah per orang antara AYCE A, paket B, atau diskon bank C.
- **Mudah terlewat.** Tidak ada pengingat ketika promo yang diincar akan berakhir.

**Layanan serupa yang sudah ada:**

| Layanan | Fokus | Bedanya dengan Promoin |
| --- | --- | --- |
| Picodi | Kode promo dan cashback e-commerce & delivery | Fokus kupon online, bukan promo dine-in/toko dari posting brand |
| Qpon | Voucher makanan, minuman, belanja dari brand mitra | Hanya brand yang bermitra; voucher dibeli di aplikasi |
| Eatigo, Chope | Reservasi restoran + diskon jam tertentu | Hanya restoran mitra, fokus reservasi |
| Halaman promo bank | Promo per kartu/metode bayar | Hanya satu bank, tidak lintas sumber |

Celah yang diisi Promoin: promo publik yang diumumkan brand sendiri, dikumpulkan lintas brand dan sumber, lalu dibuat bisa difilter, dibandingkan, dan dijadwalkan.

## Tujuan & metrik keberhasilan

Tujuan utama: pengguna bisa menemukan promo yang benar-benar bisa mereka pakai hari ini dalam kurang dari satu menit. Angka di bawah adalah target awal MVP dan boleh diubah.

| Tujuan | Metrik | Target awal |
| --- | --- | --- |
| Data promo lengkap | Jumlah brand aktif dipantau | 30 brand |
| Data promo akurat | Promo yang dilaporkan salah / total promo tayang | < 5% |
| Data promo segar | Waktu dari brand posting sampai promo tayang | < 24 jam |
| Ekstraksi AI berguna | Promo hasil AI yang terbit otomatis (keyakinan ≥ 80%) | ≥ 70% |
| Pengguna kembali | Pengguna yang menyimpan ≥ 1 promo atau mengaktifkan lonceng brand | 30% dari pengguna terdaftar |
| Pencarian cepat | Waktu respons `GET /promos` (p95) | < 500 ms |

## Target pengguna & persona

Pengguna utama adalah mahasiswa dan pekerja muda di kota besar yang sering makan di luar atau belanja lifestyle, dan peka harga.

| Persona | Kebutuhan | Fitur yang paling dipakai |
| --- | --- | --- |
| **Pemburu promo** (mahasiswa, 19–24) | Promo termurah hari ini, sering bayar pakai e-wallet | Filter “berlaku hari ini” + metode bayar, Tanya AI |
| **Perencana nongkrong** (pekerja, 24–30) | Memilih tempat makan rombongan, membandingkan harga per orang | Bandingkan, simpan ke kalender |
| **Fans brand** | Tidak ingin ketinggalan promo brand favorit | Lonceng brand, notifikasi |
| **Admin Promoin** | Meninjau promo yang AI ragukan dan menangani laporan pengguna | Tinjauan AI, Laporan, Detail laporan |

## Ruang lingkup

Rilis dibagi tiga fase. Fase 1 sengaja tanpa AI supaya backend dasar selesai dulu, dan admin mengisi promo secara manual.

| Fase | Isi | Keluar dari fase ini kalau… |
| --- | --- | --- |
| **1. MVP backend** | Katalog promo + filter, detail, halaman brand, bandingkan, auth, simpan & kalender, lonceng brand, notifikasi, vote & laporan, dashboard admin (input manual) | 35 endpoint di sheet Ticket Backend berstatus Done dan lolos tes |
| **2. Ingest AI** | Ambil posting dari Business Discovery API dan crawler terjadwal; Gemini mengekstrak promo dan memberi skor keyakinan; yang yakin langsung terbit, yang ragu masuk Tinjauan AI | ≥ 70% promo terbit otomatis dan < 5% dilaporkan salah |
| **3. Tanya AI** | Pertanyaan bebas (“AYCE berempat di bawah 100 ribu hari Jumat”) diubah AI menjadi filter, hasil dirangkum singkat | Jawaban hanya memuat promo yang ada di database |

**Di luar cakupan:**

- Menjual voucher atau memproses pembayaran.
- Mengambil Instagram Story atau akun personal (tidak didukung API resmi).
- Scraping Instagram di luar API resmi (dilarang Meta).
- Aplikasi mobile native; versi HP berupa web responsif.
- Login dengan penyedia selain Google dan email (misalnya Apple atau Facebook).

## Kebutuhan fungsional

Prioritas: **P0** wajib ada di MVP, **P1** penting tapi bisa menyusul di fase yang sama, **P2** nanti. Daftar endpoint lengkapnya ada di sheet Ticket Backend Promoin, tab Endpoint API.

### Beranda & katalog promo

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-01 | Menampilkan kartu promo yang berstatus PUBLISHED dan belum berakhir, ber-halaman | P0 |
| FR-02 | Filter kategori, metode pembayaran, jenis promo, dan tanggal berlaku (“berlaku hari ini”) | P0 |
| FR-03 | Urutkan: terbaru, segera berakhir, diskon terbesar | P1 |
| FR-04 | Pencarian kata kunci pada judul promo dan nama brand | P1 |
| FR-05 | Kartu menampilkan brand, headline, periode, label “berakhir N hari lagi” | P0 |

### Detail promo & brand

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-06 | Detail promo: syarat, pengecualian, hari & jam berlaku, metode bayar, cabang, tautan sumber | P0 |
| FR-07 | Tombol “Cek brand” menuju halaman brand | P0 |
| FR-08 | Halaman brand: profil, cabang, promo aktif, dan riwayat promo | P0 |
| FR-09 | Rekap vote “masih berlaku / tidak” di detail promo | P1 |

### Bandingkan

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-10 | Membandingkan 2–4 promo dalam tabel: harga normal, harga promo, harga per orang, hemat, syarat | P0 |
| FR-11 | Perhitungan dilakukan kode biasa, bukan AI, agar hasilnya pasti | P0 |

### Akun, simpan & kalender

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-12 | Daftar dan masuk dengan email + kata sandi atau akun Google (OAuth); email yang sama otomatis tersambung; token JWT | P0 |
| FR-13 | Simpan / batal simpan promo; daftar promo tersimpan | P0 |
| FR-14 | Kalender bulanan berbentuk kotak tanggal; tiap tanggal menampilkan jumlah promo, bukan semua tag | P0 |
| FR-15 | Lonceng brand: ikuti / berhenti mengikuti brand | P1 |

### Notifikasi

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-16 | Notifikasi saat brand yang diikuti menerbitkan promo baru | P1 |
| FR-17 | Notifikasi saat promo tersimpan berakhir dalam 1 hari | P1 |
| FR-18 | Titik hijau di ikon lonceng header jika ada notifikasi belum dibaca | P1 |
| FR-19 | Halaman notifikasi: filter semua / belum dibaca / segera berakhir / baru; tandai dibaca satu atau semua | P1 |
| FR-20 | Satu notifikasi per user, promo, dan jenis (tidak dobel) | P1 |

### Komunitas

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-21 | Vote “masih berlaku”; satu vote per user per promo, bisa diganti | P1 |
| FR-22 | Lapor promo lewat modal di detail: pilih satu alasan (tidak sesuai postingan, sudah tidak berlaku, tidak dapat digunakan di toko, harga/tanggal/syarat salah, lainnya) + detail opsional; satu laporan OPEN per user per promo | P1 |

### Admin

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-23 | CRUD promo, termasuk metode bayar dan cabang | P0 |
| FR-24 | Ubah status promo: DRAFT → PUBLISHED → ARCHIVED (promo lewat endsAt otomatis tidak tampil) | P0 |
| FR-25 | Tambah dan ubah brand serta cabang | P0 |
| FR-26 | Halaman Laporan dan Detail laporan untuk mengecek, memberi komentar, dan menyelesaikan laporan (lihat FR-33 s/d FR-37) | P1 |

### AI (fase 2–3)

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-27 | Ambil posting terbaru dari akun IG Business/Creator brand secara terjadwal | P2 |
| FR-28 | Crawl halaman promo website brand secara terjadwal | P2 |
| FR-29 | Gemini mengekstrak caption + poster menjadi JSON sesuai skema Promo; AI memberi skor keyakinan 0–100; ≥ 80% langsung PUBLISHED, < 80% menjadi DRAFT di Tinjauan AI | P2 |
| FR-30 | Tanya AI: pertanyaan bebas → filter terstruktur → query database → jawaban singkat dengan kartu promo | P2 |

### Laporan, moderasi & email

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-31 | Halaman **Tinjauan AI**: antrean promo dengan keyakinan < 80%, poster dan caption asli, data hasil AI dengan kolom yang diragukan ditandai; aksi Terbitkan, Simpan draf, Tolak | P1 |
| FR-32 | Setiap laporan baru mengirim email ke admin | P1 |
| FR-33 | Halaman **Laporan**: tab Baru / Selesai / Semua, kolom promo, alasan, pelapor, jumlah laporan untuk promo yang sama, waktu, status | P1 |
| FR-34 | **Detail laporan**: alasan dan detail dari pelapor, laporan lain untuk promo yang sama, data promo (sumber, keyakinan AI, jumlah penyimpan dan pengikut) | P1 |
| FR-35 | Admin memilih penyebab: **Kesalahan sistem** atau **Bukan kesalahan sistem**, menulis komentar untuk pelapor, lalu menekan **Solve** | P1 |
| FR-36 | Jika kesalahan sistem, admin memilih **Perbaiki data promo** (promo tetap tayang) atau **Hapus promo** (status REMOVED, hilang dari katalog dan kalender) | P1 |
| FR-37 | Saat Solve: komentar terkirim ke pelapor (dan pelapor lain untuk promo yang sama bila dipilih) lewat email + notifikasi; promo diperbaiki → penyimpan dikabari; promo dihapus → penyimpan dan pengikut brand dikabari | P1 |
| FR-38 | Semua notifikasi juga dikirim ke email: yang penting (balasan laporan, promo diperbaiki/dihapus) langsung, sisanya digabung dalam satu ringkasan harian | P1 |

## User story & kriteria penerimaan

Setiap story bisa diuji: fitur dianggap selesai kalau semua kriterianya terpenuhi.

| ID | Sebagai… | Saya ingin… | Kriteria penerimaan |
| --- | --- | --- | --- |
| US-01 | Pemburu promo | melihat promo yang berlaku hari ini dengan metode bayar saya | Filter `validOn=hari ini` + `paymentMethod` hanya mengembalikan promo PUBLISHED yang periode, hari, dan metode bayarnya cocok; promo lewat `endsAt` tidak muncul |
| US-02 | Pemburu promo | bertanya dengan kalimat biasa | Pertanyaan diubah jadi filter; hasil hanya berisi promo yang ada di database; jika tidak ada hasil, tampil pesan kosong, bukan jawaban karangan |
| US-03 | Pengguna | membaca syarat lengkap sebelum datang | Detail menampilkan hari, jam, metode bayar, minimal belanja, cabang, pengecualian, dan tautan sumber asli |
| US-04 | Perencana nongkrong | membandingkan 2–4 promo untuk N orang | Harga akhir dan hemat dihitung per promo sesuai N; promo termurah diberi label “Paling hemat”; kurang dari 2 promo menampilkan empty state |
| US-05 | Pengguna | menyimpan promo dan diingatkan | Lonceng menyimpan promo ke kalender (idempotent); notifikasi “hampir berakhir” dibuat satu kali saat sisa waktu ≤ 24 jam |
| US-06 | Fans brand | mengikuti brand favorit | Saat promo brand itu terbit, setiap pengikut mendapat satu notifikasi “promo baru” |
| US-07 | Pengguna | tidak ketinggalan notifikasi | Halaman notifikasi bisa difilter dan ditandai dibaca; notifikasi penting dikirim ke email saat itu juga, sisanya dalam satu ringkasan harian |
| US-08 | Pengguna | melaporkan promo yang salah | Modal lapor wajib memilih satu alasan, detail opsional; maksimal satu laporan OPEN per user per promo; setelah dikirim, tampil konfirmasi bahwa hasilnya akan dikabari lewat email dan notifikasi |
| US-09 | Admin | hanya meninjau promo yang perlu | Promo dengan keyakinan AI ≥ 80% terbit otomatis; sisanya muncul di Tinjauan AI dengan kolom yang diragukan ditandai; admin bisa Terbitkan, Simpan draf, atau Tolak; DRAFT tidak pernah tampil ke publik |
| US-10 | Admin | menangani laporan dengan cepat | Laporan baru dikirim ke email admin; di Detail laporan admin memilih penyebab dan (jika kesalahan sistem) tindakan Perbaiki atau Hapus, menulis komentar, lalu Solve; status laporan menjadi RESOLVED |
| US-11 | Pelapor | tahu hasil laporan saya | Komentar admin sampai lewat email dan notifikasi jenis Laporan, berisi penyebab dan penjelasan |
| US-12 | Pengguna yang menyimpan atau mengikuti brand | tahu jika promo yang saya incar salah | Promo diperbaiki → penyimpan mendapat notifikasi + email berisi data baru; promo dihapus → penyimpan dan pengikut brand mendapat notifikasi + email, dan promo hilang dari kalender |
| US-13 | Pengguna baru | masuk tanpa membuat kata sandi | Tombol Masuk dengan Google membuat atau menyambungkan akun berdasarkan email; akun email biasa dengan email yang sama otomatis tersambung |
| US-14 | Pengguna | data akun saya aman | Password di-hash; data di `/me` hanya milik pemilik token; akses ke milik orang lain dianggap tidak ditemukan (404) |

## Halaman & alur pengguna

Ada 7 halaman pengguna (versi desktop 1280 px dan HP 390 px) dan 3 halaman admin. Desainnya ada di canvas *Desain Website Agregator Promo*: gaya minimalis dengan efek kaca (glass), font Plus Jakarta Sans, ikon garis sederhana, dan warna sage, kuning, pink, serta oranye sebagai kode jenis promo. Semua tombol lonceng berwarna oranye; titik hijau di lonceng navbar menandakan ada notifikasi belum dibaca.

| Halaman | Isi utama | Endpoint yang dipakai |
| --- | --- | --- |
| Beranda | Hero + Tanya AI, 4 kotak jenis promo, chip kategori, filter (metode bayar, berlaku, jenis), urutkan, kartu promo per section, bar Bandingkan | `GET /promos`, `GET /categories`, `GET /payment-methods` |
| Detail promo | Judul + hitung mundur, syarat & ketentuan, hitung harga, promo yang bisa digabung, embed Instagram, simpan & ingatkan, vote, tombol dan modal Laporkan promo | `GET /promos/:id`, `POST/DELETE /me/saved-promos/:promoId`, `PUT /promos/:id/vote`, `POST /promos/:id/reports` |
| Brand | Profil brand, lonceng brand, pola promo menurut AI, promo aktif, riwayat promo, cabang terdekat | `GET /brands/:slug`, `GET /brands/:slug/promos`, `POST/DELETE /me/brand-reminders/:brandId` |
| Bandingkan | Stepper jumlah orang, tabel (desktop) atau kartu (HP) per promo, label paling hemat, hapus kolom | `POST /promos/compare` |
| Kalender promo | Tampilan timeline dan bulan, garis hari ini, tanggal spesial, daftar promo tersimpan | `GET /me/calendar?month=` |
| Notifikasi | Grup Hari ini / Kemarin / Minggu ini, filter (termasuk Laporan), tandai dibaca, jenis Laporan dan Promo dihapus | `GET /me/notifications`, `GET .../unread-count`, `PATCH .../read`, `PATCH .../read-all` |
| Masuk / Daftar | Tab Masuk dan Daftar, tombol Masuk dengan Google, form email + kata sandi | `POST /auth/google`, `POST /auth/login`, `POST /auth/register` |

**Halaman admin:**

| Halaman | Isi utama | Endpoint yang dipakai |
| --- | --- | --- |
| Tinjauan AI | Antrean draf dengan keyakinan < 80%, poster dan caption asli, data hasil AI yang bisa diedit dengan kolom ragu ditandai, Terbitkan / Simpan draf / Tolak | `GET /admin/review`, `PUT /admin/promos/:id`, `PATCH /admin/promos/:id/status` |
| Laporan | Tab Baru / Selesai / Semua, tabel laporan, penanda email admin aktif | `GET /admin/reports` |
| Detail laporan | Alasan + detail pelapor, laporan lain untuk promo yang sama, data promo, pilihan penyebab dan tindakan, komentar untuk pelapor, tombol Solve | `GET /admin/reports/:id`, `POST /admin/reports/:id/resolve` |

**Alur utama pengguna:**

1. Buka Beranda → pilih kategori atau ketik pertanyaan di Tanya AI.
2. Tekan kartu promo → baca syarat di Detail → tekan **Simpan & ingatkan** (belum login → diarahkan ke Masuk / Daftar, bisa dengan Google).
3. Promo masuk Kalender; sistem membuat notifikasi dan email saat promo hampir berakhir.
4. Opsional: centang **Bandingkan** di 2–4 kartu → buka halaman Bandingkan → pilih promo paling hemat.
5. Opsional: dari Detail tekan **Cek brand** → aktifkan lonceng brand agar promo baru otomatis masuk notifikasi.
6. Kalau promo ternyata salah: di Detail tekan **Laporkan promo ini** → pilih alasan → tulis detail → kirim. Hasil pengecekan admin datang lewat email dan notifikasi.

**Alur admin untuk laporan:**

1. Pengguna mengirim laporan → email masuk ke admin dan laporan muncul di tab Baru.
2. Admin membuka Detail laporan, membandingkan dengan sumber asli, dan memilih penyebab.
3. **Bukan kesalahan sistem:** admin menulis penjelasan untuk pelapor → Solve → komentar terkirim lewat email + notifikasi.
4. **Kesalahan sistem:** admin memilih Perbaiki data (promo tetap tayang) atau Hapus promo (status REMOVED) → menulis komentar → Solve → pelapor dibalas, penyimpan dikabari, dan pengikut brand juga dikabari jika promo dihapus.

## Kebutuhan non-fungsional

| Aspek | Kebutuhan |
| --- | --- |
| Performa | `GET /promos` p95 < 500 ms untuk 20 item per halaman; index pada status, endsAt, startsAt |
| Keamanan | Password di-hash (bcrypt/argon2); JWT dengan masa berlaku; data milik user hanya lewat `/me/...` (cegah IDOR); endpoint admin wajib role ADMIN; rahasia di `.env`, tidak di-commit |
| Validasi | Semua input divalidasi di controller (zod); error memakai format `{ message, details }` dengan status HTTP yang tepat |
| Akurasi data | Setiap promo menyimpan sumber (`sourceType`, `sourceUrl`, `sourcePostedAt`) dan waktu terakhir dicek; promo yang lewat `endsAt` tidak tampil di katalog |
| Kepatuhan | Hanya memakai API resmi Meta; menampilkan tautan ke posting asli; tidak menyimpan data pribadi selain email dan nama |
| Tampilan | Web responsif desktop dan HP (390 px), gaya minimalis dengan efek kaca, mengikuti desain di canvas Promoin; tombol ≥ 44 px dan kontras teks ≥ 4,5:1 |
| Biaya | Memakai paket gratis Supabase dan kuota gratis Gemini selama MVP |

## Arsitektur & alur data

```
(fase 2) Instagram API / crawler website
          │
          ▼
       Gemini ──► skor keyakinan ──┬─ ≥ 80% ──► PUBLISHED
                                   └─ < 80% ──► DRAFT ──► Tinjauan AI (admin)

Web (desktop & HP) ──► Express API ──► Prisma ──► Supabase (PostgreSQL)
                         │
                         ├─ Google OAuth (login)
                         ├─ Layanan email (pengguna & admin)
                         └─ (fase 3) Gemini untuk Tanya AI
```

Semua data mengalir ke satu database. Setiap hasil AI diberi skor keyakinan: ≥ 80% langsung tayang, di bawahnya masuk Tinjauan AI sebagai DRAFT. Promo yang sudah tayang bisa dilaporkan pengguna; laporan dicek admin. Web hanya bicara dengan Express API; API yang memanggil Prisma, Gemini (Tanya AI), Google OAuth (login), dan layanan email (notifikasi pengguna dan admin).

**Model data inti** (14 model, 13 enum): Category, Brand, BrandSource, Branch, PaymentMethod, Promo, PromoPaymentMethod, PromoBranch, User, SavedPromo, BrandReminder, Notification, PromoVote, PromoReport. Semua jenis promo (diskon, beli X gratis Y, cashback, harga paket, AYCE) disimpan di satu tabel Promo; kolom yang relevan diisi sesuai `type`. Harga disimpan sebagai rupiah bulat (Int).

## Model data

| Model | Isi penting | Relasi / aturan |
| --- | --- | --- |
| Category | name, slug, sortOrder | Punya banyak Brand dan Promo |
| Brand | name, slug unik, logoUrl, description, tags | Milik satu Category; punya Branch, BrandSource, Promo |
| BrandSource | type (INSTAGRAM, WEBSITE, BANK\_EWALLET, MANUAL), handleOrUrl, isActive, lastCheckedAt | Sumber yang dipantau ingest AI |
| Branch | name, address, city, latitude, longitude, jam buka | Milik satu Brand |
| PaymentMethod | name, slug, type (EWALLET, DEBIT\_CARD, CREDIT\_CARD, CASH, OTHER) | Many-to-many dengan Promo |
| Promo | title, headline, type, status (DRAFT, PUBLISHED, ARCHIVED, **REMOVED**), **aiConfidence** (0–100), **aiIssues** (daftar kolom yang diragukan), angka promo, periode, validDays, jam harian, channel, terms, exclusions, sumber | Index pada (status, endsAt) dan (startsAt, endsAt) |
| PromoPaymentMethod, PromoBranch | pasangan id | Tabel penghubung many-to-many |
| User | email unik, passwordHash (kosong untuk akun Google saja), **googleId** unik, name, role (USER, ADMIN) | Pemilik semua data `/me` |
| SavedPromo | userId, promoId, origin (MANUAL, BRAND\_REMINDER) | Kunci gabungan user + promo |
| BrandReminder | userId, brandId | Kunci gabungan user + brand |
| Notification | type (PROMO\_ENDING, NEW\_PROMO, PROMO\_STARTING, PROMO\_ENDED, **REPORT\_RESOLVED**, **PROMO\_UPDATED**, **PROMO\_REMOVED**), title, body, readAt, **emailedAt** | Punya dedupeKey (mis. PROMO\_ENDING:12 atau REPORT\_RESOLVED:55), unik per (user, dedupeKey) agar tidak dobel; reportId opsional |
| PromoVote | isStillValid | Satu vote per user per promo |
| PromoReport | **reason** (NOT\_MATCHING, EXPIRED, CANNOT\_USE, WRONG\_INFO, OTHER), **detail**, status (OPEN, RESOLVED), **cause** (SYSTEM\_ERROR, NOT\_SYSTEM\_ERROR), **action** (FIXED, REMOVED, NONE), **adminComment**, resolvedAt, resolvedById | Banyak laporan per promo; satu OPEN per user per promo |

Kolom yang ditebalkan adalah tambahan untuk alur baru dan sudah dimasukkan ke `schema.prisma` versi terbaru.

**Status promo:** DRAFT (keyakinan AI < 80%, menunggu Tinjauan AI) → PUBLISHED (tampil di katalog; hasil AI dengan keyakinan ≥ 80% langsung masuk sini) → ARCHIVED (disembunyikan admin) atau REMOVED (dihapus karena laporan terbukti kesalahan sistem). Promo PUBLISHED yang sudah lewat `endsAt` otomatis tidak tampil di katalog, tapi tetap muncul di riwayat brand.

## API

REST JSON, 38 endpoint. Balasan satu data berbentuk `{ data }`, daftar ber-halaman `{ data, meta: { page, limit, total, totalPages } }`, dan error `{ message, details }`. Endpoint *Login* butuh header `Authorization: Bearer <token>`; endpoint *Admin* juga butuh role ADMIN.

| Method | Endpoint | Akses | Fungsi |
| --- | --- | --- | --- |
| GET | `/health`, `/health/db` | Publik | Cek server dan koneksi database |
| GET | `/categories` | Publik | Daftar kategori |
| GET | `/payment-methods` | Publik | Daftar metode bayar |
| GET | `/promos` | Publik | Katalog; query `page, limit, category, paymentMethod, validOn, type, sort, q` |
| GET | `/promos/:id` | Publik | Detail promo |
| POST | `/promos/compare` | Publik | Body `{ promoIds }`, hitung perbandingan |
| GET | `/brands/:slug` | Publik | Profil brand, cabang, jumlah promo aktif |
| GET | `/brands/:slug/promos` | Publik | Promo brand; `status=active\|history` |
| POST | `/auth/register` | Publik | Daftar akun dengan email |
| POST | `/auth/login` | Publik | Masuk dengan email, balikan token |
| POST | `/auth/google` | Publik | Body `{ idToken }` dari Google; buat atau sambungkan akun, balikan token |
| GET | `/me` | Login | Profil pengguna |
| GET | `/me/saved-promos` | Login | Promo tersimpan |
| POST / DELETE | `/me/saved-promos/:promoId` | Login | Simpan / hapus simpanan |
| GET | `/me/calendar?month=YYYY-MM` | Login | Promo tersimpan per tanggal |
| GET | `/me/brand-reminders` | Login | Brand yang diikuti |
| POST / DELETE | `/me/brand-reminders/:brandId` | Login | Ikuti / berhenti ikuti brand |
| GET | `/me/notifications` | Login | Daftar; `filter=all\|unread\|ending\|new\|report` |
| GET | `/me/notifications/unread-count` | Login | Jumlah belum dibaca (untuk titik hijau) |
| PATCH | `/me/notifications/:id/read` | Login | Tandai satu dibaca |
| PATCH | `/me/notifications/read-all` | Login | Tandai semua dibaca |
| PUT | `/promos/:id/vote` | Login | Body `{ isStillValid }`, buat atau ganti vote |
| POST | `/promos/:id/reports` | Login | Body `{ reason, detail? }`; mengirim email ke admin |
| GET | `/admin/review` | Admin | Antrean DRAFT hasil AI (keyakinan < 80%) beserta kolom yang diragukan |
| GET / POST | `/admin/promos` | Admin | Daftar semua status / buat promo |
| PUT / DELETE | `/admin/promos/:id` | Admin | Ubah / hapus promo |
| PATCH | `/admin/promos/:id/status` | Admin | Ganti status (terbitkan, tolak, arsipkan) |
| POST | `/admin/brands` | Admin | Tambah brand |
| PUT | `/admin/brands/:id` | Admin | Ubah brand |
| POST | `/admin/brands/:brandId/branches` | Admin | Tambah cabang |
| PUT | `/admin/branches/:id` | Admin | Ubah cabang |
| GET | `/admin/reports` | Admin | Daftar laporan; `status=OPEN\|RESOLVED` |
| GET | `/admin/reports/:id` | Admin | Detail laporan + laporan lain untuk promo yang sama |
| POST | `/admin/reports/:id/resolve` | Admin | Body `{ cause, action, promoPatch?, comment, includeSimilar }`; menjalankan perbaikan/hapus, mengirim komentar dan notifikasi |

Status HTTP yang dipakai: 200, 201 (dibuat), 204 (dihapus), 400 (input salah), 401 (belum login), 403 (bukan admin), 404 (tidak ada atau bukan milikmu), 409 (duplikat), 501 (belum dibuat).

## Proses terjadwal

Proses ini berjalan di server tanpa dipicu pengguna. Fase 1 cukup memakai `node-cron` di dalam API; fase 2 bisa dipisah ke worker sendiri.

| Proses | Jadwal usulan | Yang dilakukan |
| --- | --- | --- |
| Pengingat hampir berakhir | Tiap jam | Cari SavedPromo yang promonya berakhir ≤ 24 jam lagi, buat notifikasi PROMO\_ENDING (unik per user + promo + jenis, jadi tidak dobel) |
| Promo mulai berlaku | Tiap hari 07.00 WIB | Buat notifikasi PROMO\_STARTING untuk promo tersimpan yang mulai hari ini |
| Promo berakhir | Tiap hari 00.05 WIB | Buat notifikasi PROMO\_ENDED untuk promo tersimpan yang berakhir kemarin |
| Promo baru dari brand | Saat promo berstatus PUBLISHED (otomatis atau oleh admin) | Buat notifikasi NEW\_PROMO untuk semua pengikut brand; simpan otomatis dengan origin BRAND\_REMINDER |
| Email langsung | Saat notifikasi penting dibuat | Kirim email untuk REPORT\_RESOLVED, PROMO\_UPDATED, dan PROMO\_REMOVED ke pengguna; kirim email laporan baru ke admin; isi `emailedAt` |
| Email ringkasan harian | Tiap hari 19.00 WIB | Gabungkan notifikasi lain yang belum di-email (hampir berakhir, promo baru, mulai, berakhir) menjadi satu email per pengguna |
| Ingest Instagram & website (fase 2) | Tiap 6 jam per brand | Tarik posting baru, ekstrak dengan Gemini, beri skor keyakinan; ≥ 80% langsung PUBLISHED, sisanya DRAFT untuk Tinjauan AI |

## Struktur kode backend

Kode dibagi per modul fitur. Setiap request mengalir **routes → controller → service → repository**.

| Lapisan | Tugas | Tidak boleh |
| --- | --- | --- |
| routes | Daftar URL dan method, pasang middleware (`requireAuth`, `requireAdmin`) | Berisi logika |
| controller | Membaca dan memvalidasi `req` (params, query, body), memanggil service, mengirim `res` | Memanggil Prisma |
| service | Aturan bisnis: cek data ada, cek hak akses, hitung harga, membuat notifikasi | Menyentuh `req`/`res` |
| repository | Satu-satunya tempat yang memanggil Prisma | Berisi aturan bisnis |

Modul: `health`, `category`, `payment-method`, `promo`, `compare`, `brand`, `branch`, `auth`, `user`, `saved-promo`, `calendar`, `brand-reminder`, `notification`, `vote`, `report`. Kode bersama (error, middleware, helper request, tipe pagination) ada di `src/common/`.

## Lingkungan & deploy

| Variabel `.env` | Isi |
| --- | --- |
| `DATABASE_URL` | Supabase transaction pooler (port 6543, `?pgbouncer=true`), dipakai aplikasi |
| `DIRECT_URL` | Supabase session pooler (port 5432), dipakai migrasi Prisma |
| `JWT_SECRET` | Kunci tanda tangan token login |
| `PORT` | Port server, bawaan 3000 |
| `GOOGLE_CLIENT_ID` | Memverifikasi token login Google |
| `EMAIL_API_KEY`, `EMAIL_FROM` | Layanan pengirim email (misalnya Resend atau SMTP) dan alamat pengirim |
| `ADMIN_EMAIL` | Alamat yang menerima email laporan baru |
| `AI_CONFIDENCE_THRESHOLD` | Batas terbit otomatis, bawaan 80 |
| `GEMINI_API_KEY` | Fase 2–3: ekstraksi promo dan Tanya AI |
| `META_ACCESS_TOKEN`, `IG_BUSINESS_ID` | Fase 2: Instagram Business Discovery API |

Lingkungan: **lokal** (laptop, boleh Postgres lokal lewat Docker), **staging** dan **produksi** (Supabase + hosting yang menjalankan image Docker, misalnya Railway atau Render). File `.env` tidak pernah di-commit.

## Risiko & batasan

| Risiko | Dampak | Penanganan |
| --- | --- | --- |
| Banyak brand mengumumkan promo di Story, yang tidak bisa diambil API | Sebagian promo tidak masuk | Tambah sumber website; form “sarankan promo” dari pengguna (P2) |
| Business Discovery API hanya membaca akun Business/Creator dan punya batas kuota | Akun personal tidak terbaca; penarikan harus dijadwalkan hemat | Cek tipe akun saat brand didaftarkan; tarik per brand dengan jeda |
| AI salah membaca poster (tanggal, syarat, harga) | Promo tayang dengan info salah | Hanya keyakinan AI ≥ 80% yang terbit otomatis, sisanya ditinjau admin; laporan pengguna + vote menangkap kesalahan yang lolos |
| Promo diubah atau dibatalkan brand setelah tayang | Pengguna datang tapi promo tidak berlaku | Tampilkan “terakhir dicek”, tautan sumber asli, rekap vote |
| Hak cipta poster brand | Keberatan dari brand | Tampilkan ringkasan teks + tautan ke posting asli, bukan unggah ulang poster |
| Kuota gratis Supabase / Gemini habis | Layanan berhenti atau berbayar | Cache hasil ekstraksi; batasi Tanya AI per pengguna per hari |
| Proyek dikerjakan sendiri sambil belajar | Waktu molor | Ikuti urutan ticket BE-01 → BE-29; fase AI baru dimulai setelah fase 1 selesai |

## Milestone & pertanyaan terbuka

Milestone mengikuti epic di sheet Ticket Backend. Tanggal belum ditetapkan.

1. **Setup & data model** (epic 0–1): proyek Express + Prisma 7 tersambung ke Supabase, migrasi skema, seed kategori dan metode bayar.
2. **Katalog publik** (epic 2): `/promos` dengan filter, detail promo, halaman brand.
3. **Admin** (epic 3): input promo, brand, dan cabang secara manual.
4. **Akun & fitur user** (epic 4–5): auth, simpan, kalender, lonceng brand.
5. **Bandingkan & notifikasi** (epic 6–7).
6. **Komunitas & kualitas** (epic 8–9): vote, laporan, validasi, tes.
7. **Fase 2**: ingest Instagram + crawler + ekstraksi Gemini.
8. **Fase 3**: Tanya AI.

## Glosarium

| Istilah | Arti |
| --- | --- |
| AYCE | All you can eat, makan sepuasnya dengan harga tetap |
| B1G1 | Beli 1 gratis 1 |
| Business Discovery API | API resmi Meta untuk membaca posting akun Instagram Business/Creator lain |
| DRAFT | Promo yang belum tayang karena keyakinan AI < 80%, menunggu Tinjauan AI |
| IDOR | Celah keamanan saat pengguna bisa mengakses data milik orang lain lewat id di URL |
| Ingest | Proses mengambil dan mengubah posting brand menjadi data promo |
| Keyakinan AI | Skor 0–100 dari Gemini tentang seberapa yakin data promo terbaca benar |
| Lonceng | Tombol simpan & ingatkan (di kartu promo) atau ikuti brand (di halaman brand) |
| RAG | Retrieval-augmented generation: AI menjawab berdasarkan data yang diambil dari database |
| REMOVED | Status promo yang dihapus admin karena laporan terbukti kesalahan sistem |
| Ringkasan harian | Satu email per hari berisi notifikasi yang tidak mendesak |
| Solve | Tombol admin untuk menutup laporan dan mengirim komentar ke pelapor |
