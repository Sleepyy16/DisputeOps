"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { PerisaiMata } from "@/components/stage/PerisaiMata";
import { useDisputeStore } from "@/store/useDisputeStore";

const WORKFLOW_STEPS = [
  {
    index: "01",
    title: "Investigasi Otonom",
    text: "Saat tiket masuk, agen memecah pemeriksaan menjadi 4 pemanggilan alat secara berurutan dengan jejak eksekusi transparan.",
  },
  {
    index: "02",
    title: "Skor Risiko Deterministik",
    text: "Mesin TypeScript menghitung skor 0–100 dari 4 bobot terukur: riwayat pembeli, selisih waktu tiba, kecocokan foto, dan nilai pesanan.",
  },
  {
    index: "03",
    title: "Gerbang Kendali Manusia",
    text: "Aksi finansial dan balasan pembeli terkunci di status AWAITING_APPROVAL hingga operator menekan Approve, Modify, Hold, atau Reject.",
  },
] as const;

const INVESTIGATION_TOOLS = [
  {
    name: "check_courier_tracking",
    role: "API Kurir & SLA",
    text: "Validasi status pengiriman, waktu tiba paket, dan selisih jam klaim terhadap batas garansi toko.",
  },
  {
    name: "query_order_and_buyer",
    role: "DB Pesanan & Pembeli",
    text: "Kueri detail SKU, nilai pesanan, riwayat klaim 90 hari, dan rasio refund pembeli.",
  },
  {
    name: "analyze_evidence_photo",
    role: "Vision & Hash SHA-256",
    text: "Analisis foto bukti untuk kecocokan SKU, kejelasan kerusakan, dan deteksi duplikasi foto.",
  },
  {
    name: "check_store_policy",
    role: "Aturan Garansi Toko",
    text: "Evaluasi seluruh fakta terhadap batas jam garansi dan ambang anomali nilai toko.",
  },
] as const;

const HITL_TOOLS = [
  "execute_refund",
  "issue_voucher_or_reship",
  "send_dispute_response",
] as const;

const RISK_THRESHOLDS = [
  {
    range: "0–34",
    badge: "Klaim Valid",
    textColor: "var(--safe)",
    bgColor: "var(--safe-bg)",
    description:
      "Bukti sesuai SKU dan riwayat pembeli wajar. Rekomendasi refund penuh atau kirim ulang.",
  },
  {
    range: "35–64",
    badge: "Perlu Tinjauan",
    textColor: "var(--caution)",
    bgColor: "var(--caution-bg)",
    description:
      "Terdapat indikator ambigu pada foto atau nilai pesanan. Rekomendasi voucher parsial atau tinjauan manual.",
  },
  {
    range: "65–100",
    badge: "Risiko Tinggi",
    textColor: "var(--risk)",
    bgColor: "var(--risk-bg)",
    description:
      "Ditemukan pola klaim berulang, foto duplikat, atau SKU tidak cocok. Rekomendasi tolak klaim dengan bukti objektif.",
  },
] as const;

const SAMPLE_SCORE = 75;
const SAMPLE_TOTAL_CELLS = 20;
const SAMPLE_LIT_CELLS = Math.round((SAMPLE_SCORE / 100) * SAMPLE_TOTAL_CELLS);

