# Tahap 1 — Planning Komprehensif (Vibe Pack + Index + Wiki + PRD + 7 Stack + Kanban)

Selesaikan seluruh gerbang perencanaan berikut secara berurutan sebelum menulis kode fitur. Gunakan `ask_question` atau daftar bernomor yang selalu memuat opsi rekomendasi agar pengguna non-tech mudah memilih.

## 1.1 Proyek Baru vs Proyek Eksisting (Scan 2 Tahap & Wiki Fleksibel)

- **Jika proyek baru dari nol:** Langsung masuk ke wawancara PRD dan Vibe Pack (langkah 1.2–1.4).
- **Jika repositori sudah memiliki kode (Reverse Planning):**
  1. **Pass 1 (Metadata Scan):** Jalankan `node $STUDIO index --json` untuk menghasilkan `.studio/pending.json`. Skrip otomatis melewati `.env*`, kunci rahasia, `node_modules`, `.git`, dan folder build.
  2. **Pass 2 (Ringkasan Bahasa Indonesia):** Baca file yang tercantum di `pending.json` lalu tulis `.studio/summaries.json` (format objek datar ber-key path file berisi `summary` 1–3 kalimat Bahasa Indonesia dan opsional `sections[]` simbol penting; jangan pernah menyimpan kode mentah atau rahasia).
  3. **Wiki Proyek (`.studio/wiki/`):** Susun 3 halaman inti secara bawaan (`01-repository-overview.md`, `02-app-overview.md`, `03-user-flows.md`). Jika pengguna meminta halaman tambahan (misal modul API, arsitektur keamanan, skema pembayaran, atau panduan operasional), buat halaman tambahan tanpa batas jumlah sesuai permintaan pengguna.

## 1.2 Wawancara PRD Komprehensif (`.studio/PRD.md`)

Gunakan [resources/prd-template.md](../resources/prd-template.md) sebagai titik awal, namun **jangan batasi PRD hanya 7 bagian** bila proyek membutuhkan bab tambahan. Selalu ajukan pertanyaan mendalam kepada pengguna (dapat memanfaatkan gaya `grilling` atau `ask_question`) hingga seluruh aspek jelas:

1. Masalah utama, tujuan bisnis, dan indikator sukses MVP.
2. Peran pengguna (*roles*) beserta hak akses masing-masing.
3. Rincian fitur per skenario (*"Pengguna menekan X -> sistem melakukan Y"*), kasus pinggiran (*edge cases*), dan kebutuhan data tiap layar.
4. **Non-Goals (Yang Sengaja TIDAK Dibuat Dulu)** untuk mencegah pelebaran ruang lingkup dan menjaga hemat token.
5. Kebutuhan tambahan jika relevan: aturan bisnis khusus, laporan, notifikasi, impor/ekspor, integrasi pihak ketiga, atau kebijakan retensi data.

Saat mengeksekusi task nantinya, baca PRD secara hemat token memakai:
- `node $STUDIO prd --outline` untuk melihat daftar bab dan jumlah karakter.
- `node $STUDIO prd --section <nomor|slug>` untuk membaca bab yang relevan saja.

## 1.3 Konsultasi 7 Lapis Tech Stack (Wajib Tanya & Beri Rekomendasi)

Sebelum mengunci spesifikasi arsitektur, tanyakan preferensi pengguna untuk ketujuh komponen berikut. Sajikan 2–3 pilihan per bagian beserta kelebihan, kekurangan, perkiraan biaya operasional, dan 1 rekomendasi utama:

1. **Frontend:** Framework UI & styling (mis. Next.js, Vite + React/Vue/Svelte, Astro, React Native/Flutter, dll.).
2. **Backend:** Runtime & framework logika server (mis. Next.js Route Handlers/Server Actions, Express/Hono/Fastify, Laravel, Go/Rust, atau BaaS seperti Supabase).
3. **Database & ORM:** Penyimpanan utama & alat akses data (mis. PostgreSQL + Drizzle/Prisma, SQLite/LibSQL, MySQL, dll.; sertakan alasan jelas bila memilih non-RDBMS).
4. **Backend API Layer:** Gaya komunikasi data (mis. REST JSON, tRPC end-to-end type-safe, GraphQL, atau Server Actions).
5. **Integrasi Frontend & Backend:** Cara menghubungkan UI ke API (mis. TanStack Query, SDK client generator/OpenAPI, tRPC client, fetch + Zod schema bersama).
6. **Testing:** Strategi uji otomatis & QA (mis. Vitest/Jest + Playwright/agent-browser, plus opsional `k6` load test & pentest dasar).
7. **Deploy & Hosting:** Target rilis (mis. VPS Linux/Docker + Reverse Proxy, Vercel/Cloudflare, Coolify/Dokploy di homeserver, atau PaaS terkelola).

## 1.3A Panduan Pemilihan RDBMS Ramah Non-Tech

Saat membantu pengguna memilih basis data pada poin 3 di atas, gunakan 4 pertanyaan sederhana: (1) apakah data memiliki transaksi dan relasi antartabel seperti user, stok, pesanan, atau pembayaran? (2) di mana aplikasi akan di-hosting? (3) seberapa besar lalu lintas awal? (4) apa stack backend utamanya?

