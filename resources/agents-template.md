# AGENTS.md — <Nama Proyek>

> Kontrak ringkas untuk AI coding agent. Baca dokumen di *On-Demand Index* **hanya** saat relevan dengan task aktif agar hemat token.

## 1. Ringkasan Proyek & Tech Stack
- **Aplikasi:** <1 kalimat tujuan aplikasi>
- **Frontend:** <misal: React + Vite / Next.js / SvelteKit / Flutter>
- **Backend & API:** <misal: Express / Hono / Laravel / Fastify>
- **Database & ORM:** <misal: PostgreSQL + Drizzle / SQLite>
- **Testing & Deploy:** <misal: Vitest + agent-browser / VPS Docker>

## 2. Build, Test & Lint Commands
```bash
# Install dependencies
<npm install>

# Jalankan mode dev
<npm run dev>

# Cek tipe / lint / test / build sebelum menandai task selesai
<npm run typecheck>
<npm run lint>
<npm run test>
<npm run build>
```

## 3. Konvensi Arsitektur
- Pisahkan kode UI, layanan integrasi API, logika bisnis/service, dan akses basis data.
- Ikuti pola penamaan dan struktur folder yang sudah ada sebelum membuat pola baru.
- Buat perubahan sekecil mungkin sesuai ruang lingkup task aktif.

## 4. Guardrails ("Jangan Lakukan Ini")
- Jangan hardcode API key, password, atau rahasia apa pun (selalu gunakan `.env` + `.env.example`).
- Jangan mengganti tech stack, library utama, atau struktur folder tanpa izin pengguna.
- Jangan mengerjakan fitur di luar `.studio/PRD.md` (patuhi bagian **Non-Goals**).
- Jangan menandai task selesai sebelum menjalankan perintah verifikasi di bagian 2.

## 5. On-Demand Knowledge Index
Baca file berikut **hanya ketika dibutuhkan** oleh task yang sedang dikerjakan:
- `.studio/PRD.md` — Spesifikasi lengkap (baca hemat token lewat `node $STUDIO prd --outline` lalu `--section <n>`).
- `.studio/wiki/` — Ringkasan codebase dan alur aplikasi (jika proyek eksisting).
- `DESIGN.md` — Sumber kebenaran visual untuk Stitch MCP dan UI.
- `docs/feature-map.md` — Diagram alur modul fitur, entitas data, dan integrasi eksternal.
- `docs/prompt-guide.md` — Panduan prompt bertahap untuk pengguna.
- `.studio/BOARD.md` & `.studio/board.html` — Status progres task saat ini.
