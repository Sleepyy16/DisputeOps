# DESIGN.md — Sistem Visual DisputeOps Agent (v2)

Sumber tunggal untuk tampilan **DisputeOps Agent**: warna, tipografi, lapisan, grid, instrumen *Fraud Risk* & *Live Trace*, tokoh agen **Perisai-Mata**, gerak hidup, interaksi, dan bahasa.
Perilaku teknis, arsitektur komponen, dan desain per halaman ada di [FRONTEND.md](FRONTEND.md). Jika keduanya berbeda soal **tampilan atau gerak**, dokumen ini yang menang.

> **Status:** v2 (Anti-AI-Slop — Panggung Instrumen + Gaya B), 24 Desember 2026.
> **Arah Visual:** Halaman terang bernuansa alabaster hangat (`#F6F4EF`) yang tenang seperti meja kerja operasional; data investigasi agen tampil di **panggung gelap** (`#16191D`) seperti alat ukur presisi yang hidup bersama tokoh **Perisai-Mata**.
> **Target:** Juara 1 Tech League 2026 — Cabang *Software Development* (GDG on Campus IPB University).
> **Urutan otoritas:** `prd_disputeops_agent_v1.md` > `DESIGN.md` / `FRONTEND.md` > selera implementasi.

---

## 1. Konsep & Arah

**Satu ide:** setiap komplain pembeli dibedah di atas **satu meja investigasi transparan** yang memisahkan secara tegas antara **kerja otonom agen** (di panggung gelap) dan **keputusan akhir manusia** (di gerbang HITL terang).

**Lima prinsip desainer (anti-AI-slop):**
1. **Satu bintang per layar.** Di ruang investigasi, bintangnya adalah **Panggung Gelap** (angka skor 88px, meter 20-sel, *Live Trace*, dan Perisai-Mata). Elemen lain mengalah.
2. **Warna = sinyal risiko & status.** Tidak ada ungu AI, gradasi pelangi, *glassmorphism*, atau *glow* neon. Warna jenuh hanya untuk 3 sinyal: Aman (`safe`), Perlu Tinjauan (`caution`), dan Risiko Tinggi (`risk`).
3. **Sebab-akibat terlihat dan terasa.** Setiap *tool calling* yang selesai langsung menggambar konektor SVG, menyapu foto bukti dengan *scanline* 2px, mengisi meter 20-sel, menggulir angka skor, dan mengubah ekspresi tokoh.
4. **Kendali manusia selalu berjarak satu pandangan.** Gerbang HITL terkunci saat agen bekerja, lalu terbuka tegas begitu status mencapai `AWAITING_APPROVAL`.
5. **Tenang di luar, hidup di dalam.** Tata letak antrean tenang dan rapi; kehidupan hanya ada di panggung dan tokoh.

---

## 2. Warna

### 2.1 Permukaan Terang (70% layar)
| Token | Hex | Dipakai untuk |
| :--- | :--- | :--- |
| `--bg` | `#F6F4EF` | Latar halaman utama (alabaster hangat) |
| `--band` | `#ECE8DF` | Wadah *segmented switcher*, latar bobot netral, `::selection` |
| `--surface` | `#FFFFFF` | Panel L2, Gerbang HITL, badan tokoh, tombol sekunder |
| `--border` | `#DCD7CC` | Garis rambut 1px, pemisah baris, garis input |
| `--ink` | `#181A1F` | Teks utama, tombol primer, garis luar tokoh |
| `--ink-2` | `#5C616B` | Teks sekunder, metadata, label, *timestamp* |
| `--on-ink` | `#FFFFFF` | Teks di atas tombol `--ink` |

### 2.2 Panggung Gelap (20% layar)
| Token | Nilai | Dipakai untuk |
| :--- | :--- | :--- |
| `--stage` | `#16191D` | Latar panggung instrumen investigasi |
| `--stage-well` | `#0F1114` | Wadah 20-sel meter, kartu langkah *trace*, inspektor JSON |
| `--stage-line` | `#2D323A` | Garis rambut 1px, konektor *trace* belum aktif |
| `--on-stage` | `#F2F0EB` | Teks utama, angka skor netral, nama *tool* |
| `--on-stage-2` | `#9DA3AE` | Label, satuan `/100`, latensi (`ms`), skala meter |
| `--sheen` | `rgba(255,255,255,.20)` | Kilau 2px di sisi atas setiap sel meter yang menyala |

### 2.3 Warna Sinyal Fungsional (10% layar)
| Sinyal | Rentang Skor | Ramp Terang (teks / latar) | Ramp Panggung (`stage`) |
| :--- | :--- | :--- | :--- |
| **Klaim Valid (`safe`)** | 0–34 | `#2E8B67` / `#EBF5F0` | `#4EC393` |
| **Perlu Tinjauan (`caution`)** | 35–64 | `#C98A1F` / `#FAF3E6` | `#E8B24A` |
| **Risiko Tinggi (`risk`)** | 65–100 | `#C4432D` / `#FBECE9` | `#EC6B52` |

---

## 3. Tipografi

Font dimuat via `next/font/google` (*self-hosted*): **Gabarito** (tampilan & angka), **Plus Jakarta Sans** (teks antarmuka), dan **JetBrains Mono** (ID tiket, resi, latensi, dan JSON).

