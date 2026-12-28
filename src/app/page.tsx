import Link from "next/link";

const STOPS = [
  {
    tag: "LV.1 · MASALAH",
    title: "Klaim retur bisa direkayasa",
    text: "Foto tidak sesuai barang dan klaim berulang bisa menggerus margin toko. Mengecek resi, riwayat pembeli, dan foto satu per satu memakan waktu.",
    x: "70%",
    side: "md:mr-[42%]",
  },
  {
    tag: "LV.2 · SOLUSI",
    title: "Agen yang menyelidiki untukmu",
    text: "Agen mengecek resi ekspedisi, riwayat klaim, dan foto bukti, lalu menghitung skor risiko fraud 0–100. Keputusan akhir tetap di tangan manusia.",
    x: "30%",
    side: "md:ml-[42%]",
  },
  {
    tag: "FINISH · DISPUTEOPS",
    title: "Ruang kendali investigasi retur",
    text: "Satu dasbor berisi antrean klaim, hasil investigasi, draf balasan ke pembeli, kebijakan toko, dan jejak audit.",
    x: "70%",
    side: "md:mr-[42%]",
  },
];

const BOT = [
  "....X....",
  "....X....",
  ".XXXXXXX.",
  ".XOOXOOX.",
  ".XOOXOOX.",
  ".XXXXXXX.",
  ".XXOOOXX.",
  "..XXXXX..",
  "...X.X...",
];

const TOOLS = [
  { name: "cek_resi_ekspedisi", title: "Pelacak Resi", text: "Memeriksa status kurir dan SLA pengiriman." },
  { name: "kueri_riwayat_fraud", title: "Detektif Riwayat", text: "Melihat jejak klaim pembeli sebelumnya." },
  { name: "verifikasi_foto_bukti", title: "Pemindai Foto", text: "Mencocokkan foto bukti dengan pesanan dan garansi toko." },
];

const LEVELS = [
  { range: "0–29", label: "Risiko rendah", color: "var(--safe)" },
  { range: "30–69", label: "Perlu ditinjau", color: "var(--caution)" },
  { range: "70–100", label: "Risiko tinggi", color: "var(--risk)" },
];

const button =
  "inline-flex h-12 items-center gap-2 rounded-full bg-[var(--ink)] px-6 text-[15px] font-semibold text-[var(--on-ink)] transition hover:bg-[var(--ink-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2";

