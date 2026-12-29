"use client";

import React, { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { InstrumentStage } from "@/components/stage/InstrumentStage";
import type {
  MascotState,
  SignalTone,
} from "@/components/stage/PerisaiMata";
import { PerisaiMata } from "@/components/stage/PerisaiMata";
import type { TraceStep } from "@/components/stage/LiveTracePipeline";
import { EvidenceScanner } from "@/components/workspace/EvidenceScanner";
import { ScoreBreakdown } from "@/components/workspace/ScoreBreakdown";
import { HitlGatePanel } from "@/components/workspace/HitlGatePanel";
import { AuditLogCard } from "@/components/workspace/AuditLogCard";
import { EvidenceLightbox } from "@/components/EvidenceLightbox";
import { useToast } from "@/components/ToastProvider";
import { formatRupiah } from "@/lib/format";
import { useDisputeStore } from "@/store/useDisputeStore";
import type {
  AgentTrace,
  DisputeDetail,
  InvestigationResult,
  RecommendationAction,
} from "@/lib/types";

function formatClockWib(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return (
    d
      .toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Jakarta",
      })
      .replace(":", ".") + " WIB"
  );
}

export default function DisputeControlRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { showToast } = useToast();

  const reducedMotion = useDisputeStore((s) => s.reducedMotion);
  const activeTraceStep = useDisputeStore((s) => s.activeTraceStep);
  const setActiveTraceStep = useDisputeStore((s) => s.setActiveTraceStep);
  const isInvestigating = useDisputeStore((s) => s.isInvestigating);
  const setIsInvestigating = useDisputeStore((s) => s.setIsInvestigating);
  const auditEntries = useDisputeStore((s) => s.auditEntries);
  const pushAuditEntry = useDisputeStore((s) => s.pushAuditEntry);

  const [detail, setDetail] = useState<DisputeDetail | null>(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [liveTraces, setLiveTraces] = useState<AgentTrace[]>([]);
  const [activeToolName, setActiveToolName] = useState<string | null>(null);
  const [draftResponse, setDraftResponse] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reactionActive, setReactionActive] = useState(false);

  const loadDetail = useCallback(async () => {
    try {
      const [res, statusRes] = await Promise.all([
        fetch(`/api/disputes/${id}`, { cache: "no-store" }),
        fetch("/api/status", { cache: "no-store" }).catch(() => null),
      ]);
      if (statusRes && statusRes.ok) {
        const st = (await statusRes.json()) as { aiConfigured?: boolean };
        setAiConfigured(Boolean(st.aiConfigured));
      }
      if (!res.ok) {
        setError(`Tiket #${id.toUpperCase()} tidak ditemukan.`);
        return;
      }
      const data = (await res.json()) as { dispute: DisputeDetail };
      setDetail(data.dispute);
      setLiveTraces(data.dispute.traces);
      setDraftResponse(data.dispute.draftResponse ?? "");
    } catch {
      setError("Gagal memuat ruang investigasi tiket.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setActiveTraceStep(null);
    loadDetail();
  }, [loadDetail, setActiveTraceStep]);

  const handleInvestigate = async () => {
    if (!detail || isInvestigating) return;
    const reqStart = Date.now();
    setIsInvestigating(true);
    setReactionActive(false);
    setActiveTraceStep(null);
    setLiveTraces([]);
    setActiveToolName(null);

    try {
      const res = await fetch(`/api/disputes/${detail.id}/investigate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson",
        },
        body: JSON.stringify({}),
      });

      if (!res.ok || !res.body) {
        throw new Error("Gagal menjalankan investigasi agen.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finalResult: InvestigationResult | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const ev = JSON.parse(trimmed) as
            | {
                type: "step_start";
                stepOrder: number;
                toolName: string;
                label: string;
              }
            | { type: "step_done"; trace: AgentTrace }
            | { type: "complete"; result: InvestigationResult }
            | { type: "error"; error: string };

          if (ev.type === "step_start") {
            setActiveToolName(ev.toolName);
          } else if (ev.type === "step_done") {
            setActiveToolName(null);
            setLiveTraces((prev) => [...prev, ev.trace]);
          } else if (ev.type === "complete") {
            finalResult = ev.result;
          } else if (ev.type === "error") {
            throw new Error(ev.error);
          }
        }
      }

      await loadDetail();
      window.dispatchEvent(new Event("disputeops:updated"));

      if (finalResult) {
        pushAuditEntry({
          id: `log-inv-${Date.now()}`,
          method: "POST",
          endpoint: `/api/disputes/${detail.id}/investigate`,
          statusCode: 200,
          summary: `Skor ${finalResult.fraudScore}/100 (${finalResult.riskLevel})`,
          latencyMs: Date.now() - reqStart,
          timestamp: formatClockWib(),
          disputeId: detail.id,
        });
      }

      setReactionActive(true);
      setTimeout(() => setReactionActive(false), 1800);
    } catch (err) {
      showToast({
        title: "Investigasi gagal",
        description:
          err instanceof Error ? err.message : "Terjadi kendala pada server.",
        variant: "error",
      });
    } finally {
      setIsInvestigating(false);
      setActiveToolName(null);
    }
  };

  const handleDecide = async (payload: {
    decision: "APPROVE" | "MODIFY" | "HOLD" | "REJECT";
    finalAction?: RecommendationAction;
    modifiedAmount?: number;
    notes?: string;
  }) => {
    if (!detail || isSubmitting) return;
    const reqStart = Date.now();
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/disputes/${detail.id}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          draftResponse:
            draftResponse.trim() ||
            detail.draftResponse ||
            "Terima kasih, pengajuan Anda telah kami proses.",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Keputusan gagal dieksekusi.");
      }

      await loadDetail();
      window.dispatchEvent(new Event("disputeops:updated"));

      const actionEndpoint =
        payload.decision === "HOLD"
          ? "/api/actions/hold-dispute"
          : payload.finalAction === "FULL_REFUND"
            ? "/api/actions/execute-refund"
            : payload.finalAction === "PARTIAL_VOUCHER"
              ? "/api/actions/issue-voucher"
              : payload.finalAction === "RESHIP"
                ? "/api/actions/create-reship"
                : "/api/actions/reject-claim";

      pushAuditEntry({
        id: `log-dec-${Date.now()}`,
        method: "POST",
        endpoint: actionEndpoint,
        statusCode: 200,
        summary:
          payload.decision === "HOLD"
            ? "Ditahan untuk tinjauan manual"
            : `${payload.finalAction ?? detail.recommendation} (Ref: ${data.transactionRef})`,
        latencyMs: Date.now() - reqStart,
        timestamp: formatClockWib(),
        disputeId: detail.id,
      });

      showToast({
        title:
          payload.decision === "HOLD"
            ? "Tiket ditahan"
            : "Keputusan terotorisasi",
        description:
          payload.decision === "HOLD"
            ? "Status tetap Menunggu persetujuan."
            : `Ref ${data.transactionRef} tercatat di log audit.`,
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Eksekusi gagal",
        description:
          err instanceof Error ? err.message : "Periksa kembali input Anda.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const traceSteps = useMemo<TraceStep[]>(() => {
    const courier = liveTraces.find(
      (t) => t.toolName === "check_courier_tracking",
    );
    const buyer = liveTraces.find((t) => t.toolName === "query_order_and_buyer");
    const photo = liveTraces.find(
      (t) => t.toolName === "analyze_evidence_photo",
    );
    const policy = liveTraces.find((t) => t.toolName === "check_store_policy");

    const courierFlag =
      courier && courier.toolOutput?.withinWarrantyHours === false;
    const buyerFlag = buyer && Number(buyer.toolOutput?.claims90d ?? 0) >= 2;
    const photoFlag =
      photo &&
      (photo.toolOutput?.skuMatch === false ||
        photo.toolOutput?.isDuplicateHash === true ||
        photo.toolOutput?.damageClearlyVisible === false);

    const policyFlag =
      policy &&
      Array.isArray(policy.toolOutput?.violations) &&
      policy.toolOutput.violations.length > 0;

    return [
      {
        id: "step-0",
        toolName: "check_courier_tracking",
        subtitle: "API Kurir & SLA",
        status:
          activeToolName === "check_courier_tracking"
            ? "running"
            : courier
              ? courierFlag
                ? "flag"
                : "ok"
              : "idle",
        latencyMs: courier?.durationMs,
        payload: courier ? courier.toolOutput : undefined,
      },
      {
        id: "step-1",
        toolName: "query_order_and_buyer",
        subtitle: "DB Pesanan & Pembeli",
        status:
          activeToolName === "query_order_and_buyer"
            ? "running"
            : buyer
              ? buyerFlag
                ? "flag"
                : "ok"
              : "idle",
        latencyMs: buyer?.durationMs,
        payload: buyer ? buyer.toolOutput : undefined,
      },
      {
        id: "step-2",
        toolName: "analyze_evidence_photo",
        subtitle: "Vision & Duplikasi Foto",
        status:
          activeToolName === "analyze_evidence_photo"
            ? "running"
            : photo
              ? photoFlag
                ? "flag"
                : "ok"
              : "idle",
        latencyMs: photo?.durationMs,
        payload: photo ? photo.toolOutput : undefined,
      },
      {
        id: "step-3",
        toolName: "check_store_policy",
        subtitle: "Aturan Garansi Toko",
        status:
          activeToolName === "check_store_policy"
            ? "running"
            : policy
              ? policyFlag
                ? "flag"
                : "ok"
              : "idle",
        latencyMs: policy?.durationMs,
        payload: policy ? policy.toolOutput : undefined,
      },
    ];
  }, [liveTraces, activeToolName]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 rounded-[16px] bg-[var(--band)]" />
        <div className="h-80 rounded-[24px] bg-[var(--stage)]" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 rounded-[16px] bg-[var(--band)] lg:col-span-7" />
          <div className="h-72 rounded-[16px] bg-[var(--band)] lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="flex flex-col items-center rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
        <PerisaiMata
          state="alert"
          tone="caution"
          reducedMotion={reducedMotion}
          width={112}
          height={132}
        />
        <p className="mt-5 font-display text-[22px] font-bold text-[var(--ink)]">
          {error ?? "Tiket tidak ditemukan"}
        </p>
        <Link
          href="/antrean"
          className="mt-5 inline-flex h-[46px] items-center rounded-full bg-[var(--ink)] px-6 text-[14px] font-semibold text-[var(--on-ink)]"
        >
          Kembali ke antrean
        </Link>
      </div>
    );
  }

  const tone: SignalTone =
    detail.riskLevel === "HIGH"
      ? "risk"
      : detail.riskLevel === "MEDIUM"
        ? "caution"
        : detail.riskLevel === "LOW"
          ? "safe"
          : "neutral";

  const statusLabel = isInvestigating
    ? "Menjalankan alat agen…"
    : detail.riskLevel === "HIGH"
      ? "Risiko tinggi"
      : detail.riskLevel === "MEDIUM"
        ? "Perlu tinjauan"
        : detail.riskLevel === "LOW"
          ? "Klaim valid"
          : "Belum diinvestigasi";

  const mascotState: MascotState = (() => {
    if (isInvestigating) return "scanning";
    if (detail.status === "RESOLVED") return "resolved";
    if (reactionActive && detail.riskLevel === "HIGH") return "alert";
    if (reactionActive && detail.riskLevel === "LOW") return "safe";
    if (detail.status === "AWAITING_APPROVAL") {
      return detail.riskLevel === "HIGH" ? "alert" : "waiting";
    }
    return "idle";
  })();

  const sourceLabel = isInvestigating
    ? "Gemini + Fallback lokal · Berjalan"
    : detail.investigationSource === "ai"
      ? "Sumber: AI Online (4 alat terverifikasi)"
      : detail.investigationSource === "fallback"
        ? "Sumber: Fallback lokal (deterministik)"
        : aiConfigured
          ? "Status: Menunggu pemicu"
          : "Status: Fallback lokal siap";

  const metricLabel =
    detail.recommendation === "REJECT"
      ? "Margin terlindungi"
      : detail.recommendation === "FULL_REFUND"
        ? "Estimasi nilai refund"
        : detail.recommendation === "PARTIAL_VOUCHER"
          ? `Estimasi voucher ${detail.policy.voucherCompensationPercent}%`
          : "Estimasi nilai klaim";

  const metricAmount =
    detail.recommendation === "PARTIAL_VOUCHER"
      ? Math.round(
          detail.order.totalAmount *
            (detail.policy.voucherCompensationPercent / 100),
        )
      : detail.order.totalAmount;

  const isScanningPhoto =
    activeToolName === "analyze_evidence_photo" || isInvestigating;
  const photoAnalyzed =
    detail.status !== "NEW" ||
    liveTraces.some((t) => t.toolName === "analyze_evidence_photo");

  return (
    <div className="space-y-6">
      <Link
        href="/antrean"
        className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--band)]"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Kembali ke antrean
      </Link>

      {/* 2. Page Header (Cols 1-8 Title + Meta, Cols 9-12 Primary Action) */}
      <section className="grid grid-cols-1 items-end gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8">
          <div className="mb-2 flex flex-wrap items-center gap-2.5 text-[13.5px] text-[var(--ink-2)]">
            <span className="font-mono">#{detail.id}</span>
            <span className="text-[var(--border)]">·</span>
            <span className="font-mono">
              Masuk {formatClockWib(detail.claimedAt)}
            </span>
            <span className="text-[var(--border)]">·</span>
            <span className="tabular-nums">
              Nilai pesanan {formatRupiah(detail.order.totalAmount)}
            </span>
          </div>
          <h1 className="text-balance font-display text-[26px] font-bold leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[34px]">
            Klaim retur — {detail.order.productName}
          </h1>
          <p className="mt-1.5 max-w-[64ch] text-[15px] text-[var(--ink-2)]">
            Pembeli {detail.buyer.name}: {detail.complaintText}
          </p>
        </div>

        <div className="flex lg:col-span-4 lg:justify-end">
          {detail.status !== "RESOLVED" ? (
            <button
              type="button"
              disabled={isInvestigating}
              onClick={handleInvestigate}
              className="inline-flex h-[46px] items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-[var(--ink)] px-[22px] text-[14.5px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
            >
              {isInvestigating ? (
                <>
                  <Loader2 className="h-[18px] w-[18px] animate-spin" />
                  <span>Menginvestigasi…</span>
                </>
              ) : (
                <>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polygon points="6 3 20 12 6 21 6 3" />
                  </svg>
                  <span>
                    {detail.status === "NEW"
                      ? "Jalankan investigasi"
                      : "Ulangi investigasi"}
                  </span>
                </>
              )}
            </button>
          ) : (
            <Link
              href="/audit"
              className="inline-flex h-11 items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 text-[14px] font-semibold text-[var(--ink)] hover:border-[var(--ink-2)]"
            >
              Lihat catatan audit
            </Link>
          )}
        </div>
      </section>

      {/* 3. Dark Instrument Stage */}
      <InstrumentStage
        score={detail.fraudScore}
        tone={tone}
        statusLabel={statusLabel}
        sourceLabel={sourceLabel}
        mascotState={mascotState}
        metricLabel={metricLabel}
        metricAmount={metricAmount}
        steps={traceSteps}
        activeTraceStep={activeTraceStep}
        onToggleStep={setActiveTraceStep}
        reducedMotion={reducedMotion}
        isInvestigating={isInvestigating}
        lowRiskMaxScore={detail.policy.lowRiskMaxScore}
        mediumRiskMaxScore={detail.policy.mediumRiskMaxScore}
      />

      {/* 4. Workspace Area Below Stage (7 cols Left + 5 cols Right) */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          <EvidenceScanner
            detail={detail}
            isScanning={isScanningPhoto}
            photoAnalyzed={photoAnalyzed}
            reducedMotion={reducedMotion}
            onOpenLightbox={() => setLightboxOpen(true)}
          />
          <ScoreBreakdown
            breakdown={detail.scoreBreakdown}
            totalScore={detail.fraudScore}
            detail={detail}
          />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <HitlGatePanel
            detail={detail}
            draftResponse={draftResponse}
            onChangeDraft={setDraftResponse}
            isInvestigating={isInvestigating}
            isSubmitting={isSubmitting}
            onDecide={handleDecide}
          />
          <AuditLogCard entries={auditEntries} disputeId={detail.id} />
        </div>
      </section>

      <EvidenceLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        imageUrl={detail.evidencePhotoUrl}
        productName={detail.order.productName}
        sku={detail.order.sku}
        photoHash={detail.evidencePhotoHash}
        visualHint={detail.evidenceVisualHint}
      />
    </div>
  );
}
