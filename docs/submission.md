# FitWeave — submission copy (HackTheFashion Global '26)

**Project name:** FitWeave
**Tagline:** See the whole look. On you.
**Track:** Styling & Wardrobe (Clothsy API access form: Virtual Try-On Innovation — the closest of the four tracks that form offered)
**Entrant:** @korea96522 (solo)
**Repo:** https://github.com/korea96522/fitweave
**Demo video:** https://youtu.be/3hibXwbyWqk — 1:03, end to end on the live API (`docs/demo.mp4`)
**Devpost:** https://devpost.com/software/fitweave
**License:** MIT

---

## Inspiration

Shopping for clothes online means looking at a garment on a stranger. Fit tools answer "which size" and try-on tools answer "what does this one piece look like", but nobody answers the question people actually ask in front of a mirror: *what does the whole outfit look like on me, in this order — knit, trousers, coat?* And nobody tells you, at the moment you are deciding, that the size you are about to buy has a 40% chance of going back.

FitWeave is a styling studio rather than a try-on button: it composes a complete outfit for a brief, weaves it onto one photo **one garment at a time, in layer order**, and puts the fit verdict next to the picture.

## What it does

1. **One photo.** The shopper adds a single full-length photo. It stays in the browser (IndexedDB) and only leaves it as a Clothsy image id when a try-on runs. An adult + consent checkbox gates every run, in the UI and again on the server.
2. **A stylist, not a slot machine.** A brief (occasion, outside temperature, style) is scored against eight capsule pieces by warmth, formality, colour harmony, pattern rules and cut. Three ranked looks come back with reasons — "Warmth 4.3/5 — right for 6 °C", "Tonal neutrals with depth: Ivory + Charcoal". Deterministic and unit-tested, so the same brief always ranks the same way.
3. **Weave.** Each garment is placed on the *result of the previous step*: the knit goes on the base photo, then the trousers go on the person now wearing the knit. One chain, one photo — not three unrelated tiles. The progress view shows each step's latency and the credit it spent, with cancel.
4. **The look.** Full result, a strip to inspect each layer, a compare slider against the original photo, the fit verdict (recommended size, confidence, return-risk per piece), the score explained underneath it, the shopping list, save and download.

## Impact

Fit and size mismatch is the main reason online fashion orders come back, and the round trip of a return is a cost the shopper and the shop both pay. FitWeave pairs three-layer chaining with an explainable return-risk score to raise purchase confidence and cut the round trip of return logistics.

The "explainable" part is not a caption: under the verdict, a collapsible panel prints the three inputs the score was computed from, with the shopper's own numbers — the recommended size's chest or waist against their body, each piece's ease against the band its cut is drafted for, and whether the outer layer leaves room over the knit. A shopper who can see why a score is "medium" knows which size to change; the panel is also the part a merchant could surface as a returns signal.

The claim stays qualitative on purpose. The score is low / medium / high from measurements that can be checked against the size chart, and no return-rate reduction is quoted, because we have not measured one.

![The score explained](screenshots/11-explain-panel.png)

## How it is built

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind. No database: the photo lives in IndexedDB, saved looks and the body profile in localStorage, and the server keeps a process-local result cache and credit ledger.

```
POST /images        (server, free)      shopper photo + garment shots → img_… ids, 24 h
POST /tryons/sync   (server, 1 credit)  personImageId + garmentImageId + title + consent: true
   └ 200 success / failed                finished image, or a message with the credit returned
   └ 202 pending                          → GET /tryons/{id} every 2.5 s, up to 3 minutes
POST /tryons/sync   (step 2)            personImageUrl = step 1's resultUrl
POST /tryons/sync   (step 3)            personImageUrl = step 2's resultUrl (outer layer last)
```

The parts that make it a product rather than a wrapper:

- **Idempotency.** Every step sends `Idempotency-Key = sha256(photo, garment, step, selection)`. A retry, a page refresh or a double click returns the earlier try-on instead of charging a second credit.
- **Retries that are safe.** Only `429 / 500 / 502 / 503` and network timeouts are retried (1 s, 2 s, 4 s, honouring `Retry-After`); `400 / 401 / 402 / 403 / 413 / 422` are never retried unchanged — a rejected photo is surfaced to the shopper with what to do about it.
- **Sync then poll.** `/tryons/sync` with a 75 s client timeout, falling back to 2.5 s polling on a 202, so a slow generation cannot hang the studio.
- **Rate guard.** 12 starts a minute per account, matching the API's documented limit, queued server-side.
- **The key never leaves the server.** The browser only talks to `/api/tryon` and `/api/images`; `CLOTHSY_API_KEY` lives in `.env.local` (git-ignored) and is never logged, rendered or returned.

