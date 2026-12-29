"use client";

import React, { useEffect, useState } from "react";
import type { SignalTone } from "./PerisaiMata";

export interface RiskMeter20Props {
  score: number | null;
  tone: SignalTone;
  statusLabel: string;
  sourceLabel: string;
  reducedMotion?: boolean;
  isInvestigating?: boolean;
  lowRiskMaxScore?: number;
  mediumRiskMaxScore?: number;
}

const TOTAL_CELLS = 20;

const TONE_TEXT_COLOR: Record<SignalTone, string> = {
  neutral: "var(--on-stage)",
  safe: "var(--safe-stage)",
  caution: "var(--caution-stage)",
  risk: "var(--risk-stage)",
};

const TONE_CELL_HEX: Record<Exclude<SignalTone, "neutral">, string> = {
  safe: "#4EC393",
  caution: "#E8B24A",
  risk: "#EC6B52",
};

export function RiskMeter20({
  score,
  tone,
  statusLabel,
  sourceLabel,
  reducedMotion = false,
  isInvestigating = false,
  lowRiskMaxScore = 34,
  mediumRiskMaxScore = 64,
}: RiskMeter20Props) {
  const highRiskMin = mediumRiskMaxScore + 1;
  const target = score ?? 0;
  const [displayVal, setDisplayVal] = useState<number>(target);
  const [popped, setPopped] = useState(false);

  useEffect(() => {
    if (score === null) {
      setDisplayVal(0);
      setPopped(false);
      return;
    }

    if (
      reducedMotion ||
      (typeof document !== "undefined" &&
        document.body.classList.contains("reduced-motion"))
    ) {
      setDisplayVal(target);
      setPopped(false);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const duration = 680;
    let didPop = false;

    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(eased * target);
      setDisplayVal(val);

      if (val >= highRiskMin && !didPop) {
        didPop = true;
        setPopped(true);
      }

      if (p < 1) {
        rafId = requestAnimationFrame(frame);
      }
    };

    setPopped(false);
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [score, target, reducedMotion, highRiskMin]);

  const stepTone: Exclude<SignalTone, "neutral"> =
    displayVal > mediumRiskMaxScore
      ? "risk"
      : displayVal > lowRiskMaxScore
        ? "caution"
        : "safe";
  const activeTone: SignalTone =
    score === null ? "neutral" : displayVal === target ? tone : stepTone;
  const litCells =
    score === null ? 0 : Math.round((displayVal / 100) * TOTAL_CELLS);
  const litColor =
    activeTone === "neutral" ? "#1D2127" : TONE_CELL_HEX[activeTone];

  return (
    <div className="space-y-5">
      {/* Label row + Giant Hero Score */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[14px] font-medium text-[var(--on-stage-2)]">
            Skor risiko fraud
          </span>
          <span className="font-mono text-[13px] text-[var(--on-stage-2)]">
            {sourceLabel}
          </span>
        </div>

        <div className="mt-1 flex flex-wrap items-baseline gap-[18px]">
          <div
            className={`inline-flex items-start leading-[0.9] transition-colors duration-200 ${
              popped ? "anim-score-pop" : ""
            }`}
            style={{ color: TONE_TEXT_COLOR[activeTone] }}
          >
            <span className="tabular-nums font-display text-[60px] font-bold tracking-[-0.045em] md:text-[88px]">
              {String(displayVal).padStart(2, "0")}
            </span>
            <span className="ml-1 mt-1.5 font-display text-[22px] font-semibold leading-none text-[var(--on-stage-2)] md:text-[33px]">
              /100
            </span>
          </div>

          <span
            className="text-[18px] font-semibold transition-colors duration-200"
            style={{
              color:
                score === null || isInvestigating
                  ? "var(--on-stage-2)"
                  : TONE_TEXT_COLOR[tone],
            }}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      {/* 20-Cell Segmented Risk Meter + Stem Ticks */}
      <div className="flex flex-col gap-2">
        <div
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score ?? 0}
          aria-label="Meter skor risiko fraud"
          className="grid h-[44px] gap-1 rounded-[12px] border border-[var(--stage-line)] bg-[var(--stage-well)] p-2"
          style={{ gridTemplateColumns: "repeat(20, minmax(0, 1fr))" }}
        >
          {Array.from({ length: TOTAL_CELLS }).map((_, idx) => {
            const isLit = idx < litCells;
            return (
              <div
                key={idx}
                className="relative overflow-hidden rounded-[4px] transition-colors duration-150"
                style={{
                  backgroundColor: isLit ? litColor : "#1D2127",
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

        {/* Scale ticks 0 · lowRiskMax · mediumRiskMax · 100 with 1x5px vertical stem */}
        <div
          aria-hidden="true"
          className="relative h-5 font-mono text-[13px] text-[var(--on-stage-2)]"
        >
          <span className="absolute left-0 top-0 flex flex-col items-start">
            <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
            <span>0</span>
          </span>
          <span
            className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
            style={{ left: `${lowRiskMaxScore}%` }}
          >
            <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
            <span>{lowRiskMaxScore}</span>
          </span>
          <span
            className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
            style={{ left: `${mediumRiskMaxScore}%` }}
          >
            <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
            <span>{mediumRiskMaxScore}</span>
          </span>
          <span className="absolute right-0 top-0 flex flex-col items-end">
            <span className="mb-0.5 block h-[5px] w-px bg-[var(--stage-line)]" />
            <span>100</span>
          </span>
        </div>
      </div>
    </div>
  );
}
