"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStudio } from "./StudioProvider";
import { ModePill } from "./ui";

const LINKS = [
  { href: "/", label: "Studio" },
  { href: "/closet", label: "Closet" },
  { href: "/looks", label: "Looks" },
];

export function Nav() {
  const pathname = usePathname();
  const { mode, looks } = useStudio();

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-2 px-4 md:px-8">
        <Link href="/" className="group flex shrink-0 items-baseline gap-2.5">
          <span className="font-display text-[22px] leading-none tracking-tightest sm:text-[26px]">
            FitWeave
          </span>
          <span className="hidden text-[10px] uppercase tracking-[0.2em] text-muted lg:inline">
            try-on studio
          </span>
        </Link>

        <nav className="flex items-center gap-0.5">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12.5px] transition sm:px-3.5 sm:text-[13px] ${
                  active ? "bg-ink text-paper" : "text-muted hover:text-ink"
                }`}
              >
                {link.label}
                {link.href === "/looks" && looks.length > 0 ? (
                  <span className={`ml-1.5 text-[11px] ${active ? "text-paper/70" : "text-muted/70"}`}>
                    {looks.length}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ModePill mode={mode ? mode.mode : "offline"} compact />
          {mode ? (
            <span className="hidden text-[11px] text-muted xl:inline">
              {mode.mode === "live" ? `${mode.creditsUsed} credits spent` : "simulated renders"}
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
}
