"use client";

import React from "react";
import { formatRupiah } from "@/lib/format";
import {
  PerisaiMata,
  getMascotCaption,
  type MascotState,
  type SignalTone,
} from "./PerisaiMata";
import { RiskMeter20 } from "./RiskMeter20";
import { LiveTracePipeline, type TraceStep } from "./LiveTracePipeline";

export interface InstrumentStageProps {
  score: number | null;
  tone: SignalTone;
  statusLabel: string;
  sourceLabel: string;
  mascotState: MascotState;
  metricLabel: string;
  metricAmount: number;
  steps: TraceStep[];
  activeTraceStep: number | null;
  onToggleStep: (index: number | null) => void;
  reducedMotion: boolean;
  isInvestigating: boolean;
  lowRiskMaxScore?: number;
  mediumRiskMaxScore?: number;
}

export function InstrumentStage({
  score,
  tone,
  statusLabel,
  sourceLabel,
  mascotState,
  metricLabel,
  metricAmount,
  steps,
  activeTraceStep,
  onToggleStep,
  reducedMotion,
  isInvestigating,
  lowRiskMaxScore,
  mediumRiskMaxScore,
}: InstrumentStageProps) {
  return (
    <section
      aria-label="Panggung instrumen investigasi agen"
      className="stage-surface rounded-[18px] p-5 md:rounded-[24px] md:p-7"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 9 Columns: Score, 20-Cell Meter, 4-Step Trace */}
        <div className="flex flex-col gap-[22px] lg:col-span-9">
          <RiskMeter20
            score={score}
            tone={tone}
            statusLabel={statusLabel}
            sourceLabel={sourceLabel}
            reducedMotion={reducedMotion}
            isInvestigating={isInvestigating}
            lowRiskMaxScore={lowRiskMaxScore}
            mediumRiskMaxScore={mediumRiskMaxScore}
          />

          <LiveTracePipeline
            steps={steps}
            activeTraceStep={activeTraceStep}
            onToggleStep={onToggleStep}
            reducedMotion={reducedMotion}
          />
        </div>

        {/* Right 3 Columns: Perisai-Mata + Single Bottom Metric */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-[var(--stage-line)] pt-5 sm:flex-row lg:col-span-3 lg:flex-col lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="flex flex-col items-center gap-2.5 sm:flex-row lg:flex-col">
            <PerisaiMata
              state={mascotState}
              tone={tone}
              reducedMotion={reducedMotion}
              width={112}
              height={132}
            />
            <div className="text-center text-[13.5px] text-[var(--on-stage-2)] sm:text-left lg:text-center">
              {getMascotCaption(mascotState)}
            </div>
          </div>

          <div className="w-full border-t border-[var(--stage-line)] pt-4 text-center sm:w-auto sm:border-t-0 sm:pt-0 sm:text-right lg:mt-3 lg:w-full lg:border-t lg:pt-4 lg:text-center">
            <div className="mb-1 text-[13px] text-[var(--on-stage-2)]">
              {metricLabel}
            </div>
            <div className="tabular-nums font-display text-[24px] font-bold tracking-[-0.02em] text-[var(--on-stage)]">
              {formatRupiah(metricAmount)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