| Pilihan | Cocok Untuk | Kelebihan Utama | Catatan |
| --- | --- | --- | --- |
| **PostgreSQL** *(Rekomendasi Utama)* | Aplikasi web/SaaS, gudang, kasir, hak akses ketat, fitur AI/pencarian. | Integritas relasi paling kuat, kaya fitur, mendukung kolom JSONB bila butuh data fleksibel. | Pilihan aman jangka panjang untuk Next.js, Node.js, Go, maupun Docker homeserver. |
| **MySQL / MariaDB** | Sistem bisnis berbasis Laravel/PHP, toko online klasik, shared hosting. | Ringan, dikenal luas, dukungan panel server VPS/cPanel sangat merata. | Sangat ideal bila stack backend memakai Laravel atau server lama sudah memasang MariaDB. |
| **SQLite / LibSQL** | Aplikasi lokal, ekstensi browser, tool pribadi, atau MVP trafik awal. | Cukup satu file tanpa instalasi server DB terpisah, cepat, cadangan sangat mudah. | Kurang cocok jika banyak server berbeda menulis data bersamaan sangat padat. |
| **NoSQL (MongoDB / Firebase)** | Catatan log bebas, sesi chat sementara, data tanpa bentuk kolom tetap. | Fleksibel tanpa skema kaku di awal. | Tidak disarankan untuk data keuangan/stok karena rawan data yatim atau tidak sinkron. |

## 1.4 Vibe Pack, Peta Tech Stack, & ERD Berkomentar

Lengkapi dokumen pendukung proyek serta diagram visual interaktif agar terbit di `.studio/board.html`:

1. **`docs/feature-map.md`** menggunakan [resources/feature-map-template.md](../resources/feature-map-template.md).
2. **`docs/prompt-guide.md`** menggunakan [resources/prompt-guide-template.md](../resources/prompt-guide-template.md).
3. **Kontrak Root (`AGENTS.md` atau `GEMINI.md`, target <= 120 baris):** Hormati file kontrak yang sudah ada di root repositori (jangan membuat `AGENTS.md`/`CLAUDE.md` baru jika repositori sudah mengunci `GEMINI.md`). Gunakan struktur [resources/agents-template.md](../resources/agents-template.md).
4. **Peta Tech Stack (`.studio/techstack.json`):** Susun atau sesuaikan ringkasan lapisan teknologi memakai format [resources/techstack-schema.json](../resources/techstack-schema.json) lengkap dengan ikon tiap alat dan garis keterkaitan antar lapis (`frontend`, `api-auth`, `backend`, `database`, `integration-testing`, `deploy`). Jika berkas belum dibuat, `studio.mjs` juga dapat mendeteksinya otomatis dari `package.json`, `Cargo.toml`, `composer.json`, dan `PRD.md`.
5. **Desain ERD RDBMS (`.studio/erd.json` -> `.studio/ERD.md`):** Ikuti format [resources/erd-schema.json](../resources/erd-schema.json). Cantumkan `engine` dan `engineReason`, daftar `tables[]` beserta kolom `pk`/`fk`/`unique`, serta `relations[]` (`1:1`, `1:N`, `M:N`). **Wajib isi `comment` sederhana pada setiap tabel, kolom, dan relasi** sebelum membuat migrasi atau kode backend.

## 1.5 Pecah Tugas Kanban Atomik & Roadmap Tersinkron

1. Inisialisasi `.studio/` memakai `node $STUDIO init --name "<Nama Proyek>"` bila belum ada.
2. Pecah seluruh fitur PRD ke `.studio/tasks.json` mengikuti [resources/tasks-schema.json](../resources/tasks-schema.json). Isi daftar `subFeatures[]` (2–6 sub-fitur ringkas) pada tiap fitur di `features[]` agar peta **Roadmap** menampilkan struktur 4 kolom (*Proyek -> Fitur -> Sub-Fitur -> Tasks*) dengan jelas. Atur `phase` (1..N) dan `layer` berurutan: `prototype` -> `frontend` -> `backend` -> `integration` -> `testing` -> `deploy` (plus `infra` bila perlu).
3. Jika proyek sudah memiliki task `done`, pertahankan task `done` tersebut—jangan hapus atau reset tanpa konfirmasi.
4. Jalankan `node $STUDIO validate` lalu `node $STUDIO roadmap` dan `node $STUDIO status` untuk menyinkronkan `.studio/ROADMAP.md`, `.studio/ERD.md`, `.studio/BOARD.md`, dan ruang kerja interaktif `.studio/board.html` (memuat 5 tab utama: Roadmap dengan drag & Auto Align, Tech Stack dengan ikon & animasi koneksi, ERD tabel lengkap dengan drag & Auto Align, Kanban beranimasi, serta Design Stitch beserta panel samping yang dapat diminimize).
5. Tawarkan pengguna membuka `.studio/board.html` di browser, memeriksa kartu Tech Stack/ERD beserta komentarnya, atau mengirim koreksi sebelum masuk ke Tahap 2A.
