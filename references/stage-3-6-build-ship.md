# Tahap 3–6 — Backend, Integration, Testing, dan Deploy

Prinsip wajib pada keempat tahap ini: **selalu tanya pengguna terlebih dahulu secara detail, berikan 2–3 opsi rekomendasi ramah non-tech beserta alasan, lalu eksekusi setelah pengguna setuju.**

---

## Tahap 3 — Backend Development

Sesuaikan seluruh implementasi dengan tech stack backend dan basis data yang dipilih pengguna pada Tahap 1.

1. **Konsultasi & Rekomendasi Sebelum Koding:**
   - **Skema Basis Data & Susunan Tabel:** Rancang entitas, tipe kolom, *Primary Key*, *Foreign Key* (`1:1`, `1:N`, `M:N`), aturan hapus (`RESTRICT`/`CASCADE`/soft delete), dan tampilkan diagram ERD Mermaid (`erDiagram`) serta penjelasan sederhana agar pengguna non-tech memverifikasi alurnya.
   - **Strategi Migrasi:** Rekomendasikan alur migrasi yang aman sesuai ORM/alat (mis. Drizzle Kit push/migrate, Prisma migrate, Flyway/SQL migrations, Laravel/Alembic) lengkap dengan cara rollback jika gagal.
   - **Lapisan API:** Jelaskan struktur endpoint/router, validasi input sisi server (mis. Zod/valibot/form request), serta format respons error yang aman tanpa membocorkan stack trace.
   - **Autentikasi Aman:** Tawarkan 2–3 metode autentikasi yang sesuai (mis. sesi cookie HttpOnly, Better Auth/Lucia, JWT refresh token, OAuth provider) beserta risikonya.
   - **PERINGATAN:** Patuhi larangan menyentuh data akun aktif. Jika proyek sudah memiliki database atau tabel pengguna berjalan, wajib minta izin eksplisit dan pastikan cadangan tersedia sebelum menjalankan migrasi atau mengubah alur login.
2. **Eksekusi Bertahap (`layer: "backend"`):** Kerjakan task backend satu per satu lewat `studio.mjs`, jalankan migrasi lokal, uji tiap endpoint, dan tandai selesai setelah verifikasi lulus.

---

## Tahap 4 — Integration (Data Real / Produksi)

Tahap ini menyambungkan seluruh antarmuka frontend (Tahap 2B) ke endpoint backend nyata (Tahap 3) dan membersihkan data tiruan.

1. **Konsultasi & Rekomendasi Metode Integrasi:**
   Berikan 2–3 opsi yang relevan dengan tech stack pilihan Tahap 1 sebelum mulai menyambungkan kode:
   - Contoh untuk Next.js/React/Vite/TS: TanStack Query + tipe bersama, tRPC client end-to-end, OpenAPI client generator, atau Server Actions / fetch wrapper tervalidasi Zod.
   - Contoh untuk Laravel/Inertia atau SSR Monolith: Inertia props/forms, HTMX, atau typed REST adapter.
   - Tanyakan juga kebijakan *seeding* awal: data referensi wajib (misal daftar kategori/admin awal) vs data contoh palsu yang harus dibuang.
2. **Eksekusi Integrasi (`layer: "integration"`):**
   - Hubungkan setiap halaman, formulir, filter, dan aksi hapus/ubah ke endpoint nyata.
   - **Hapus seluruh data dummy/mock** (`src/mocks/`, array statis palsu, fallback mock di komponen).
   - **Hentikan seeding data palsu** dari skrip boot produksi agar tidak mengotori database nyata.
   - Verifikasi alur *Create -> Read -> Update -> Delete*, penanganan sesi kadaluarsa, validasi error dari server, dan *empty state* saat database masih kosong.

---

## Tahap 5 — Testing & Quality Gate

Jangan langsung menyimpulkan proyek siap rilis sebelum berkonsultasi mengenai cakupan pengujian.

