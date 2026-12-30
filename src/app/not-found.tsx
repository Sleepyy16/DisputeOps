import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PerisaiMata } from "@/components/stage/PerisaiMata";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-6 py-16 text-center">
      <PerisaiMata state="alert" tone="caution" width={112} height={132} />
      <h1 className="mt-6 text-balance font-display text-[26px] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[34px]">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-md text-[15px] leading-[1.55] text-[var(--ink-2)]">
        Rute atau tiket sengketa yang Anda buka tidak tersedia di antrean saat
        ini.
      </p>
      <Link
        href="/antrean"
        className="mt-6 inline-flex h-[46px] items-center gap-2 rounded-full bg-[var(--ink)] px-6 text-[14px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
      >
        <ArrowLeft className="h-4 w-4 stroke-[2]" />
        <span>Kembali ke antrean</span>
      </Link>
    </div>
  );
}
