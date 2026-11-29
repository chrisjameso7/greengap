"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { AsyncState } from "@/lib/useAsync";
import { useIllustrative } from "@/lib/useIllustrative";

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden="true" className={cn("skeleton", className)} style={style} />;
}

/** Screen-reader-only "Loading…" plus visual skeleton children. */
export function Loading({ label = "Loading", children }: { label?: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: Error; onRetry?: () => void; className?: string }) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-start gap-3 rounded-row border border-dashed border-border-strong p-5", className)}
    >
      <div>
        <div className="font-semibold text-amber-light">Couldn’t load this section</div>
        <div className="mt-1 text-[13px] text-fg-soft">{error.message}</div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-ghost min-h-[38px] px-3.5 py-2 text-xs">
          Try again
        </button>
      )}
    </div>
  );
}

/** Renders skeleton → error → children(data) for one async resource. */
export function Async<T>({
  state,
  skeleton,
  children,
  label,
}: {
  state: AsyncState<T>;
  skeleton: ReactNode;
  children: (data: T) => ReactNode;
  label?: string;
}) {
  if (state.error) return <ErrorState error={state.error} onRetry={state.reload} />;
  if (state.data === undefined) return <Loading label={label}>{skeleton}</Loading>;
  return <>{children(state.data)}</>;
}

/** Short notice for a section whose data failed (the retry lives in a nearby ErrorState). */
export function Unavailable({ className }: { className?: string }) {
  return <p className={cn("m-0 text-[13px] text-fg-soft", className)}>Data unavailable right now.</p>;
}

/** "Illustrative data" chip — rendered while mocks are on or the backend reports demo figures. */
export function IllustrativeBadge({ className }: { className?: string }) {
  const illustrative = useIllustrative();
  if (!illustrative) return null;
  return (
    <span className={cn("rounded-pill bg-amber-wash px-3 py-1.5 text-xs font-semibold text-amber-light", className)}>
      Illustrative data
    </span>
  );
}