| Peran | Font | Desktop | Mobile | Bobot | LH | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Angka panggung** (*Fraud Score*) | Gabarito | 88px | 60px | 700 | 0.90 | `-0.045em` |
| Satuan `/100` | Gabarito | 33px | 22px | 600 | 1.00 | `0` |
| Judul kasus (`h1`) | Gabarito | 34px | 26px | 700 | 1.15 | `-0.025em` |
| Angka metrik panggung | Gabarito | 24px | 22px | 700 | 1.10 | `-0.02em` |
| Judul panel (`h2`) | Gabarito | 19px | 18px | 700 | 1.25 | `-0.015em` |
| Teks utama | Plus Jakarta Sans | 15px | 15px | 400 | 1.55 | `0` |
| Tombol & label | Plus Jakarta Sans | 14px | 14px | 600 | 1.35 | `0` |
| Log JSON, Resi, Latensi | JetBrains Mono | 13px | 13px | 400 | 1.50 | `0` |

**Aturan:** Semua angka wajib `font-variant-numeric: tabular-nums`. Format Indonesia: rupiah `Rp 245.000`, jam titik `14.08 WIB`, judul `text-wrap: balance`, paragraf `max-width: 64ch`.

---

## 4. Lapisan, Bentuk, Garis, Bayangan

* **L0 (`--bg`):** Latar halaman polos tanpa grid/tekstur.
* **L2 (`--surface` + `1px solid --border`):** Panel bukti, rincian skor, gerbang HITL, log audit. Radius `16px`. Tidak ada panel di dalam panel.
* **L3 (`--stage` + `inset 0 1px 0 rgba(255,255,255,.06)`):** Panggung gelap. Radius `24px` (mobile `18px`). Tanpa bayangan luar.
* **L4 (Mengambang):** *Tooltip* pin bukti, modal simulasi tiket, *toast*. Satu-satunya lapisan yang memakai bayangan (`0 4px 16px rgba(24,26,31,.08)`).
* **Tombol:** Pil penuh (`999px`), tinggi `46px` (primer) / `44px` (sekunder). **Tidak ada border kiri berwarna** pada kartu mana pun.

---

## 5. Grid & Tata Letak (12 Kolom)

* **Kontainer:** `max-width: 1200px`, *gutter* `24px`, padding samping `24px` desktop / `16px` mobile.
* **Pembagian kolom ruang investigasi:**
  * Kepala halaman: `8 + 4` (judul & ringkasan kiri, tombol primer kanan).
  * Panggung Gelap: `12` penuh, dengan grid internal `9 + 3` (instrumen kiri, tokoh + metrik kanan).
  * Area kerja bawah panggung: `7 + 5` (Bukti Foto + Rincian Skor di kiri; Gerbang HITL + Log Audit di kanan).
* **Bilah atas (64px):** Logo Perisai-Mata kiri, *segmented ticket switcher* tengah, label `Data contoh` + tombol `Kurangi gerak` kanan.

---

## 6. Anatomi Panggung Instrumen & Tokoh Perisai-Mata

### 6.1 Instrumen Panggung (`stage`)
1. **Angka Skor Raksasa + Zona:** Digit 88px bergulir (*rolling*) dan memantul sekali (`scale 1 → 1.06 → 1`) jika melewati ambang risiko tinggi (`> mediumRiskMaxScore`, default `65`).
2. **Meter Risiko 20-Sel:** 20 sel vertikal di dalam `--stage-well` (`height: 44px`), menyala berurutan dengan kilau `--sheen` 2px di sisi atas, dilengkapi *tick* skala dinamis `0 · 34 · 64 · 100` mengikuti kebijakan toko.
3. **Alur *Live Trace* 4-Langkah:** 4 kartu *tool* (`check_courier_tracking`, `query_order_and_buyer`, `analyze_evidence_photo`, `check_store_policy`) dihubungkan garis SVG (`stroke-dashoffset`). Mengklik langkah yang selesai membuka inspektor JSON *inline* di dalam `--stage-well`.

### 6.2 Tokoh Agen: Perisai-Mata (SVG 96×114)
Digambar sendiri sebagai SVG murni (`shape-rendering: geometricPrecision`) dengan badan perisai putih, *fill* level internal yang naik-turun sesuai status, dan 6 ekspresi reaktif:
* **`idle`:** Mata titik berkedip tiap 4,5 detik + napas halus `scaleY(1 → 1.018)`.
* **`scanning`:** Mata melirik kiri–kanan mengikuti proses *tool calling*.
* **`alert`:** Mata membesar + mulut `o` + getar horizontal `±3px` saat risiko tinggi.
* **`safe`:** Senyum ramah + isi hijau `safe-stage`.
* **`waiting`:** Mata melirik ke arah Gerbang HITL.
* **`resolved`:** Mata lengkung lega (`^ ^`) + lompat pegas `translateY(-8px)`.

---

## 7. Kepribadian Gerak & Aksesibilitas

* **Kurva:** `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)` dan `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`.
* **Momen wajib:** (1) Garis konektor *trace* tergambar `320ms`; (2) *Scanline* 2px menyapu foto bukti `750ms` lalu memunculkan pin `01`/`02`; (3) Angka bergulir `680ms` + pantulan ambang 70; (4) Stempel `TEROTORISASI` mendarat `300ms` dengan *spring*.
* **Ramah GPU:** Hanya menganimasikan `transform`, `opacity`, `stroke-dashoffset`, dan `background-color`.
* **Kontrol `Kurangi gerak`:** Mematikan seluruh animasi berulang dan transisi panjang secara instan, menghormati `prefers-reduced-motion: reduce`.

---

## 8. Bahasa & Polesan Akhir

* **Suara:** Ringkas, operasional, tanpa tanda seru berlebihan, tanpa emoji di UI, dan tanpa kata hiperbolis (*"revolusioner"*, *"magis"*).
* **Label tombol menyebut hasil:** `Jalankan investigasi`, `Tolak klaim & kirim bukti`, `Cairkan refund Rp 118.000`, `Ubah keputusan`.
* **Footer status:** Satu baris tenang — `Agen: Gemini + Fallback lokal · Gerbang HITL: Aktif · Data sintetis untuk demo`.
