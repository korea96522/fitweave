"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStudio } from "@/components/StudioProvider";
import { Icon, Label } from "@/components/ui";

export default function LooksPage() {
  const { looks, openLook, deleteLook } = useStudio();
  const router = useRouter();

  return (
    <main className="mx-auto max-w-[1240px] px-5 pb-10 pt-10 md:px-8">
      <div className="border-b border-line pb-8">
        <Label>Saved</Label>
        <h1 className="mt-2 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.95] tracking-tightest">
          Your looks
        </h1>
        <p className="mt-3 max-w-[560px] text-[13px] leading-relaxed text-muted">
          Saved on this device only. Each look keeps the brief, the pieces and the try-on frames so you
          can reopen it, compare it with a new one, or download the photo again.
        </p>
      </div>

      {looks.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface/50 p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-muted">
            <Icon name="hanger" size={18} />
          </div>
          <h2 className="text-[14px] font-medium">No looks yet</h2>
          <p className="mx-auto mt-1.5 max-w-[360px] text-[12px] leading-relaxed text-muted">
            Weave one in the studio, then press Save. It will be waiting here with its size advice intact.
          </p>
          <Link href="/" className="btn-primary mt-4">
            Open the studio <Icon name="arrow" size={13} />
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
          {looks.map((look) => {
            const final = look.frames[look.frames.length - 1];
            return (
              <article key={look.id} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                <div className="relative aspect-[3/4] overflow-hidden bg-sand">
                  {final ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={final.imageUrl} alt={look.name} className="h-full w-full object-cover" />
                  ) : null}
                  {look.simulated ? (
                    <span className="absolute left-3 top-3 rounded-full bg-paper/90 px-2 py-0.5 text-[9.5px] uppercase tracking-[0.12em] text-accent">
                      demo render
                    </span>
                  ) : null}
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-ink/70 to-transparent p-3 pt-10 text-paper">
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-medium">{look.name}</div>
                      <div className="text-[10.5px] text-paper/70">
                        {new Date(look.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                        })}{" "}
                        · {look.brief.occasion} · {look.brief.temperature}°C
                      </div>
                    </div>
                    <span className="shrink-0 text-[11px] text-paper/80">
                      ${look.items.reduce((sum, item) => sum + item.price, 0)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3">
                  <button
                    type="button"
                    className="btn-ghost flex-1"
                    onClick={() => {
                      openLook(look);
                      router.push("/");
                    }}
                  >
                    Reopen
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${look.name}`}
                    onClick={() => deleteLook(look.id)}
                    className="rounded-full border border-line p-2 text-muted hover:text-ink"
                  >
                    <Icon name="trash" size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
