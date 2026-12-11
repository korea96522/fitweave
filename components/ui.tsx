import type { SVGProps } from "react";

type IconName =
  | "arrow"
  | "check"
  | "upload"
  | "spark"
  | "close"
  | "download"
  | "refresh"
  | "trash"
  | "info"
  | "lock"
  | "hanger"
  | "layers";

const PATHS: Record<IconName, string> = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "M4 12.5l5 5L20 6.5",
  upload: "M12 16V4m0 0L7 9m5-5l5 5M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z",
  close: "M6 6l12 12M18 6L6 18",
  download: "M12 4v12m0 0l-5-5m5 5l5-5M4 20h16",
  refresh: "M20 11a8 8 0 10-2.3 5.7M20 5v6h-6",
  trash: "M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13",
  info: "M12 8h.01M11 12h1v5h1",
  lock: "M6 11h12v9H6zM9 11V8a3 3 0 016 0v3",
  hanger: "M12 6a2 2 0 10-2-2M12 6v3L4 15v3h16v-3l-8-6",
  layers: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5",
};

export function Icon({
  name,
  size = 16,
  ...props
}: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`label ${className}`}>{children}</div>;
}

export function ScoreBar({ value, tone = "ink" }: { value: number; tone?: "ink" | "accent" }) {
  return (
    <div className="h-[3px] w-full overflow-hidden rounded-full bg-line">
      <div
        className={tone === "accent" ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-ink"}
        style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` }}
      />
    </div>
  );
}

export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}

export function ModePill({ mode, compact = false }: { mode: "live" | "demo" | "offline"; compact?: boolean }) {
  const copy =
    mode === "live" ? "Live API" : mode === "demo" ? "Demo mode" : "Connecting";
  const dot = mode === "live" ? "bg-forest" : mode === "demo" ? "bg-accent" : "bg-muted";
  return (
    <span
      aria-label={copy}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface px-2.5 py-1.5 text-[11px] tracking-wide text-muted sm:gap-2 sm:px-3"
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      <span className={compact ? "hidden sm:inline" : undefined}>{copy}</span>
    </span>
  );
}
