"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

export interface TraceStep {
  id: string;
  toolName: string;
  subtitle: string;
  status: "idle" | "running" | "ok" | "flag";
  latencyMs?: number;
  payload?: Record<string, unknown>;
}

export interface LiveTracePipelineProps {
  steps: TraceStep[];
  activeTraceStep: number | null;
  onToggleStep: (index: number | null) => void;
  reducedMotion?: boolean;
}

function StepIcon({ status }: { status: TraceStep["status"] }) {
  if (status === "running") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle
          cx="8"
          cy="8"
          r="5"
          stroke="#F2F0EB"
          strokeWidth="1.5"
          strokeDasharray="10 6"
        />
      </svg>
    );
  }
  if (status === "ok") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6.5" fill="#4EC393" />
        <path
          d="M5.2 8.2L7.1 10.1L11 6.2"
          stroke="#0F1114"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (status === "flag") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6.5" fill="#EC6B52" />
        <path
          d="M8 4.8V8.6M8 11.2V11.3"
          stroke="#0F1114"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="5" stroke="#5C616B" strokeWidth="1.5" />
    </svg>
  );
}

export function LiveTracePipeline({
  steps,
  activeTraceStep,
  onToggleStep,
}: LiveTracePipelineProps) {
  const [copied, setCopied] = useState(false);

  const selectedStep =
    activeTraceStep !== null ? steps[activeTraceStep] ?? null : null;

  const copyPayload = async () => {
    if (!selectedStep?.payload) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(selectedStep.payload, null, 2),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="border-t border-[var(--stage-line)] pt-5">
      <div className="mb-3.5 flex items-center justify-between">
        <span className="text-[14px] font-medium text-[var(--on-stage-2)]">
          Alur eksekusi alat agen (klik langkah selesai untuk melihat JSON)
        </span>
      </div>

      {/* 4-Step Pipeline matching backend investigation tools */}
      <div className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-2 xl:grid-cols-[1fr_20px_1fr_20px_1fr_20px_1fr] xl:gap-0">
        {steps.map((step, idx) => {
          const isClickable = step.status === "ok" || step.status === "flag";
          const isSelected = activeTraceStep === idx && isClickable;

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                disabled={!isClickable}
                aria-expanded={isSelected}
                onClick={() => onToggleStep(isSelected ? null : idx)}
                className={`flex w-full flex-col gap-1.5 rounded-[12px] border px-3.5 py-3 text-left transition active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-stage)] disabled:cursor-default disabled:opacity-65 ${
                  isSelected
                    ? "border-[var(--on-stage)] bg-[#1A1E24]"
                    : step.status === "running"
                      ? "border-[var(--on-stage)] bg-[var(--stage-well)]"
                      : "border-[var(--stage-line)] bg-[var(--stage-well)] hover:border-[var(--on-stage-2)] disabled:hover:border-[var(--stage-line)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                    <StepIcon status={step.status} />
                  </span>
                  <span className="tabular-nums font-mono text-[13px] text-[var(--on-stage-2)]">
                    {step.latencyMs !== undefined ? `${step.latencyMs} ms` : "—"}
                  </span>
                </div>
                <span className="truncate font-mono text-[13px] font-medium text-[var(--on-stage)]">
                  {step.toolName}
                </span>
                <span className="truncate text-[13px] text-[var(--on-stage-2)]">
                  {step.subtitle}
                </span>
              </button>

              {idx < steps.length - 1 ? (
                <div
                  aria-hidden="true"
                  className="hidden h-5 w-5 items-center justify-center xl:flex"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 36 20"
                    preserveAspectRatio="none"
                  >
                    <line
                      x1="0"
                      y1="10"
                      x2="36"
                      y2="10"
                      stroke="#2D323A"
                      strokeWidth="1.5"
                    />
                    <line
                      x1="0"
                      y1="10"
                      x2="36"
                      y2="10"
                      className={`connector-progress ${
                        step.status === "ok" || step.status === "flag"
                          ? "drawn"
                          : ""
                      }`}
                    />
                  </svg>
                </div>
              ) : null}
            </React.Fragment>
          );
        })}
      </div>

      {/* Inline Recessed JSON Drawer */}
      {selectedStep && selectedStep.payload ? (
        <div className="anim-fade-slide mt-3.5 rounded-[12px] border border-[var(--stage-line)] bg-[var(--stage-well)] px-4 py-3.5">
          <div className="mb-2 flex items-center justify-between gap-2 text-[13px] text-[var(--on-stage-2)]">
            <span className="font-mono">
              {selectedStep.toolName} · {selectedStep.latencyMs ?? 0} ms
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyPayload}
                className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 font-mono text-[13px] text-[var(--on-stage-2)] transition hover:bg-[var(--stage)] hover:text-[var(--on-stage)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onToggleStep(null)}
                className="inline-flex h-7 items-center rounded-full px-2.5 text-[13px] text-[var(--on-stage-2)] transition hover:bg-[var(--stage)] hover:text-[var(--on-stage)]"
              >
                Tutup
              </button>
            </div>
          </div>
          <pre className="trace-scroll m-0 overflow-x-auto whitespace-pre font-mono text-[13px] leading-[1.5] text-[var(--on-stage)]">
            {JSON.stringify(selectedStep.payload, null, 2)}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
