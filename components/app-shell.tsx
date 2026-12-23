"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  LineChart,
  Heart,
  Settings,
  Bell,
  Search,
  History,
} from "lucide-react";
import { SignOutButton } from "@/components/auth/sign-out-button";

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  match: (path: string) => boolean;
};

export type AppUser = {
  name: string;
  email: string;
  initials: string;
};

const navItems: NavItem[] = [
  { label: "Overview", href: "/", icon: LayoutDashboard, match: (p) => p === "/" },
  { label: "Trading Records", href: "/trading-records", icon: LineChart, match: (p) => p.startsWith("/trading-records") },
  { label: "Money History", href: "/money-history", icon: History, match: (p) => p.startsWith("/money-history") },
  { label: "Wishlist", href: "/wishlist", icon: Heart, match: (p) => p.startsWith("/wishlist") },
];

function EarnwellLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#A8DDB8]/[0.12] ring-1 ring-[#A8DDB8]/25">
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
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-[1.05rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
            Earnwell
          </span>
          <span className="mt-1 text-[0.68rem] tracking-[0.18em] text-[#A6AEA8] uppercase">
            Wealth clarity
          </span>
        </div>
      )}
    </div>
  );
}

function Sidebar({ user, pathname }: { user: AppUser; pathname: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-white/[0.08] bg-[#121614]/80 px-5 py-6 backdrop-blur-2xl md:flex">
      <div className="px-2 pb-8">
        <EarnwellLogo />
      </div>

      <div className="px-2 pb-3">
        <p className="text-[0.65rem] font-medium tracking-[0.22em] text-[#7E8882] uppercase">
          Workspace
        </p>
      </div>

      <nav className="flex flex-1 flex-col gap-1.5" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={[
                "group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-[0.92rem] transition-all duration-200",
                active
                  ? "bg-[#A8DDB8]/[0.11] text-[#F3F5F2] shadow-[inset_0_1px_0_rgba(168,221,184,0.12)]"
                  : "text-[#A6AEA8] hover:bg-white/[0.04] hover:text-[#F3F5F2]",
              ].join(" ")}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-[#A8DDB8]" />
              )}
              <Icon
                className={[
                  "h-[18px] w-[18px] transition-colors duration-200",
                  active
                    ? "text-[#A8DDB8]"
                    : "text-[#8C9690] group-hover:text-[#C9D2CC]",
                ].join(" ")}
                strokeWidth={1.8}
              />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 border-t border-white/[0.07] pt-5">
        <a
          href="#"
          className="group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[0.92rem] text-[#A6AEA8] transition-all duration-200 hover:bg-white/[0.04] hover:text-[#F3F5F2]"
        >
          <Settings
            className="h-[18px] w-[18px] text-[#8C9690] transition-colors duration-200 group-hover:text-[#C9D2CC]"
            strokeWidth={1.8}
          />
          <span className="font-medium">Settings</span>
        </a>

        <div className="mt-5 glass-soft rounded-2xl p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,#A8DDB8_0%,#6FAE86_100%)] text-[0.72rem] font-semibold text-[#102016]">
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#F3F5F2]">
                {user.name}
              </p>
              <p className="truncate text-[0.72rem] text-[#8F9993]">
                {user.email}
              </p>
            </div>
          </div>
          <SignOutButton className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[0.78rem] font-medium text-[#C9D2CC] transition-colors duration-200 hover:bg-white/[0.06] hover:text-[#F3F5F2] disabled:cursor-not-allowed disabled:opacity-70" />
        </div>
      </div>
    </aside>
  );
}

function MobileNav({ pathname }: { pathname: string }) {
  const mobileItems = [
    { label: "Overview", href: "/", icon: LayoutDashboard, match: (p: string) => p === "/" },
    { label: "Trading", href: "/trading-records", icon: LineChart, match: (p: string) => p.startsWith("/trading-records") },
    { label: "History", href: "/money-history", icon: History, match: (p: string) => p.startsWith("/money-history") },
    { label: "Wishlist", href: "/wishlist", icon: Heart, match: (p: string) => p.startsWith("/wishlist") },
    { label: "Settings", href: "#", icon: Settings, match: () => false },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#121614]/88 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-2xl md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto flex max-w-md items-center justify-around">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);
          return (
            <Link
              key={item.label}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={[
                "flex min-w-[64px] flex-col items-center gap-1 rounded-xl px-2 py-2 transition-colors duration-200",
                active ? "text-[#A8DDB8]" : "text-[#8E9892]",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-200",
                  active ? "bg-[#A8DDB8]/[0.12]" : "",
                ].join(" ")}
              >
                <Icon className="h-[20px] w-[20px]" strokeWidth={1.8} />
              </span>
              <span className="text-[0.67rem] font-medium tracking-[0.01em]">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function TopBar({ user, pathname }: { user: AppUser; pathname: string }) {
  const title = pathname.startsWith("/trading-records")
    ? "Trading Records"
    : pathname.startsWith("/money-history")
      ? "Money History"
      : pathname.startsWith("/wishlist")
        ? "Wishlist"
        : "Overview";
  return (
    <header className="sticky top-0 z-20 -mx-4 mb-6 border-b border-white/[0.06] bg-[#101311]/70 px-4 py-4 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="md:hidden">
            <EarnwellLogo compact />
          </div>
          <div className="hidden md:block">
            <p className="text-[0.7rem] font-medium tracking-[0.2em] text-[#7F8A84] uppercase">
              Dashboard
            </p>
            <h1 className="mt-1 text-[1.35rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 text-sm text-[#8E9892] sm:flex">
            <Search className="h-4 w-4" />
            <span className="pr-6 text-[0.82rem]">Quick search</span>
          </div>
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#A6AEA8] transition-colors duration-200 hover:bg-white/[0.06] hover:text-[#F3F5F2]"
          >
            <Bell className="h-[18px] w-[18px]" strokeWidth={1.8} />
            <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[#A8DDB8]" />
          </button>
          <div className="ml-1 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1 pl-1 pr-1 sm:pr-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#A8DDB8_0%,#6FAE86_100%)] text-[0.68rem] font-semibold text-[#102016]">
              {user.initials}
            </div>
            <div className="hidden sm:block">
              <p className="max-w-[140px] truncate text-[0.8rem] font-medium leading-none text-[#F3F5F2]">
                {user.name}
              </p>
              <p className="mt-1 max-w-[140px] truncate text-[0.66rem] leading-none text-[#8F9993]">
                {user.email}
              </p>
            </div>
            <div className="hidden h-6 w-px bg-white/[0.08] sm:block" />
            <SignOutButton
              iconOnly
              label="Sign out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8E9892] transition-colors duration-200 hover:bg-white/[0.05] hover:text-[#F3F5F2] disabled:cursor-not-allowed disabled:opacity-70"
            />
          </div>
        </div>
      </div>
      <div className="mt-4 md:hidden">
        <p className="text-[0.65rem] font-medium tracking-[0.2em] text-[#7F8A84] uppercase">
          Dashboard
        </p>
        <h1 className="mt-1 text-[1.3rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
          {title}
        </h1>
      </div>
    </header>
  );
}

export function AppShell({
  children,
  user,
}: {
  children: ReactNode;
  user: AppUser;
}) {
  const pathname = usePathname();
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#101311]">
      <div className="ambient-glow pointer-events-none fixed inset-0 z-0" />
      <div className="pointer-events-none fixed -top-24 right-[-8%] z-0 h-[340px] w-[340px] rounded-full bg-[#A8DDB8]/[0.06] blur-3xl" />
      <div className="pointer-events-none fixed bottom-[10%] left-[18%] z-0 h-[260px] w-[260px] rounded-full bg-[#7FAF93]/[0.05] blur-3xl" />

      <Sidebar user={user} pathname={pathname} />

      <div className="relative z-10 md:pl-[260px]">
        <div className="mx-auto flex min-h-screen w-full max-w-[1520px] flex-col px-4 pb-28 sm:px-6 md:pb-10 lg:px-8">
          <TopBar user={user} pathname={pathname} />
          <main className="flex-1 pb-4">{children}</main>
          <footer className="hidden border-t border-white/[0.06] py-5 text-[0.75rem] text-[#7E8882] md:flex md:items-center md:justify-between">
            <span>© 2026 Earnwell. Built for steady growth.</span>
            <span className="tracking-[0.02em]">Your progress, clearly measured.</span>
          </footer>
        </div>
      </div>

      <MobileNav pathname={pathname} />
    </div>
  );
}
