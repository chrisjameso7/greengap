"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isMock } from "@/lib/api";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/", label: "Overview", match: (p: string) => p === "/" },
  { href: "/countries/NGA", label: "Countries", match: (p: string) => p.startsWith("/countries") },
  { href: "/score", label: "Score a profile", match: (p: string) => p.startsWith("/score") },
  { href: "/method", label: "Method", match: (p: string) => p.startsWith("/method") },
];

export function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" className="flex-none">
      <circle cx="13" cy="13" r="12" fill="#5CF2A6" />
      <path
        d="M7 17.5V13M11 17.5V10M15 17.5c0-5 2.5-8 6-8.5-.3 4.5-2.8 7-6 7.5"
        fill="none"
        stroke="#050C0A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function NavCta({ pathname }: { pathname: string }) {
  if (pathname.startsWith("/score")) {
    return (
      <span
        className={cn(
          "ml-1.5 rounded-pill px-4 py-[11px] text-xs font-semibold",
          isMock ? "bg-amber-wash text-amber-light" : "bg-mint-wash text-mint",
        )}
      >
        <span aria-hidden="true">● </span>
        {isMock ? "Illustrative model" : "Model live"}
      </span>
    );
  }
  const label = pathname.startsWith("/countries") ? "Download brief" : "Export report";
  return (
    <button type="button" onClick={() => window.print()} className="btn-mint ml-1.5">
      {label}
    </button>
  );
}

export function FloatingNav() {
  const pathname = usePathname() ?? "/";
  return (
    <div className="sticky top-4 z-20 flex justify-center print:hidden">
      <nav
        aria-label="Main"
        className="flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-[28px] border border-border-nav bg-surface-raised py-[7px] pl-[18px] pr-[7px] shadow-nav md:rounded-pill"
      >
        <Link href="/" className="mr-2.5 flex items-center gap-2 text-fg" aria-label="GreenGap home">
          <Logo />
          <span className="font-display text-[17px] font-bold tracking-[-0.02em]">GreenGap</span>
        </Link>
        {LINKS.map((l) => {
          const active = l.match(pathname);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-pill py-2.5 transition-colors",
                active
                  ? "bg-fg px-[18px] font-semibold text-page shadow-nav-active"
                  : "px-4 font-medium text-fg-soft hover:bg-surface-hover hover:text-fg",
              )}
            >
              {l.label}
            </Link>
          );
        })}
        <NavCta pathname={pathname} />
      </nav>
    </div>
  );
}
