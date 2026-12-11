# Feature Map & Flow Diagram — <Nama Proyek>

> Peta visual 3 elemen sebelum mulai koding: **Modul Fitur**, **Entitas Data**, dan **Integrasi Eksternal**.

## 1. Alur Utama Aplikasi (Modul Fitur)

```mermaid
flowchart TD
    U["Pengguna"] --> M1["Modul 1: ..."]
    M1 --> M2["Modul 2: ..."]
    M2 --> M3["Modul 3: ..."]
    M3 -.-> EXT["Integrasi Eksternal: ..."]
```

## 2. Daftar 3 Elemen Inti

### A. Modul Fitur
| Modul | Tugas Utama (Bahasa Sederhana) | Prioritas |
| :--- | :--- | :--- |
| `<Nama Modul>` | ... | MVP |

### B. Entitas Data (Data yang Disimpan)
| Entitas / Tabel | Menyimpan Apa? | Contoh Kolom Penting |
| :--- | :--- | :--- |
| `<nama_tabel>` | ... | `id`, `name`, `created_at` |

### C. Integrasi Eksternal
| Layanan | Dipakai Untuk | Kunci Rahasia (`.env`) |
| :--- | :--- | :--- |
| `<Mis: Midtrans / Resend / None>` | ... | `<NAMA_ENV_VAR>` |
