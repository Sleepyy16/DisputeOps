"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Plus,
  RotateCcw,
  Search,
  ArrowRight,
  Wallet,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { RiskBadge, StatusBadge } from "@/components/RiskBadge";
import { PerisaiMata } from "@/components/stage/PerisaiMata";
import { SimulateTicketModal } from "@/components/modals/SimulateTicketModal";
import { useToast } from "@/components/ToastProvider";
import {
  formatDurationSeconds,
  formatRupiah,
  shortBuyerName,
} from "@/lib/format";
import { DUR, EASE_OUT, SPRING_SNAP } from "@/lib/motion";
import { useDisputeStore } from "@/store/useDisputeStore";
import type { DashboardMetrics, DisputeWithRelations } from "@/lib/types";

const STATUS_TABS = [
  { key: "ALL", label: "Semua" },
  { key: "NEW", label: "Baru" },
  { key: "AWAITING_APPROVAL", label: "Menunggu HITL" },
  { key: "RESOLVED", label: "Selesai" },
] as const;

export default function DashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);
  const resetAuditEntries = useDisputeStore((s) => s.resetAuditEntries);

  const [disputes, setDisputes] = useState<DisputeWithRelations[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    savedAmountTotal: 1450000,
    avgInvestigationMs: 6400,
    awaitingHitlCount: 2,
    totalDisputes: 5,
    resolvedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [simModalOpen, setSimModalOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadDisputes = useCallback(async () => {
    try {
      const res = await fetch("/api/disputes", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        disputes: DisputeWithRelations[];
        metrics: DashboardMetrics;
      };
      setDisputes(data.disputes);
      setMetrics(data.metrics);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDisputes();
    const onUpdated = () => loadDisputes();
    window.addEventListener("disputeops:updated", onUpdated);
    return () => window.removeEventListener("disputeops:updated", onUpdated);
  }, [loadDisputes]);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (!res.ok) throw new Error("Gagal mereset demo");
      resetAuditEntries();
      await loadDisputes();
      setResetOpen(false);
      window.dispatchEvent(new Event("disputeops:updated"));
      showToast({
        title: "Data demo direset",
        description:
          "5 tiket sintetis awal dan metrik Rp 1.450.000 berhasil dipulihkan.",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Reset gagal",
        description: "Tidak dapat mereset data demo saat ini.",
        variant: "error",
      });
    } finally {
      setResetting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return disputes.filter((d) => {
      if (statusFilter !== "ALL" && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.id.toLowerCase().includes(q) ||
        d.orderId.toLowerCase().includes(q) ||
        d.buyer.name.toLowerCase().includes(q) ||
        d.order.productName.toLowerCase().includes(q) ||
        d.order.sku.toLowerCase().includes(q) ||
        d.order.trackingNumber.toLowerCase().includes(q)
      );
    });
  }, [disputes, statusFilter, searchQuery]);

  return (
    <div className="space-y-8">
      {/* Kepala Halaman (8 + 4) */}
      <div className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8">
          <h1 className="text-balance font-display text-[26px] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[34px]">
            Antrean Sengketa
          </h1>
          <p className="mt-2 max-w-[64ch] text-[15px] leading-[1.55] text-[var(--ink-2)]">
            Pilih tiket untuk membedah bukti di panggung investigasi gelap dan
            mengambil keputusan di Gerbang Persetujuan manusia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:col-span-4 lg:justify-end">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] transition hover:border-[var(--ink-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
          >
            <RotateCcw className="h-4 w-4 stroke-[1.75]" />
            <span>Reset Demo</span>
          </button>

          <motion.button
            type="button"
            onClick={() => setSimModalOpen(true)}
            whileTap={reducedMotion ? undefined : { scale: 0.98 }}
            transition={SPRING_SNAP}
            className="inline-flex h-[46px] items-center gap-2 rounded-full bg-[var(--ink)] px-5 text-[14px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 stroke-[2]" />
            <span>Simulasi tiket baru</span>
          </motion.button>
        </div>
      </div>

      {/* 3 Kartu Metrik (4 + 4 + 4) */}
      <section
        aria-label="Metrik margin dan operasional"
        className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6"
      >
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--ink-2)]">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[var(--ink-2)]">
              Dana Terselamatkan
            </span>
            <Wallet
              className="h-5 w-5 stroke-[1.75]"
              style={{ color: "var(--safe)" }}
            />
          </div>
          <p className="mt-3 font-display text-[26px] font-bold leading-[1.05] tracking-[-0.03em] text-[var(--ink)] md:text-[32px]">
            <AnimatedNumber
              value={metrics.savedAmountTotal}
              formatter={(n) => formatRupiah(n)}
            />
          </p>
          <p className="mt-1.5 text-[14px] text-[var(--ink-2)]">
            Margin terlindungi dari klaim berisiko
          </p>
        </div>

        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--ink-2)]">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[var(--ink-2)]">
              Tiket Menunggu HITL
            </span>
            <AlertTriangle
              className="h-5 w-5 stroke-[1.75]"
              style={{ color: "var(--caution)" }}
            />
          </div>
          <p
            className="mt-3 font-display text-[26px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[32px]"
            style={{ color: "#8F5F0F" }}
          >
            <AnimatedNumber
              value={metrics.awaitingHitlCount}
              formatter={(n) => `${Math.round(n)} Tiket`}
            />
          </p>
          <p className="mt-1.5 text-[14px] text-[var(--ink-2)]">
            Siap diputuskan pemilik toko
          </p>
        </div>

        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--ink-2)]">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[var(--ink-2)]">
              Rata-rata Investigasi
            </span>
            <Clock className="h-5 w-5 stroke-[1.75] text-[var(--ink-2)]" />
          </div>
          <p className="mt-3 font-display text-[26px] font-bold leading-[1.05] tracking-[-0.03em] text-[var(--ink)] md:text-[32px]">
            <AnimatedNumber
              value={metrics.avgInvestigationMs}
              formatter={(n) =>
                n > 0 ? formatDurationSeconds(n) : "0,0 detik"
              }
            />
          </p>
          <p className="mt-1.5 text-[14px] text-[var(--ink-2)]">
            Resi, riwayat 90 hari, &amp; foto bukti
          </p>
        </div>
      </section>

      {/* Tabel Antrean Tiket (12 kolom) */}
      <section className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
          <div
            role="tablist"
            aria-label="Filter status antrean"
            className="flex flex-wrap items-center gap-1 rounded-full bg-[var(--band)] p-1"
          >
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`relative h-9 rounded-full px-3.5 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                    active
                      ? "font-semibold text-[var(--ink)]"
                      : "font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="queue-tab-v2"
                      transition={SPRING_SNAP}
                      className="pill-active-shadow absolute inset-0 rounded-full bg-[var(--surface)]"
                    />
                  ) : null}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.75] text-[var(--ink-2)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor pesanan, resi…"
              className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-2)] hover:border-[var(--ink-2)] focus:border-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--ink)]"
            />
          </div>
        </div>

        <div className="table-scroll overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--band)] text-[14px] font-semibold text-[var(--ink-2)]">
                <th className="px-6 py-3.5">Tiket</th>
                <th className="px-4 py-3.5">Pembeli &amp; Produk</th>
                <th className="px-4 py-3.5">Resi</th>
                <th className="px-4 py-3.5 text-right">Nilai</th>
                <th className="px-4 py-3.5 text-right">Skor Risiko</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={7} className="px-6 py-4">
                      <div className="h-6 w-full rounded-full bg-[var(--band)]" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <PerisaiMata
                        state="idle"
                        tone="neutral"
                        reducedMotion={reducedMotion}
                        width={96}
                        height={114}
                      />
                      <p className="mt-4 text-[15px] font-semibold text-[var(--ink)]">
                        Tidak ada tiket yang sesuai filter.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("ALL");
                          setSearchQuery("");
                        }}
                        className="mt-4 h-11 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--ink-2)]"
                      >
                        Reset filter
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    onClick={() => router.push(`/disputes/${item.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/disputes/${item.id}`);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-[var(--bg)] focus:bg-[var(--band)] focus:outline-none"
                  >
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-[13px] font-medium text-[var(--ink)]">
                      <div>#{item.id}</div>
                      <div className="text-[var(--ink-2)]">{item.orderId}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-[var(--ink)]">
                        {shortBuyerName(item.buyer.name)} ·{" "}
                        {item.order.productName}
                      </div>
                      <div className="mt-0.5 line-clamp-1 max-w-md text-[14px] text-[var(--ink-2)]">
                        {item.complaintText}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-mono text-[13px] text-[var(--ink)]">
                      <div>{item.order.trackingNumber}</div>
                      <div className="font-sans text-[13px] text-[var(--ink-2)]">
                        {item.order.courierName}
                      </div>
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-4 text-right font-mono text-[13px] font-medium text-[var(--ink)]">
                      {formatRupiah(item.order.totalAmount)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      <RiskBadge
                        score={item.fraudScore}
                        level={item.riskLevel}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td
                      className="whitespace-nowrap px-6 py-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link
                        href={`/disputes/${item.id}`}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] transition hover:border-[var(--ink-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                      >
                        <span>
                          {item.status === "NEW"
                            ? "Bedah"
                            : item.status === "AWAITING_APPROVAL"
                              ? "Putuskan"
                              : "Detail"}
                        </span>
                        <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <SimulateTicketModal
        open={simModalOpen}
        onClose={() => setSimModalOpen(false)}
        onCreated={(disputeId) => router.push(`/disputes/${disputeId}`)}
      />

      {/* L4 Reset Demo Confirmation Modal */}
      <AnimatePresence>
        {resetOpen ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-v2-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DUR.fast, ease: EASE_OUT }}
            onClick={() => !resetting && setResetOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181A1F]/45 p-4"
          >
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: DUR.base, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="float-shadow w-full max-w-md rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div className="flex items-start gap-4">
                <PerisaiMata
                  state="idle"
                  tone="caution"
                  reducedMotion={reducedMotion}
                  width={64}
                  height={76}
                />
                <div>
                  <h2
                    id="reset-v2-title"
                    className="font-display text-[19px] font-bold text-[var(--ink)]"
                  >
                    Reset data demo?
                  </h2>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-2)]">
                    Antrean kembali ke 5 tiket sintetis awal dan metrik Dana
                    Terselamatkan{" "}
                    <span className="tabular-nums font-mono font-medium text-[var(--ink)]">
                      Rp 1.450.000
                    </span>
                    .
                  </p>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => setResetOpen(false)}
                  className="h-11 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--ink-2)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={resetting}
                  onClick={handleResetDemo}
                  className="h-11 rounded-full bg-[var(--ink)] px-5 text-[14px] font-semibold text-[var(--on-ink)] hover:bg-[var(--ink-hover)] disabled:opacity-50"
                >
                  {resetting ? "Mereset…" : "Reset sekarang"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
