# Tahap 2 — Frontend Development (2A Prototype + 2B Code)

Tahap Frontend terbagi menjadi dua gerbang yang berurutan: mengunci prototipe desain visual terlebih dahulu (2A), lalu membangun kode UI dengan data tiruan tanpa backend (2B).

## Tahap 2A — Frontend Prototype (`DESIGN.md` -> Stitch MCP)

Jalankan tahap ini setelah tech stack frontend disetujui pada Tahap 1. Format hasil prototipe menyesuaikan tech stack pilihan pengguna dan **tidak wajib** berupa HTML dan CSS murni (bisa berupa React/TSX, Tailwind, Vue, Flutter, atau aset Stitch sesuai target stack).

1. **Tanyakan preferensi visual pengguna secara singkat (jika belum terkunci di PRD):**
   - Suasana antarmuka (misal bersih minimal, padat data seperti dashboard SaaS, hangat editorial, atau gelap modern).
   - Warna utama merek, jenis huruf yang disukai, atau referensi website/aplikasi yang diinginkan.
2. **Tulis `DESIGN.md` terlebih dahulu:**
   - Susun file `DESIGN.md` di root proyek (atau `.studio/DESIGN.md`) berisi Visual Theme & Atmosphere, Color Palette + kode Hex + peran fungsi, Typography Rules, Component Stylings, dan Layout Principles.
   - Tunjukkan ringkasan `DESIGN.md` kepada pengguna untuk disetujui sebelum dikirim ke Stitch.
3. **Kirim `DESIGN.md` ke Stitch MCP & buat prototipe visual:**
   - Rujuk alur skill `stitch-ui-workflow` dan `stitch-generate-design`:
     - Pilih atau buat proyek Stitch (`list_projects` / `create_project`).
     - Panggil `upload_design_md` dengan konten `DESIGN.md` (base64 UTF-8).
     - Panggil `create_design_system_from_design_md` agar sistem desain resmi terbentuk pada Stitch.
     - Panggil `generate_screen_from_text` dengan prompt terstruktur (tanpa mengulang kode hex agar tidak bentrok dengan Design System proyek) untuk menghasilkan layar inti sesuai target `deviceType` (`DESKTOP`, `MOBILE`, `TABLET`, `AGNOSTIC`).
     - Unduh **seluruh** HTML layar yang sudah dibuat memakai `download_file` Stitch MCP ke `.stitch/designs/<screenId>.html`, lalu jalankan `node $STUDIO board` agar setiap halaman langsung tampil otomatis pada tab **Design** di `.studio/board.html`.
     - **Verifikasi Wajib Otomatis:** Pastikan `.stitch/designs/` terisi file `.html` (atau gambar) sesuai jumlah layar di `.stitch/metadata.json`. Jika belum muncul di tab Design, langsung unduh ulang yang kurang dan jalankan `node $STUDIO board` sampai seluruh halaman tampil tanpa perlu diminta ulang oleh pengguna.
     - Lakukan `edit_screens` atau `generate_variants` bila pengguna meminta revisi visual, lalu unduh ulang file HTML terbarunya dan jalankan `node $STUDIO board`.
4. **Gerbang Persetujuan 2A:** Pastikan pengguna menyetujui hasil prototipe layar pada Stitch sebelum menulis kode aplikasi di Tahap 2B.

## Tahap 2B — Frontend Code (Framework Pilihan + Data Tiruan)

Bangun antarmuka menggunakan **tech stack frontend yang sudah disepakati pada Tahap 1** (bukan terpaku pada Next.js atau TanStack saja).

1. **Siapkan proyek frontend:** Scaffold atau verifikasi proyek sesuai stack pilihan (Next.js, Vite + React/Vue/Svelte, Astro, Laravel Blade/Inertia, Nuxt, Flutter, atau stack lainnya) serta terapkan token warna, huruf, dan spasi dari `DESIGN.md`.
2. **Bangun UI per task (`layer: "frontend"`):**
   - Pecahkan antarmuka menjadi komponen modular yang rapi dan responsif untuk desktop serta mobile (rujuk `responsive-design` dan `frontend-tailwind`/`shadcn-ui` bila memakai Tailwind).
   - **Gunakan data tiruan/mock lokal saja:** Simpan data contoh pada file mock terpisah yang mudah dihapus nanti (misal `src/mocks/`), dengan bentuk struktur (*contract/DTO*) yang cocok dengan rancangan API pada Tahap 1 & Tahap 3.
   - Sertakan seluruh state UI nyata: *loading skeleton*, *empty state*, *validation error*, dan *success feedback*.
   - **Jangan** membuat migrasi database atau logika server nyata pada tahap ini agar antarmuka cepat diuji dan direvisi pengguna.
3. **Poles & Audit Tampilan (Opsional sesuai pilihan):**
   - Jika proyek berupa dashboard SaaS atau aplikasi web interaktif, gunakan `impeccable` (`/impeccable critique`, `polish`, `audit`) untuk membersihkan tata letak dan kontras.
   - Jika proyek berupa halaman profil perusahaan/landing page, gunakan `design-taste-frontend`.
    - **Anti-slop (opsional, hanya bila sudah terpasang):** Jika skill `antislop` tersedia, muat sesuai kebutuhan. `antislop-ui` untuk warna, tata letak, komponen, dan gerak. `antislop-human` untuk kontras, keyboard, dan fokus. `antislop-layoutmobile` untuk tata letak responsif. `antislop-copywriting` untuk teks antarmuka. `antislop-code` untuk membersihkan komentar kode. `antislop-pixel` hanya bila pengguna ingin meniru UI dari gambar atau tautan. Jika tidak terpasang, lewati tanpa error dan jangan mengunduhnya sendiri.
4. **Checkpoint Lapisan Frontend:** Setelah semua task `layer: "frontend"` berstatus `done`, berhentikan eksekusi sejenak, jalankan server lokal hanya bila pengguna meminta atau izinkan pengguna mengecek langsung di browser, lalu tunggu konfirmasi sebelum masuk ke Tahap 3.
