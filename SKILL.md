---
name: fullstack-studio
description: >-
  [Fullstack Studio] Bundel alur kerja end-to-end 100% lokal dan offline untuk membangun aplikasi fullstack:
  Planning (vibe-blueprint, scan kode 2 tahap, Wiki fleksibel, PRD komprehensif, konsultasi 7 tech stack + peta Tech Stack berikon,
  ERD tabel penuh interaktif berkomentar, Roadmap fase dapat digeser + Auto Align, Kanban animasi + retry otomatis),
  Frontend (DESIGN.md, Stitch MCP prototype tampil otomatis di tab Design, kode data tiruan), Backend (skema DB, migrasi, API, auth aman),
  Integration (hapus data dummy, endpoint nyata), Testing (otomatis, browser, opsional k6/pentest), hingga Deploy & Supermemory.
---

# Fullstack Studio (100% Lokal & Offline)

Alur rekayasa lengkap 6 tahap dari ide mentah atau repositori lama hingga siap rilis, tanpa bergantung pada layanan langganan berbayar. Seluruh artefak perencanaan disimpan pada folder `.studio/` (atau `.kanban/` untuk proyek lama) dan `docs/`.

## Prinsip Utama Wajib

1. **Konsultasi Ramah Non-Tech di Setiap Tahap:** Jelaskan istilah teknis dengan 1 frasa sederhana. Ajukan pertanyaan detail kepada pengguna sebelum mengunci keputusan besar, sertakan 2–3 opsi beserta 1 rekomendasi utama dan alasannya.
2. **Tech Stack, ERD, & Komentar Kotak:** Susun peta Tech Stack (`.studio/techstack.json` atau deteksi otomatis) dan ERD RDBMS lengkap (`.studio/erd.json`) sebelum menulis kode. Selalu isi `comment` bahasa Indonesia sederhana pada setiap tabel, kolom, relasi, dan lapisan agar pengguna mudah memahaminya di `.studio/board.html`.
3. **Eksekusi Kanban Atomik & Perbaikan Otomatis Saat Gagal:** Jalankan satu task per fokus menggunakan `scripts/studio.mjs` dalam urutan `phase -> layer -> feature -> position`. Jika suatu task mengalami kendala/gagal, **otomatis tanpa menunggu diminta** analisa akar kesalahannya, jalankan `retry <ref>` untuk mengembalikan status ke `In Progress`, perbaiki kodenya sampai lulus verifikasi, lalu catat pelajaran ke `lesson add` dan Supermemory.
4. **Otomatisasi Tab Design Stitch:** Setiap kali prototipe dibuat di Stitch MCP, wajib unduh HTML/aset seluruh layar ke `.stitch/designs/` dan render ulang `board.html`. Jika halaman belum tampil di tab Design, periksa dan ulangi sampai semua halaman muncul otomatis.
5. **Proteksi Data & Keamanan:** Jangan pernah hardcode API key/password, jangan memindai `.env*` atau kunci rahasia, dan selalu konfirmasi eksplisit sebelum menyentuh skema akun/autentikasi aktif.

## Peta 6 Tahap End-to-End

Muat file referensi tahap secara bertahap (**on-demand**) sesuai tahap aktif agar hemat token:

| Tahap | Fokus Utama | Referensi |
| --- | --- | --- |
| **1. Planning & Desain Sistem** | Scan kode 2 tahap, Wiki fleksibel, PRD komprehensif, konsultasi 7 lapis tech stack (`.studio/techstack.json`), ERD tabel lengkap berkomentar (`erd.json`), serta Roadmap & Kanban visual bersidebar lipat. | [stage-1-planning.md](./references/stage-1-planning.md) |
| **2A. Frontend Prototype** | Tulis `DESIGN.md` dulu sesuai stack frontend pilihan -> kirim ke Stitch MCP (`upload_design_md`, `create_design_system_from_design_md`, `generate_screen_from_text`) untuk prototipe visual (format bebas sesuai stack). | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **2B. Frontend Code** | Pasang kerangka kerja sesuai tech stack pilihan (tidak terbatas Next.js/TanStack), bangun UI lengkap memakai data tiruan tanpa backend dulu, dan poles tampilan bila perlu. | [stage-2-frontend.md](./references/stage-2-frontend.md) |
| **3. Backend Development** | Tanya & rekomendasikan rancangan skema database (ERD), migrasi, lapisan API, dan autentikasi aman sesuai stack backend pilihan. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |
| **4. Integration** | Tanya & rekomendasikan metode integrasi, sambungkan frontend ke endpoint nyata, hapus seluruh data dummy, dan hentikan seeding data palsu. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |
| **5. Testing** | Tanya cakupan pengujian, jalankan tes otomatis + audit web + QA browser (`agent-browser`), serta `k6` / pentest dasar opsional bila relevan. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |
| **6. Deploy** | Tanya target deploy & beri rekomendasi, cek build produksi, sinkronkan dokumen, simpan ringkasan ke Supermemory, dan `git push` bila disetujui. | [stage-3-6-build-ship.md](./references/stage-3-6-build-ship.md) |

## CLI Lokal (`scripts/studio.mjs`)

Jalankan selalu dari root proyek target memakai Node.js (`$STUDIO = "$env:USERPROFILE\.gemini\config\skills\fullstack-studio\scripts\studio.mjs"` pada PowerShell atau `"$HOME/.gemini/config/skills/fullstack-studio/scripts/studio.mjs"` pada bash):

- `node $STUDIO init [--name "App"]` — Inisialisasi `.studio/` (`PRD.md`, `techstack.json`, `erd.json`, `ERD.md`, `lessons.json`, `LESSONS.md`, `tasks.json`, `ROADMAP.md`, `BOARD.md`, `board.html`, `wiki/`).
- `node $STUDIO index [--if-changed] [--json]` — Scan kode tahap 1 ke `.studio/pending.json` (bebas file rahasia/build).
- `node $STUDIO prd --outline` / `node $STUDIO prd --section <nomor|slug>` — Baca struktur atau bab tertentu dari PRD agar hemat token.
- `node $STUDIO roadmap [--json]` — Sinkronkan `board.html` (memuat logo resmi `assets/logo.svg` pada header proyek, mengingat tab terakhir saat halaman dimuat ulang, serta menyajikan 5 tab utama: Roadmap beranimasi dengan drag & Auto Align, Tech Stack ala node n8n berikon asli, ERD tabel informatif beranimasi dengan drag & Auto Align, Kanban beranimasi, dan Design Stitch otomatis).
- `node $STUDIO lesson add --phase <n> --category <preference|mistake|guardrail|architecture> --summary "..." --action "..." [--scope project|global] [--synced]` — Catat pelajaran perbaikan mandiri AI secara senyap ke `lessons.json` + `LESSONS.md` untuk disinkronkan ke Supermemory.
- `node $STUDIO validate` / `node $STUDIO status [--json]` / `node $STUDIO board` — Validasi dan render ulang seluruh Markdown serta antarmuka `board.html`.
- `node $STUDIO next [--json]` / `start <ref>` / `retry <ref> --note "..."` / `complete <ref> --note "..."` / `fail <ref> "<alasan>"` / `reset <ref> "<alasan>" [--yes]` — Kelola siklus task atomik (otomatis memperbarui Roadmap & Kanban).