## Live verification (real API, not a mock)

The build ships two modes: demo mode (no key — pre-rendered chain frames, labelled "demo render") and live mode. Everything below is live mode, on the 100-credit key issued for HackTheFashion Global '26.

| What | Result |
| --- | --- |
| `GET /account` | 200, `credits: 100`, `scope: "key"` |
| `POST /images` (photo, 1080×1425 JPEG) | 200 in 0.42 s → `img_…` id, `expiresAt` +24 h |
| `POST /images` (garment, 760×760 JPEG) | 200 in 0.17 s |
| `POST /tryons/sync` — step 1, ivory cable knit | 200 `status: "success"` in **15.4 s**, 1 credit |
| `POST /tryons/sync` — step 2, charcoal trouser, `personImageUrl` = step 1 `resultUrl` | 200 `status: "success"` in **15.7 s**, 1 credit |
| Whole two-step weave through the UI | **32.2 s**, "Live API · 2 credits spent" in the header |
| Credits after all validation and demo runs | **96 / 100** (4 spent: 2 validation + 2 demo; every failed call was refunded) |

`tsc --noEmit` clean, `next build` clean, and `npm test` runs 70 assertions (stylist, colour harmony, fit engine, the explained return-risk score, and the Clothsy client's retry / poll / consent / error mapping against a local fake of the API, so tests cost no credits).

One finding worth recording: a photo where the subject occupies a small part of the frame was rejected with `422 IMAGE_REJECTED` for every garment, while the same person re-framed (tight head-to-toe crop, 1080×1425) went through first time. The studio already asks for "full length, head to toe in frame" and maps that code to a plain message; after this experiment the failure panel also explains the framing (one adult, standing, filling the frame) instead of only saying the photo cannot be used. It is also why the demo photo is `public/mock/model-portrait.jpg` rather than the looser original.

## Challenges

- **Layering honestly.** Chaining is easy to fake by compositing tiles; doing it for real means each step's person image is the previous step's output. Getting that right meant keeping the chain server-side (so the key and the idempotency keys stay on one side of the wire) and letting the browser treat each frame as data, not as state it can invent.
- **Cost discipline.** Credits are a real budget. Content-hashed idempotency keys plus a result cache mean re-running a look, refreshing, or clicking twice never bills twice — 2 of 4 spent credits were spent on purpose, on the recorded demo.
- **Photo quality as an API boundary.** Rejections are a product surface, not an edge case: the studio explains them in the shopper's language and never silently retries a 422.- **Provenance.** Result bytes are never re-encoded (the image optimiser is off), so Clothsy's embedded AI provenance survives; every result is labelled "AI-generated try-on" in the UI and in the `alt` text.

## Accomplishments

- A real two-step chain on a real key, in 32 seconds, on one photo — with the credit count visible while it happens.
- A styling engine you can audit: no model in the ranking loop, every suggestion carries its reasons, and the tests pin the ordering.
- A fit verdict before the parcel: sizes and return-risk from flat measurements versus the shopper's body, entirely in the browser.
- Two modes from one codebase, so a judge can click through the whole experience without a key.

## What is next

- _Done on 2026-12-11: the repo and the demo video are public and the project is submitted to HackTheFashion Global '26._
- Swap the 8-piece capsule for a real catalogue (same `Garment` type, size charts included) and move the cache/ledger to Redis or Postgres for multi-instance deploys.
- Ask the API for the outer layer first when the chain needs it (coat over knit), instead of assuming top → bottom → outer.
- Sell the fit verdict to the shop as a returns signal: the return-risk score is the part a merchant would pay for.

## Built with

`next.js` · `react` · `typescript` · `tailwindcss` · `clothsy-ai` try-on API · `indexeddb` · `playwright` (demo capture) · `ffmpeg` (demo video)

## AI usage

The code, docs, demo video and screenshots were produced with an AI assistant working under the author's direction. The demo model and the garment photographs are AI-generated images made for this project; the demo model is not a real person. Try-on results are AI-generated and labelled as such.

## Running it

```bash
npm install
cp .env.example .env.local     # add CLOTHSY_API_KEY, or leave empty for demo mode
npm run dev                    # http://localhost:3000
npm run build && npm start     # production
npm test                       # 70 assertions, no credits spent
```

`GET /api/health` reports the mode, the credit ledger and the cache size — the fastest way to see whether a key is wired up.

## Responsible use

- Only consenting adults: the UI blocks the run and the server rejects any request without `consent: true`.
- The photo stays on the device until a try-on runs, and the uploaded id and the result URL both expire in 24 hours (the UI says so).
- The measurement profile never leaves the browser; the try-on API never receives it.
- The API key is server-only, git-ignored, and never printed in logs, screenshots or the demo video.
