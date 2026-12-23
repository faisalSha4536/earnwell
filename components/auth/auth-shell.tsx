import type { ReactNode } from "react";
import Link from "next/link";

function EarnwellMark() {
  return (
    <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#A8DDB8]/[0.12] ring-1 ring-[#A8DDB8]/25">
      <div className="absolute inset-0 rounded-xl bg-[radial-gradient(circle_at_30%_30%,rgba(168,221,184,0.35),transparent_65%)]" />
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="relative h-5 w-5 text-[#A8DDB8]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 16.5 9 11l4 4L20 7" />
        <path d="M14 7h6v6" />
      </svg>
    </div>
  );
}

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[#101311] px-4 py-10 sm:px-6">
      <div className="ambient-glow pointer-events-none fixed inset-0 z-0" />
      <div className="pointer-events-none fixed -top-24 right-[-8%] z-0 h-[340px] w-[340px] rounded-full bg-[#A8DDB8]/[0.06] blur-3xl" />
      <div className="pointer-events-none fixed bottom-[8%] left-[10%] z-0 h-[260px] w-[260px] rounded-full bg-[#7FAF93]/[0.05] blur-3xl" />

      <main className="relative z-10 w-full max-w-[460px] animate-fade-rise">
        <Link href="/login" className="mx-auto mb-8 flex w-fit items-center gap-3">
          <EarnwellMark />
          <div className="flex flex-col leading-none">
            <span className="text-[1.1rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
              Earnwell
            </span>
            <span className="mt-1 text-[0.68rem] tracking-[0.18em] text-[#A6AEA8] uppercase">
              Wealth clarity
            </span>
          </div>
        </Link>

        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <p className="text-[0.68rem] font-medium tracking-[0.2em] text-[#8C9690] uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-[1.75rem] font-semibold tracking-[-0.03em] text-[#F3F5F2] sm:text-[2rem]">
            {title}
          </h1>
          <p className="mt-2 text-[0.9rem] leading-relaxed text-[#A6AEA8]">
            {description}
          </p>

          <div className="mt-7">{children}</div>
        </div>

        {footer ? (
          <div className="mt-6 text-center text-[0.84rem] text-[#A6AEA8]">
            {footer}
          </div>
        ) : null}
      </main>
    </div>
  );
}

export const authInputClassName =
  "w-full rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 py-3 text-[0.92rem] text-[#F3F5F2] placeholder:text-[#7F8A84] outline-none transition-all duration-200 focus:border-[#A8DDB8]/45 focus:bg-white/[0.055] focus:ring-3 focus:ring-[#A8DDB8]/[0.10]";

export const authLabelClassName =
  "mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]";

export const authPrimaryButtonClassName =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A8DDB8] px-4 py-3 text-[0.9rem] font-semibold text-[#102016] transition-all duration-200 hover:bg-[#B7E4C4] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#A8DDB8]/30 disabled:cursor-not-allowed disabled:opacity-70";

export const authSecondaryButtonClassName =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.03] px-4 py-3 text-[0.9rem] font-medium text-[#E8ECE9] transition-all duration-200 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-white/10 disabled:cursor-not-allowed disabled:opacity-70";
