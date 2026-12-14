# FitWeave

**See the whole look. On you.**

FitWeave is an AI styling studio built on the [Clothsy AI try-on API](https://clothsyai.fabricvton.com/docs/api/).
One full-length photo, one brief (occasion, weather, style), and the studio composes a complete
outfit — then *weaves* it onto the shopper one garment at a time, in layer order, so the coat sits
over the knit instead of beside it.

Built for **HackTheFashion Global '26** — track: **Styling & Wardrobe** (with a strong Try-On
Commerce angle: fit and size guidance that cuts returns).

![The studio](docs/screenshots/01-studio-home.png)

**Demo video (1:03, live API):** [YouTube](https://youtu.be/3hibXwbyWqk) · [`docs/demo.mp4`](docs/demo.mp4) · **Devpost:** [FitWeave on HackTheFashion Global '26](https://devpost.com/software/fitweave) · **Submission copy:** [`docs/submission.md`](docs/submission.md)

---

## Why it is not a thin wrapper

A thin wrapper sends one photo and one garment to an endpoint and shows the PNG. FitWeave makes
decisions before and after each API call:

| Layer | What it does |
| --- | --- |
| **Style engine** (`lib/stylist.ts`) | Ranks every top × bottom × outer combination in the closet against warmth (from the temperature), formality (from the occasion), colour harmony (HSL distance and neutrals), pattern rules and a style preference. Returns the top three with human-readable reasons. Deterministic and unit-tested. |
| **Fit engine** (`lib/fit.ts`) | Compares each garment's flat measurements with the shopper's body and a per-cut ideal ease band, producing a recommended size, a confidence level, a return-risk score per piece and a look-level verdict. |
| **Chained try-on** (`components/StudioProvider.tsx`) | Step *n*'s `resultUrl` becomes step *n+1*'s `personImageUrl`. Top → bottom → outer layers are applied in order, so the whole outfit lands on one photo instead of three unrelated tiles. |
| **Cost and reliability** (`lib/clothsy.ts`, `app/api/tryon/route.ts`) | Content-hashed `Idempotency-Key` per (photo, garment, step), sync-then-poll, retry only on `429/500/502/503` with backoff and `Retry-After`, credit ledger, process-local result cache so a re-run never bills twice, 12-starts-per-minute rate guard. |
| **Consent and disclosure** | The photo is gated behind an adult + consent checkbox, the key never leaves the server, image ids and result URLs are treated as 24-hour values, and every result is labelled "AI-generated try-on" in the UI and in `alt` text (the API also embeds provenance metadata in the file). |

### The return-risk score explains itself

A score a shopper cannot inspect is a score they will not trust. Directly under the verdict sits a
collapsible panel (`lib/explain.ts`, `components/FitExplainPanel.tsx`) that prints the three inputs the
score was actually computed from, with the live numbers from the same functions that produced it:

1. **Measurements** — the recommended size's chest or waist against the shopper's own, per piece
   ("Top — Ivory Cable Knit M: chest 110 cm garment vs your 100 cm, +10 cm").
2. **Ease** — each piece's ease against the band its cut is drafted for, and which piece, if any, sits
   outside that band ("outer +18 cm in its 12–20 cm band").
3. **Layers** — the weave order, and whether the outer layer leaves room over the knit
   ("the coat leaves 8 cm of chest room over the knit, so the coat stacks instead of pulling").

The panel closes with the reason the score exists:

> Fit and size mismatch is the main reason online fashion orders come back. FitWeave pairs three-layer
> chaining with an explainable return-risk score to raise purchase confidence and cut the round trip of
> return logistics.

It is deliberately qualitative — low, medium or high, from measurements you can check against the size
chart. No projected return-rate reduction is claimed, and no percentage appears anywhere in the panel,
because we have not measured one.

![The score explained](docs/screenshots/11-explain-panel.png)

## The experience

1. **Your photo** — drag and drop one full-length shot. It is stored in IndexedDB in the browser and
   only leaves it as an upload when a try-on runs.
2. **Compose** — pick an occasion, set the temperature, pick a style. The stylist offers three ranked
   looks with reasons ("Warmth 3.6/5 — take a layer for 6°C", "Tonal neutrals with depth"). Adjust
   any slot by hand from the closet.
3. **Weave** — a step-by-step progress view: each garment's state, latency, credit and the running
   total, with cancel.
4. **The look** — full result, a layer strip to inspect each step, a compare slider against the
   original photo, the fit verdict with per-piece sizes, the score explained underneath it, the
   shopping list, save and download.

| Weaving | The look | Compare |
| --- | --- | --- |
| ![Weaving](docs/screenshots/03-weaving.png) | ![Result](docs/screenshots/04-result.png) | ![Compare](docs/screenshots/05-result-compare.png) |

| Closet | Fit profile | Saved looks |
| --- | --- | --- |
| ![Closet](docs/screenshots/06-closet.png) | ![Fit profile](docs/screenshots/07-fit-profile.png) | ![Looks](docs/screenshots/08-looks.png) |

<p align="center">
  <img src="docs/screenshots/09-mobile-home.png" width="300" alt="Mobile studio" />
  <img src="docs/screenshots/10-mobile-compose.png" width="300" alt="Mobile compose" />
</p>

## How the Clothsy API is used

```
POST /images              (server, free)      shopper photo + each garment shot → img_… ids (24 h)
POST /tryons/sync         (server, 1 credit)  person + garment + title + consent: true
   └ 200 success/failed                       finished image, or message + automatic refund
   └ 202 pending                              → GET /tryons/{id} every 2.5 s (max ~3 min)
POST /tryons/sync         (step 2)            person = previous resultUrl, next garment
POST /tryons/sync         (step 3)            person = previous resultUrl, outer layer
```

* The key lives only in `process.env.CLOTHSY_API_KEY`; the browser calls `/api/tryon` and `/api/images`.
* Image ids are cached per session and refreshed when older than 23 hours, because the API expires them
  at 24.
* `Idempotency-Key` is `sha256(photo, garment, step, selection)` truncated to the allowed alphabet, so a
  retry, a refresh, or a double click returns the earlier try-on instead of charging again.
* The UI never asks for more than one garment per call — that is what makes the layer chain honest.
* `GET /api/health` reports the mode, the credit ledger and the cache size.

## Run it

```bash
npm install
cp .env.example .env.local     # optional — without a key the app runs in demo mode
npm run dev                    # http://localhost:3000
```

```bash
npm run build                  # production build (Next.js 15, App Router)
npm start
npm test                       # 70 assertions: stylist, fit engine, the explained score,
                               # and the Clothsy client against a local fake of the API
                               # (retry, poll, consent, errors) — the tests never spend credits
npm run lint                   # tsc --noEmit
```

### Demo mode vs live mode

| | Demo mode (no key) | Live mode (`CLOTHSY_API_KEY` set) |
| --- | --- | --- |
| Try-on | returns a pre-rendered three-step chain (`public/mock/*`), labelled **demo render** | real Clothsy try-ons |
| Credits | 0 | 1 per finished step, shown in the UI |
| Everything else | identical | identical |

The demo frames were produced once, as a real chain (base photo → knit → trousers → coat), so the
demo shows the actual output of the pipeline rather than a grey box. The split is one `if` in
`app/api/tryon/route.ts` plus `hasApiKey()` in `lib/clothsy.ts`.

`public/mock/model-portrait.jpg` is the photo used in the live screenshots and the demo video (a
tight head-to-toe framing — see the note on `IMAGE_REJECTED` below). `public/mock/step*-*.jpg` are the
demo-mode frames; `model-base.jpg` is the original, looser-framed version of the same shot.

### Verified against the live API

Live mode was run end to end on the HackTheFashion Global '26 key on 2026-12-11 (KST):

| Call | Result |
| --- | --- |
| `GET /account` | 200 · `credits: 100` · `scope: "key"` |
| `POST /images` (photo) | 0.42 s → `img_…` id, valid 24 h |
| `POST /tryons/sync` · step 1 (ivory knit) | 200 `success` · **15.4 s** · 1 credit |
| `POST /tryons/sync` · step 2 (charcoal trouser, `personImageUrl` = step 1 `resultUrl`) | 200 `success` · **15.7 s** · 1 credit |
| Two-step weave through the UI | finished in **32.2 s**, header shows “Live API · 2 credits spent” |

Four credits were spent in total (two validation runs, two for the recorded demo); 96 of 100 are left.
A photo whose subject sits small in the frame is refused with `422 IMAGE_REJECTED` regardless of the
garment; the same person re-framed tight (1080×1425) is accepted. That is why the studio asks for a
full-length head-to-toe shot and why the live demo photo is `model-portrait.jpg`.

## Structure

```
app/
  page.tsx              studio (hero, photo + compose, weave, result)
  closet/page.tsx       capsule wardrobe + measurements
  looks/page.tsx        saved looks (localStorage)
  api/tryon/route.ts    the only chargeable endpoint: validation, consent, cache, ledger, rate guard
  api/images/route.ts   server-side upload proxy (4 MB, JPEG/PNG)
  api/health/route.ts   mode + credits + cache stats
components/             StudioProvider (pipeline), PhotoPanel, ComposePanel, RunView, ResultView, Nav, ui
lib/
  clothsy.ts            server-only API client: retries, sync-then-poll, typed errors
  stylist.ts            outfit ranking + colour harmony
  fit.ts                size advice + return risk
  explain.ts            the three inputs behind the return-risk score, in words
  garments.ts           8-piece capsule with attributes and size charts
  client.ts             browser side of the API + SHA-256 idempotency keys
  storage.ts            IndexedDB photo, localStorage looks and body profile
  mock.ts, serverState.ts
scripts/test-engines.ts
```

## Responsible use

* Only consenting adults: the studio blocks a run until the consent box is ticked, and the server
  refuses any try-on without `consent: true`.
* The shopper's photo is stored in their browser (IndexedDB), uploaded only when they run a try-on, and
  the uploaded id expires after 24 hours. Result URLs expire in 24 hours too — the UI says so.
* Every result is labelled as AI-generated in the UI and in the image's alt text; Clothsy also embeds
  IPTC/XMP provenance in the file, and the app never re-encodes result bytes.
* The measurement profile never leaves the browser — the try-on API never receives it.

## Known limits / next

* Process-local cache and ledger (single instance). Production would use Redis/Postgres.
* The 8-piece closet is a demo capsule; a real integration would ingest a brand's catalogue and size
  charts through the same `Garment` type.
* Chained layering inherits the previous frame's pose and lighting; a very different pose between the
  base photo and a garment can shift the subject. The compare slider makes that visible instead of
  hiding it.
* Checkout is out of scope for this prototype (the shopping list is copyable).

## Hackathon checklist (HackTheFashion Global '26)

- Track: Styling & Wardrobe (explains why in the submission description).
- Repository: public, MIT (`LICENSE`), setup in this README, no key committed.
- Demo video: `docs/demo.mp4` — 1:03 (the rules ask for a 1–3 minute public demo), live API, title
  card + real two-step run + an end card with
  the call chain and latencies. A 1280×720 upload thumbnail is in
  `docs/thumbnail-youtube-1280x720.png`.
- Testing access: deployed URL (or the build instructions above); demo mode lets a judge click through
  the full experience even without a key.
- Judges may score on description, screenshots and video alone — the screenshots above cover the flow.

## License

MIT. See `LICENSE`. The garment photographs and the demo model frames in `public/` were generated for
this project; the demo model is not a real person.
