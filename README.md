<div align="center">

# 🛡️ DisputeOps Agent
### Agen AI Otonom untuk Investigasi Retur, Komplain & Deteksi *Fraud E-Commerce* dengan Kendali *Human-in-the-Loop*

[![Tech League 2026](https://img.shields.io/badge/Tech%20League%202026-Software%20Development-b45309?style=for-the-badge)](https://gdgocipb.com)
[![Next.js](https://img.shields.io/badge/Next.js-15%20App%20Router-0f172a?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![Gemini AI](https://img.shields.io/badge/Gemini%204%20Hydrogen-Tool%20Calling%20%2B%20Vision-1d4ed8?style=for-the-badge&logo=googlegemini)](https://ai.google.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20RLS-15803d?style=for-the-badge&logo=supabase)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569?style=for-the-badge)](LICENSE)

[**📐 Design System (`DESIGN.md`)**](DESIGN.md) · [**🖥️ Frontend Spec (`FRONTEND.md`)**](FRONTEND.md) · [**📄 PRD (`prd_disputeops_agent_v1.md`)**](prd_disputeops_agent_v1.md)

<sub>*Tautan Live Demo & Video Demonstrasi akan diperbarui saat rilis Preliminary.*</sub>

</div>

---

> **DisputeOps Agent** bukan sekadar *chatbot* tanya-jawab. Saat tiket komplain masuk, agen memecah investigasi secara otonom (*Task Decomposition*), mengeksekusi *Tool Calling* lintas API ekspedisi, basis data pesanan, dan analisis bukti foto (*Vision*), menghitung *Fraud Risk Score* secara deterministik, lalu **berhenti di gerbang persetujuan manusia (*Human-in-the-Loop*)** sebelum mencairkan *refund*, menerbitkan *voucher*, atau mengirim penolakan resmi.

---

## 🧭 Alur Kerja Agen & *Human-in-the-Loop*

```mermaid
flowchart LR
    A[📩 Tiket Komplain + Foto] --> B[🧠 Task Decomposition<br/>ReAct Orchestrator]
    B --> C1[📦 check_courier_tracking]
    B --> C2[🗄️ query_order_and_buyer]
    B --> C3[👁️ analyze_evidence_photo]
    B --> C4[📜 check_store_policy]
    C1 & C2 & C3 & C4 --> D[🧮 Deterministic Fraud Score<br/>0 - 100]
    D --> E{✋ Gerbang HITL<br/>AWAITING_APPROVAL}
    E -->|Approve / Modify| F1[💸 execute_refund /<br/>🎟️ issue_voucher_or_reship]
    E -->|Reject| F2[📨 send_dispute_response]
    F1 & F2 --> G[📋 Audit Trail &<br/>Metrik Margin]
```

---

## ✨ Key Features

- **🤖 Investigasi Otonom (*Task Decomposition* & *Tool Calling*):** Agen memecah komplain menjadi sub-tugas dan memanggil alat nyata (API resi, SQL PostgreSQL, Gemini *Vision*, dan aturan garansi) dengan *Live Trace* transparan.
- **✋ Gerbang *Human-in-the-Loop* (HITL) Wajib:** Tidak ada aksi finansial atau balasan resmi yang dieksekusi sebelum pemilik toko menekan **Approve**, **Modify**, atau **Reject** pada paket bukti.
- **🧮 *Deterministic Fraud Risk Score* (0–100):** Skor risiko dihitung oleh mesin TypeScript teruji (bukan halusinasi teks bebas LLM) berdasarkan 4 bobot: Riwayat Pembeli, Selisih Waktu Tiba, Kecocokan Foto, dan Anomali Nilai.
- **🛡️ *Hybrid Fallback* Deterministik:** Jika Gemini API *timeout* (> 8 detik) atau kuota habis, sistem otomatis beralih ke mesin aturan lokal tanpa *error*.
- **⚡ *Guest-First Demo Mode* & *1-Click Reset*:** Dewan juri dapat langsung menguji 5 skenario tiket sintetis tanpa login dan mengulang pengujian kapan saja.

<details>
<summary><strong>🔧 Lihat Daftar Lengkap 7 Tool Calling Agen (Klik untuk membuka)</strong></summary>

| Nama *Tool* | Fase | Fungsi Utama |
| :--- | :--- | :--- |
| `check_courier_tracking` | Investigasi | Validasi status terkirim, waktu tiba, dan selisih jam klaim dari API ekspedisi. |
| `query_order_and_buyer` | Investigasi | Kueri PostgreSQL untuk detail SKU, riwayat klaim 90 hari, dan rasio *refund* pembeli. |
| `analyze_evidence_photo` | Investigasi | Analisis Gemini *Vision* terhadap jenis kerusakan, kecocokan SKU, dan *hash* duplikasi foto. |
| `check_store_policy` | Investigasi | Evaluasi fakta terhadap batas jam garansi dan ambang risiko dari `store_policies`. |
| `execute_refund` | Eksekusi (**HITL**) | Mencatat pencairan *refund* simulasi dan memicu *webhook* *payment gateway*. |
| `issue_voucher_or_reship` | Eksekusi (**HITL**) | Menerbitkan kode *voucher* kompensasi atau tiket pengiriman ulang. |
| `send_dispute_response` | Eksekusi (**HITL**) | Mengirim keputusan resmi ke log komunikasi pembeli dan menutup tiket (`RESOLVED`). |

</details>

---

## 🛠️ Tech Stack

| Lapisan | Teknologi | Versi / Keterangan |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) + TypeScript | v15.x, Strict Mode |
| **UI & Styling** | Tailwind CSS + Lucide Icons | Responsif Desktop & Mobile |
| **State & Validasi** | Zod | Validasi ketat argumen *tool* & JSON |
| **AI & Vision** | Google Gemini (`@google/genai` >= 3.5.0) | `gemini-4-hydrogen` (pengganti resmi `gemini-2.5-flash` yang telah usang) via Interactions API *Function Calling* + *Multimodal Vision* |
| **Database & Storage** | Supabase (PostgreSQL + Storage + RLS) + Local Persistent Fallback | 6 tabel inti dengan *Row Level Security* |
| **Testing & Hosting** | Vitest + Vercel | *Unit test* mesin *fraud* & *live deployment* |

---

## 📋 System Prerequisites

Pastikan perangkat Anda telah terpasang:
- **Node.js** `>= 20.x`
- **npm** `>= 10.x` (atau `pnpm` / `yarn`)
- Akun **Supabase** (opsional untuk PostgreSQL & Storage; aplikasi otomatis menggunakan penyimpanan lokal `.data/` jika belum dikonfigurasi)
- **Google Gemini API Key** dari [Google AI Studio](https://aistudio.google.com/) *(opsional: aplikasi tetap berjalan dalam mode `Fallback Deterministik` jika dikosongkan)*

---

## 🔐 Environment Variables

Salin berkas `.env.example` menjadi `.env.local` dan lengkapi variabel berikut. **Catatan:** `GEMINI_API_KEY` dan `SUPABASE_SERVICE_ROLE_KEY` hanya berjalan di sisi server dan tidak pernah terekspos ke *bundle* klien.

```env
# Supabase (Client & Server)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Supabase Server-Only (Untuk Reset Demo & Operasi Admin)
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Google Gemini AI (Server-Only — kosongkan untuk menguji Fallback Deterministik)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-4-hydrogen

# Konfigurasi Aplikasi
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Catatan Deployment Serverless (Vercel/dll.):** Penyimpanan fallback lokal `.data/` bersifat sementara (*ephemeral*) pada lingkungan serverless. Pastikan variabel lingkungan Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) dan `GEMINI_API_KEY` terpasang saat deployment agar persistensi basis data dan *tool calling* Gemini nyata berjalan stabil.

---

## 🚀 Getting Started

Ikuti langkah berikut untuk menjalankan **DisputeOps Agent** secara lokal:

```bash
# 1. Clone repositori
git clone https://github.com/Sleepyy16/DisputeOps.git
cd DisputeOps

# 2. Pasang seluruh dependensi
npm install

# 3. Salin dan isi environment variables
cp .env.example .env.local

# 4. Jalankan migrasi & seed 5 skenario data sintetis
# (Atau jalankan isi berkas supabase/schema.sql di SQL Editor Supabase)
npm run db:seed

# 5. Jalankan unit test mesin Fraud Risk Score & Fallback
npm run test

# 6. Jalankan server pengembangan
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) pada peramban Anda.

---

## 💡 Usage Example

### Alur Cepat di Antarmuka Web
1. Buka halaman utama `/` untuk melihat ringkasan arsitektur, lalu klik **Buka Antrean Klaim** menuju `/antrean` — 5 tiket komplain sintetis langsung tersedia.
2. Pilih tiket **#DSP-1001 (Indikasi *Repeat Fraud*)**, lalu klik **Jalankan investigasi**.
3. Amati panel **Alur eksekusi alat agen** mengeksekusi 4 *tool* (`check_courier_tracking`, `query_order_and_buyer`, `analyze_evidence_photo`, `check_store_policy`) secara nyata hingga skor risiko `75 (HIGH)` muncul.
4. Sunting draf balasan pada panel **Gerbang HITL**, lalu tekan **Approve Reject**.
5. Verifikasi status tiket berubah menjadi `RESOLVED`, metrik **Dana Terselamatkan** meningkat, dan entri tercatat di halaman `/audit`.

<details>
<summary><strong>📡 Contoh Pemanggilan API Investigasi & Respons JSON (Klik untuk membuka)</strong></summary>

```bash
curl -X POST http://localhost:3000/api/disputes/dsp-1001/investigate \
  -H "Content-Type: application/json"
```

```json
{
  "source": "ai",
  "fraudScore": 75,
  "riskLevel": "HIGH",
  "scoreBreakdown": { "history": 40, "timing": 10, "visual": 25, "value": 0 },
  "recommendation": "REJECT",
  "summary": "Pembeli memiliki 3 klaim refund dalam 90 hari (rasio 42%) dan foto bukti tidak sesuai SKU pesanan.",
  "draftResponse": "Halo Kak, setelah kami verifikasi resi dan foto barang, produk pada foto tidak sesuai dengan SKU yang dikirim. Mohon lampirkan video unboxing lengkap dalam 24 jam.",
  "status": "AWAITING_APPROVAL"
}
```

</details>

---

## 🔑 Demo Credentials & Skenario Uji

Aplikasi dirancang **Guest-First (Tanpa Login)** agar Dewan Juri dapat langsung melakukan *smoke test* tanpa hambatan otorisasi.

| Akses | Detail |
| :--- | :--- |
| **Mode Demo Publik** | Langsung buka URL *live deployment* — tidak perlu login. |
| **Reset Data Demo** | Klik tombol **Reset Demo** di halaman `/antrean` untuk mengembalikan 5 tiket ke kondisi awal. |
| **Akun Opsional (Jika Login)** | Email: `demo.seller@disputeops.id` · Password: `TechLeague2026!` |

> **Deklarasi Data Sintetis:** Seluruh nama pembeli, nomor pesanan, resi ekspedisi, dan foto barang pada aplikasi ini adalah **100% data sintetis/fiktif** yang dibuat khusus untuk pengujian dan demonstrasi Tech League 2026.

---

## 📄 License & Acknowledgments

- **Lisensi:** Proyek ini dirilis di bawah lisensi [MIT License](LICENSE).
- **Kompetisi:** Dibangun khusus untuk **Tech League 2026 — Cabang *Software Development*** yang diselenggarakan oleh **Google Developer Group on Campus (GDG on Campus) IPB University** dengan tema *"Agentic Era: Human-AI Collaboration in the Digital Economy"*.
- **Deklarasi Penggunaan Alat AI:** Pengembangan perangkat lunak ini memanfaatkan alat bantu AI (Gemini / GitHub Copilot) untuk *brainstorming*, dokumentasi, dan *debugging* sesuai ketentuan *Guidebook*, dengan seluruh arsitektur inti, orkestrator agen, dan verifikasi kode dikerjakan serta dipahami penuh oleh tim.