export default function LandingPage() {
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);

  return (
    <div className="space-y-10 pb-6 md:space-y-12">
      {/* 1. Dark Instrument Stage Hero */}
      <section
        aria-label="Ringkasan produk DisputeOps Agent"
        className="stage-surface rounded-[18px] p-6 md:rounded-[24px] md:p-10"
      >
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="font-mono text-[13px] text-[var(--on-stage-2)]">
              AGENTIC DISPUTE TRIAGE · HUMAN-IN-THE-LOOP
            </p>
            <h1 className="mt-3 text-balance font-display text-[34px] font-bold leading-[1.1] tracking-[-0.025em] text-[var(--on-stage)] md:text-[52px]">
              Selidiki dulu, baru refund.
            </h1>
            <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.6] text-[var(--on-stage-2)] md:text-[16px]">
              DisputeOps adalah agen AI otonom yang membantu penjual e-commerce
              memeriksa klaim retur, memanggil 4 alat investigasi nyata, dan
              menyiapkan paket bukti sebelum manusia mengambil keputusan akhir.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/antrean"
                className="inline-flex h-[46px] items-center gap-2 rounded-full bg-[var(--on-stage)] px-6 text-[14.5px] font-semibold text-[var(--stage)] transition hover:opacity-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-stage)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--stage)]"
              >
                <span>Buka Antrean Klaim</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/policies"
                className="inline-flex h-[46px] items-center rounded-full border border-[var(--stage-line)] bg-[var(--stage-well)] px-5 text-[14.5px] font-semibold text-[var(--on-stage)] transition hover:border-[var(--on-stage-2)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-stage)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--stage)]"
              >
                Atur Kebijakan Risiko
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 border-t border-[var(--stage-line)] pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <PerisaiMata
              state="alert"
              tone="risk"
              reducedMotion={reducedMotion}
              width={112}
              height={132}
            />
            <p className="text-center text-[13.5px] text-[var(--on-stage-2)]">
              Perisai-Mata · Menjaga margin toko dengan bukti objektif
            </p>
          </div>
        </div>

        {/* Sample Instrument Preview (#DSP-1001) */}
        <div className="mt-8 rounded-[12px] border border-[var(--stage-line)] bg-[var(--stage-well)] p-4 md:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-mono text-[13px] text-[var(--on-stage-2)]">
              CONTOH KASUS #DSP-1001 · RISIKO TINGGI
            </span>
            <span className="tabular-nums font-display text-[24px] font-bold leading-none text-[var(--risk-stage)]">
              {SAMPLE_SCORE}
              <span className="ml-0.5 text-[15px] font-semibold text-[var(--on-stage-2)]">
                /100
              </span>
            </span>
          </div>

          <div
            role="meter"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={SAMPLE_SCORE}
            aria-label="Contoh skor risiko kasus DSP-1001"
            className="mt-3.5 grid h-[38px] gap-1"
            style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}
          >
            {Array.from({ length: SAMPLE_TOTAL_CELLS }).map((_, idx) => {
              const isLit = idx < SAMPLE_LIT_CELLS;
              return (
                <div
                  key={idx}
                  className="relative overflow-hidden rounded-[4px]"
                  style={{
                    backgroundColor: isLit ? "#EC6B52" : "#1D2127",
                  }}
                >
                  {isLit ? (
                    <div
                      className="absolute inset-x-0 top-0 h-[2px]"
                      style={{ backgroundColor: "var(--sheen)" }}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="relative mt-2 h-5 font-mono text-[13px] text-[var(--on-stage-2)]"
          >
            <span className="absolute left-0 top-0 flex flex-col items-start">
              <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
              <span>0</span>
            </span>
            <span
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: "34%" }}
            >
              <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
              <span>34</span>
            </span>
            <span
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: "64%" }}
            >
              <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
              <span>64</span>
            </span>
            <span className="absolute right-0 top-0 flex flex-col items-end">
              <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
              <span>100</span>
            </span>
          </div>
        </div>
      </section>

      {/* 2. Alur Kerja 3 Tahap */}
      <section aria-labelledby="workflow-heading">
        <div className="mb-5">
          <h2
            id="workflow-heading"
            className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)] md:text-[26px]"
          >
            Alur kerja investigasi 3 tahap
          </h2>
          <p className="mt-1 max-w-[64ch] text-[15px] text-[var(--ink-2)]">
            Pemisahan tegas antara pengumpulan fakta otomatis oleh agen dan
            otorisasi keputusan akhir oleh manusia.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {WORKFLOW_STEPS.map((step) => (
            <li
              key={step.index}
              className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 md:p-6"
            >
              <p className="tabular-nums font-mono text-[13px] font-medium text-[var(--ink-2)]">
                TAHAP {step.index}
              </p>
              <h3 className="mt-2 font-display text-[19px] font-bold leading-[1.25] tracking-[-0.015em] text-[var(--ink)]">
                {step.title}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-[var(--ink-2)]">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. Arsitektur 4 Alat Investigasi + 3 Aksi Terkunci HITL */}
      <section aria-labelledby="tools-heading">
        <div className="mb-5">
          <h2
            id="tools-heading"
            className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)] md:text-[26px]"
          >
            4 alat investigasi & 3 aksi terkunci HITL
          </h2>
          <p className="mt-1 max-w-[64ch] text-[15px] text-[var(--ink-2)]">
            Seluruh investigasi dijalankan melalui pemanggilan fungsi tervalidasi
            Zod, dengan fallback deterministik lokal jika API tidak tersedia.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INVESTIGATION_TOOLS.map((tool, idx) => (
            <li
              key={tool.name}
              className="flex flex-col rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <span className="tabular-nums font-mono text-[13px] text-[var(--ink-2)]">
                0{idx + 1} · {tool.role}
              </span>
              <code className="mt-2.5 break-all rounded-[8px] bg-[var(--band)] px-2.5 py-1.5 font-mono text-[13px] font-medium text-[var(--ink)]">
                {tool.name}
              </code>
              <p className="mt-3 text-[14px] leading-[1.55] text-[var(--ink-2)]">
                {tool.text}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-col gap-3 rounded-[16px] border border-[var(--border)] bg-[var(--band)] px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ink)]"
            />
            <p className="max-w-[68ch] text-[14px] leading-[1.55] text-[var(--ink-2)]">
              <strong className="font-semibold text-[var(--ink)]">
                Terkunci gerbang HITL:
              </strong>{" "}
              ketiga alat eksekusi di bawah tidak pernah diekspos saat tahap
              investigasi dan hanya berjalan setelah persetujuan manusia.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {HITL_TOOLS.map((name) => (
              <code
                key={name}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[13px] text-[var(--ink)]"
              >
                {name}
              </code>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Ambang Skor Risiko Default */}
      <section aria-labelledby="thresholds-heading">
        <div className="mb-5">
          <h2
            id="thresholds-heading"
            className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)] md:text-[26px]"
          >
            Ambang skor risiko default
          </h2>
          <p className="mt-1 max-w-[64ch] text-[15px] text-[var(--ink-2)]">
            Mengacu pada kebijakan awal toko di{" "}
            <Link
              href="/policies"
              className="font-medium text-[var(--ink)] underline underline-offset-4 hover:text-[var(--ink-2)]"
            >
              halaman Kebijakan
            </Link>{" "}
            dan dapat disesuaikan kapan saja oleh operator.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {RISK_THRESHOLDS.map((level) => (
            <div
              key={level.range}
              className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="tabular-nums font-display text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                  {level.range}
                </span>
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-[13px] font-semibold"
                  style={{
                    color: level.textColor,
                    backgroundColor: level.bgColor,
                  }}
                >
                  {level.badge}
                </span>
              </div>
              <p className="mt-3 text-[14px] leading-[1.55] text-[var(--ink-2)]">
                {level.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. CTA Strip */}
      <section className="flex flex-col items-start justify-between gap-5 rounded-[24px] border border-[var(--border)] bg-[var(--band)] px-6 py-8 md:flex-row md:items-center md:px-8">
        <div>
          <h2 className="font-display text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)] md:text-[26px]">
            Siap menguji 5 skenario klaim sintetis?
          </h2>
          <p className="mt-1.5 max-w-[60ch] text-[15px] text-[var(--ink-2)]">
            Mode demo publik tanpa login (Guest-First). Anda dapat mengulang
            investigasi dan mereset seluruh tiket kapan saja.
          </p>
        </div>
        <Link
          href="/antrean"
          className="inline-flex h-[46px] shrink-0 items-center gap-2 rounded-full bg-[var(--ink)] px-6 text-[14.5px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
        >
          <span>Mulai di Antrean Klaim</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
