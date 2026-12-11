# Panduan Prompt Fullstack Studio — <Nama Proyek>

Gunakan prompt di bawah ini secara berurutan agar agen AI bekerja rapi, bertanya dulu sebelum mengambil keputusan besar, dan selalu terverifikasi.

## Tahap 1 — Planning & Kunci Tech Stack
> "Gunakan skill fullstack-studio Tahap 1. Tolong wawancara saya secara detail untuk menyusun PRD lengkap, Non-Goals, diagram alur, dan memilih 7 lapis tech stack beserta rekomendasinya sebelum membuat Kanban."

## Tahap 2A — Frontend Prototype (DESIGN.md -> Stitch)
> "Masuk Tahap 2A. Tolong susun DESIGN.md terlebih dahulu berdasarkan preferensi saya, minta persetujuan, lalu kirim ke Stitch MCP untuk membuat prototipe layar inti."

## Tahap 2B — Frontend Code (Data Tiruan)
> "Prototipe Stitch sudah cocok. Masuk Tahap 2B: pasang framework sesuai tech stack pilihan kita, bangun seluruh halaman memakai data tiruan tanpa backend dulu, lalu berhenti pada checkpoint agar saya bisa mengecek tampilannya."

## Tahap 3 — Backend Development
> "Tampilan frontend sudah oke. Masuk Tahap 3: jelaskan rancangan skema database, susunan tabel, migrasi, API layer, dan autentikasi aman beserta rekomendasinya, tunggu persetujuan saya, lalu kerjakan task backend."

## Tahap 4 — Integration (Data Real / Produksi)
> "Masuk Tahap 4. Tawarkan opsi integrasi yang sesuai dengan tech stack kita, tunggu pilihan saya, lalu sambungkan semua UI ke endpoint nyata dan hapus seluruh data dummy serta hentikan seeding palsu."

## Tahap 5 — Testing & Quality Gate
> "Masuk Tahap 5. Tanyakan cakupan pengujian kepada saya (tes otomatis, audit kualitas web, QA browser, serta k6 atau pentest dasar jika perlu) lalu jalankan verifikasi sesuai pilihan saya."

## Tahap 6 — Deploy & Simpan ke Supermemory
> "Masuk Tahap 6. Berikan rekomendasi target deploy yang cocok, verifikasi build produksi, sinkronkan seluruh dokumentasi, simpan ringkasan proyek ke Supermemory, lalu tanyakan izin sebelum git push."