export default function LandingPage() {
  return (
    <div className="space-y-12">
      <style>{`
        @keyframes jalan { to { stroke-dashoffset: -32; } }
        @keyframes layang { 50% { transform: translateY(-10px); } }
        @keyframes isi { from { opacity: .15; } to { opacity: 1; } }
        @media (prefers-reduced-motion: no-preference) {
          .bot { animation: layang 1.6s steps(4) infinite; }
          .blok { animation: isi .3s steps(2) both; }
        }
        @media (prefers-reduced-motion: no-preference) { .rute { animation: jalan 1.2s linear infinite; } }
      `}</style>

      <section className="rounded-[32px] bg-[var(--stage)] px-6 py-12 text-center text-[var(--on-stage)] [background-image:linear-gradient(var(--stage-line)_1px,transparent_1px),linear-gradient(90deg,var(--stage-line)_1px,transparent_1px)] [background-size:32px_32px]">
        <svg aria-hidden="true" viewBox="0 0 9 9" shapeRendering="crispEdges" className="bot mx-auto mb-5 h-24 w-24">
          {BOT.flatMap((row, y) =>
            row.split("").map((c, x) =>
              c === "." ? null : (
                <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={c === "X" ? "var(--on-stage)" : "var(--risk)"} />
              ),
            ),
          )}
        </svg>
        <p className="font-mono text-[13px] text-[var(--safe-stage)]">▶ MISI: BONGKAR KLAIM PALSU</p>
        <h1 className="mx-auto mt-3 max-w-2xl font-display text-[36px] font-bold leading-tight md:text-[52px]">
          Selidiki dulu, baru refund.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-[16px] text-[var(--on-stage-2)]">
          DisputeOps adalah agen AI yang membantu penjual online memeriksa komplain dan retur.
        </p>
        <Link href="/antrean" className={`${button} mt-8 !bg-[var(--on-stage)] !text-[var(--stage)]`}>
          Masuk ke DisputeOps →
        </Link>

        <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-well)] p-4 text-left">
          <p className="flex justify-between font-mono text-[12px] text-[var(--on-stage-2)]">
            <span>CONTOH SKOR RISIKO</span>
            <span className="text-[var(--caution-stage)]">75/100</span>
          </p>
          <div aria-hidden="true" className="mt-3 grid grid-cols-[repeat(20,1fr)] gap-1">
            {Array.from({ length: 20 }, (_, i) => (
              <span
                key={i}
                style={{ animationDelay: `${i * 80}ms` }}
                className={`h-6 rounded-sm ${i < 15 ? "blok bg-[var(--caution-stage)]" : "bg-[var(--stage-line)]"}`}
              />
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Rute dari masalah ke solusi" className="relative">
        {/* Garis S, hanya di layar lebar */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 hidden h-full w-full md:block"
        >
          <path
            className="rute"
            d="M70 16.67 C70 33.33 30 33.33 30 50 C30 66.67 70 66.67 70 83.33"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="6"
            strokeDasharray="10 6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <ol className="grid gap-6 md:auto-rows-fr md:gap-0">
          {STOPS.map((stop, i) => (
            <li key={stop.tag} className="relative flex items-center md:min-h-[260px]">
              <div className={`w-full rounded-3xl border-2 border-[var(--ink)] bg-[var(--surface)] p-6 shadow-[6px_6px_0_var(--ink)] ${stop.side}`}>
                <p className="font-mono text-[12px] font-bold text-[var(--risk)]">{stop.tag}</p>
                <h2 className="mt-2 font-display text-[24px] font-bold">{stop.title}</h2>
                <p className="mt-2 text-[15px] text-[var(--ink-2)]">{stop.text}</p>
                {i === 2 && (
                  <Link href="/antrean" className={`${button} mt-5`}>
                    Coba sekarang →
                  </Link>
                )}
              </div>
              {/* Titik rute bergaya pixel */}
              <span
                aria-hidden="true"
                style={{ left: stop.x }}
                className="absolute top-1/2 hidden h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center border-4 border-[var(--ink)] bg-[var(--caution-stage)] font-mono text-[20px] font-bold shadow-[4px_4px_0_var(--ink)] md:flex"
              >
                {i === 2 ? "★" : i + 1}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="alat">
        <h2 id="alat" className="text-center font-display text-[28px] font-bold">Tiga skill sang agen</h2>
        <ul className="mt-6 grid gap-5 md:grid-cols-3">
          {TOOLS.map((tool, i) => (
            <li key={tool.name} className="rounded-2xl border-2 border-[var(--ink)] bg-[var(--surface)] p-5 shadow-[6px_6px_0_var(--ink)] transition hover:-translate-y-1">
              <p className="font-mono text-[12px] text-[var(--ink-2)]">SKILL 0{i + 1}</p>
              <h3 className="mt-1 font-display text-[20px] font-bold">{tool.title}</h3>
              <p className="mt-2 text-[14px] text-[var(--ink-2)]">{tool.text}</p>
              <code className="mt-4 inline-block rounded bg-[var(--band)] px-2 py-1 font-mono text-[12px]">{tool.name}</code>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Level risiko" className="grid gap-3 sm:grid-cols-3">
        {LEVELS.map((level) => (
          <div key={level.range} style={{ borderColor: level.color }} className="border-l-8 bg-[var(--surface)] p-4">
            <p className="font-mono text-[22px] font-bold">{level.range}</p>
            <p className="text-[14px] text-[var(--ink-2)]">{level.label}</p>
          </div>
        ))}
      </section>

      <section className="rounded-[32px] bg-[var(--band)] px-6 py-10 text-center">
        <p className="font-mono text-[13px] text-[var(--ink-2)]">PRESS START</p>
        <h2 className="mt-2 font-display text-[28px] font-bold">Siap memeriksa klaim pertama?</h2>
        <Link href="/antrean" className={`${button} mt-6`}>▶ Mulai investigasi</Link>
      </section>
    </div>
  );
}
