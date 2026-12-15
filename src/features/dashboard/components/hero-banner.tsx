import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export function HeroBanner() {
  return (
    <section
      aria-label="Apresentação da SOC Academy"
      className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#0b1526] text-[#f1f5f9]"
    >
      {/* Malha técnica discreta de fundo */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="soc-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="#1e3a5f"
              strokeWidth="0.8"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#soc-grid)" />
      </svg>

      {/* Detalhe geométrico diagonal no canto direito, coerente com a referência */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 -right-6 hidden h-44 w-24 rotate-[32deg] bg-[#1d4ed8]/35 md:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 right-8 hidden h-44 w-4 rotate-[32deg] bg-[#0ea5e9]/65 md:block"
      />

      <div className="relative z-10 grid items-center gap-6 px-6 py-7 sm:px-7 md:grid-cols-[minmax(0,1.45fr)_minmax(0,0.85fr)]">
        <div className="space-y-3">
          <span className="inline-block rounded-md border border-[#0ea5e9]/35 bg-[#0ea5e9]/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#38bdf8]">
            Sua Jornada em Cibersegurança
          </span>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              SOC Academy
            </h1>
            <p className="mt-1 text-base font-semibold text-[#e2e8f0] sm:text-lg">
              Estude. Pratique. Evolua.
            </p>
          </div>

          <p className="max-w-lg text-xs leading-relaxed text-[#94a3b8] sm:text-sm">
            Sua plataforma completa para dominar a cibersegurança, com um roadmap
            estruturado e conteúdo de qualidade.
          </p>

          <div className="pt-1.5">
            <Link
              href="/roadmap"
              className={buttonClasses({
                variant: "primary",
                size: "md",
                className: "px-4 font-semibold",
              })}
            >
              <span>Ver Meu Roadmap</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Composição vetorial técnica própria (leve, sem imagem pesada) */}
        <div
          aria-hidden="true"
          className="hidden items-center justify-end gap-5 pr-4 md:flex"
        >
          <svg
            width="108"
            height="108"
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0 opacity-90"
          >
            <rect
              x="8"
              y="14"
              width="104"
              height="74"
              rx="8"
              fill="#0a1222"
              stroke="#1e3a5f"
              strokeWidth="1.5"
            />
            <circle cx="22" cy="26" r="2.5" fill="#38bdf8" />
            <circle cx="31" cy="26" r="2.5" fill="#1d4ed8" />
            <circle cx="40" cy="26" r="2.5" fill="#334155" />
            <path
              d="M20 44H56M20 54H78M20 64H48M20 74H68"
              stroke="#2563eb"
              strokeOpacity="0.55"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M84 36L98 42V55C98 64.5 91.8 72.1 84 75C76.2 72.1 70 64.5 70 55V42L84 36Z"
              fill="#0e2240"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <path
              d="M78.5 55.5L82.2 59.2L89.5 51.8"
              stroke="#38bdf8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M42 98H78"
              stroke="#1e3a5f"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>

          <div className="select-none text-right font-mono leading-[1.08] tracking-wider">
            <p className="text-xl font-bold text-[#60a5fa]">THINK</p>
            <p className="text-xl font-bold text-[#38bdf8]">DEFEND</p>
            <p className="text-xl font-bold text-[#93c5fd]">EVOLVE</p>
          </div>
        </div>
      </div>
    </section>
  );
}