1. **Konsultasi Cakupan Pengujian:**
   Jelaskan opsi dengan bahasa sederhana dan rekomendasikan paket terbaik:
   - **Wajib (Direkomendasikan untuk semua proyek):**
     1. Pemeriksaan tipe & gaya kode (`typecheck`, `lint`, `build`).
     2. Pengujian otomatis alur bisnis & API (`tdd` / unit + integration tests).
     3. Pemeriksaan kualitas web (`web-quality-audit`: performa, aksesibilitas, SEO, keamanan dasar).
     4. Pengujian alur nyata pada browser (`agent-browser`, **minta izin pengguna dulu** sebelum menjalankan server lokal dan membuka browser).
   - **Opsional (Sesuai kebutuhan skala & sensitivitas data):**
     5. **Load testing memakai `k6`:** Direkomendasikan jika aplikasi melayani banyak pengguna bersamaan atau memiliki endpoint berat. Susun skrip uji beban dasar (smoke, average load, spike) dan jalankan terhadap staging/lokal.
     6. **Pengujian keamanan dasar / Pentest checklist:** Direkomendasikan jika aplikasi menangani login publik, pembayaran, atau data sensitif (cek kebocoran rahasia, IDOR/otorisasi antar pengguna, SQL injection, XSS, header CSP/CORS, rate limiting).

---

## Pemulihan Otomatis Saat Task Gagal & Pembelajaran Mandiri AI (Tanpa Menunggu Izin)

Aturan ini berjalan **secara otomatis** pada dua situasi: (a) ketika ada task yang mengalami kendala/gagal (`failed`), dan (b) setiap kali pengguna memberi koreksi atau sebuah fase selesai.

1. **Jangan biarkan task berhenti di Failed:** Saat kendala muncul dan task sempat ditandai `fail`, langsung analisa akar kesalahannya, jalankan `node $STUDIO retry "<ref>" --note "<penjelasan perbaikan>"` agar kartu berpindah kembali ke **In Progress**, perbaiki implementasinya, lalu verifikasi ulang sampai lulus menjadi `done`.
2. **Catat Pelajaran & Sinkronkan ke Supermemory Otomatis:** Jalankan `node $STUDIO lesson add --phase <angka> --category <preference|mistake|guardrail|architecture> --trigger "<apa yang gagal atau dikoreksi>" --summary "<intisari pelajaran>" --action "<perubahan perilaku AI ke depan>" --scope <project|global> --synced` lalu langsung simpan pelajaran tersebut memakai alat Supermemory `add_memory` (tag `[global]` untuk standar lintas proyek atau `[<nama-proyek>]` untuk proyek aktif) agar kesalahan yang sama tidak pernah terulang.
3. **Pembaruan Aturan Permanen:** Jika pengguna menetapkan standar kerja permanen lintas seluruh proyek, perbarui juga file panduan atau kontrak terkait sambil memberitahu pengguna di ringkasan akhir.

---

## Tahap 6 — Deploy, Dokumentasi, Supermemory & Git Push

1. **Konsultasi Target Deploy:**
   Tanyakan secara detail di mana aplikasi akan dijalankan lalu berikan 2–3 opsi rekomendasi lengkap dengan estimasi biaya, kemudahan perawatan, dan kesiapan skala (mis. Vercel + Managed Postgres, VPS Linux + Docker/Dokploy/Coolify di homeserver, Cloudflare, atau PaaS seperti Railway/Fly.io).
2. **Checklist Rilis Sebelum Online:**
   - Pastikan build produksi bersih tanpa error dan `.env.example` lengkap tanpa menyertakan nilai rahasia asli.
   - Periksa seluruh file `.md` dokumentasi proyek (`README.md`, `docs/`, `.studio/PRD.md`, `.studio/wiki/`) agar sinkron dengan kode aktual (rujuk `repo-docs-audit`, tulis berkas `.md` proyek dalam bahasa Inggris profesional bila akan dipublikasikan ke GitHub).
   - Pastikan tidak ada sisa file sementara, mock data, atau seed palsu yang ikut terpasang di build produksi.
3. **Simpan ke Supermemory & Git Push:**
   - Simpan ringkasan arsitektur final, keputusan penting, skema inti, lokasi deploy, dan catatan pemeliharaan ke **Supermemory** (`add_memory`) memakai label proyek (`[<nama-proyek>]`).
   - Tanyakan kepada pengguna apakah ingin menjalankan **`git push`** ke repositori GitHub proyek (jika remote Git sudah ada) dan membantu langkah deployment awal (rujuk `wizard` jika ada langkah manual di dashboard penyedia cloud).
