"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDisputeStore } from "@/store/useDisputeStore";

const NAV_ROUTES = [
  { href: "/antrean", label: "Antrean" },
  { href: "/policies", label: "Kebijakan" },
  { href: "/audit", label: "Audit" },
];

export function TopBar() {
  const pathname = usePathname();
  const reducedMotion = useDisputeStore((s) => s.reducedMotion);
  const setReducedMotion = useDisputeStore((s) => s.setReducedMotion);
  const toggleReducedMotion = useDisputeStore((s) => s.toggleReducedMotion);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("disputeops-reduced-motion");
      if (saved === "1") {
        setReducedMotion(true);
        return;
      }
      if (saved === "0") {
        setReducedMotion(false);
        return;
      }
    } catch {
      // Ignore storage access errors
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [setReducedMotion]);

  const isDisputePage = pathname.startsWith("/disputes/");

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[var(--border)] bg-[var(--bg)]">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-4 px-4 md:px-6">
        {/* Left: Prototype Micro-Logo Perisai-Mata (26x30) + Wordmark */}
        <div className="flex shrink-0 items-center gap-4">
          <Link
            href="/"
            aria-label="DisputeOps"
            className="inline-flex items-center gap-2.5 rounded-full py-1 text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
          >
            <svg
              width="26"
              height="30"
              viewBox="0 0 26 30"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M13 1.5L23.5 5.5V14.2C23.5 21.1 18.9 26.2 13 28.5C7.1 26.2 2.5 21.1 2.5 14.2V5.5L13 1.5Z"
                fill="#FFFFFF"
                stroke="#181A1F"
                strokeWidth="2"
              />
              <rect x="6.5" y="9" width="13" height="6" rx="3" fill="#16191D" />
              <circle cx="10.2" cy="12" r="1.3" fill="#F2F0EB" />
              <circle cx="15.8" cy="12" r="1.3" fill="#F2F0EB" />
            </svg>
            <span className="font-display text-[20px] font-bold tracking-[-0.02em]">
              DisputeOps
            </span>
          </Link>

          {isDisputePage ? (
            <nav
              aria-label="Navigasi halaman"
              className="hidden items-center gap-1 lg:flex"
            >
              {NAV_ROUTES.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full px-2.5 py-1 text-[13.5px] font-medium text-[var(--ink-2)] transition hover:text-[var(--ink)]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>

        {/* Center: navigasi utama (tidak tampil di halaman detail tiket) */}
        {!isDisputePage ? (
          <nav
            aria-label="Navigasi utama"
            className="inline-flex items-center gap-1 rounded-full bg-[var(--band)] p-1"
          >
            {NAV_ROUTES.map((item) => {
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center whitespace-nowrap rounded-full px-4 py-[7px] text-[13.5px] transition active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
                    active
                      ? "pill-active-shadow bg-[var(--surface)] font-semibold text-[var(--ink)]"
                      : "font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        {/* Right: Data contoh text + Kurangi gerak pill */}
        <div className="flex shrink-0 items-center gap-4">
          <span className="hidden text-[13px] text-[var(--ink-2)] md:inline">
            Data contoh
          </span>
          <button
            type="button"
            aria-pressed={reducedMotion}
            onClick={toggleReducedMotion}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] ${
              reducedMotion
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--on-ink)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink-2)]"
            }`}
          >
            <span>Kurangi gerak</span>
          </button>
        </div>
      </div>
    </header>
  );
}
