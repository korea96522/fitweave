# Evidence — live Clothsy API run (2026-12-11, KST)

Recorded while verifying the integration with the real key issued for HackTheFashion Global '26.
No key appears in any file here: the server reads `CLOTHSY_API_KEY` from `.env.local` and never
returns, logs or renders it.

| File | What it is |
| --- | --- |
| `live-tryon-responses-2026-12-11.json` | Verbatim `/api/tryon` responses for the two-step demo run (`status`, `resultUrl`, `credits`, `latencyMs`, `simulated: false`) |
| `live-result-step1-knit.jpg` | Result of step 1 (person + Ivory Cable Knit), downloaded from the `resultUrl` |
| `live-result-step2-trouser-chain.jpg` | Result of step 2 — the trouser placed on step 1's result (`personImageUrl` = step 1 `resultUrl`) |
| `rejected-photo-guidance.png` | The studio's error path for `422 IMAGE_REJECTED` (looser photo), with the framing guidance the UI now shows |

Facts from the run:

- `GET /api/v1/account` → `{"credits":100,"scope":"key"}` before the runs, `96` after.
- `POST /api/v1/images` → photo 0.42 s, garment 0.17 s (uploads are free; ids valid 24 h).
- `POST /api/v1/tryons/sync` → step 1 `200 success` 15.4 s (1 credit), step 2 `200 success` 15.7 s (1 credit).
- Whole two-step weave through the studio UI: 32.2 s, header shows “Live API · 2 credits spent”.
- Four credits were spent in total across validation and the recorded demo; failed calls
  (`422 IMAGE_REJECTED`, and the earlier probe attempts) were refunded by the API.

Images and result URLs expire 24 hours after the run; these copies are kept for the submission record.
