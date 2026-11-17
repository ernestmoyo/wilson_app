# Change graph — Tatenda's snags, 17 Nov 2026

Source: WhatsApp from Tatenda (Assure Safety PM), 17 Nov 2026 09:48–10:01 NZ, five numbered snags plus three screenshots (History tab, check sheet PDF evidence column, non-compliance report open in a browser tab). Owner decision the same day: **one login for everyone (Bryan's) while in development.**

Not in scope here (separate change requests): pre-2006 stationary container check sheet + site plan (Tatenda's email, 5 Nov); by-client A–Z grouping (WhatsApp 29 Oct).

## 1. The asks

| # | Tatenda's words (short) |
|---|---|
| C1 | History summary should show Bryan Wilson's name only — he is the only allowed certifier. (Highlighted: "by person".) |
| C2 | The non-compliance report is refusing to download. No download option; we need backups and to send to WorkSafe on audit. |
| C3 | Only Bryan's compliancecertifier email should be able to send emails to the client from the portal. |
| C4 | PDF evidence still cannot upload. |
| C5 | Check sheet PDF needs a slot for proper naming of uploaded evidence; name/link not showing properly. Our pics need to be named — an option to name them. |

## 2. Today (code)

- **C1** History rows = `sync_event.user_id → app_user.full_name` (app.mjs:765-774; job_screen.dart:1713-1750). Everyone signs in as Bryan, so every row already says Bryan Wilson (her screenshot confirms). Subtitle text: "Every record on this job, by person." Only the wording is off.
- **C2** `GET /api/jobs/:id/non-compliance.html` (app.mjs:1431) returns inline HTML, no PDF, no Content-Disposition. The app opens it in a new browser tab with `?token=` (job_screen.dart:1033; api_client.dart:201). The ZIP carries it as `03 Non-compliance report.html` (bundle.mjs:21). Check sheet PDF (pdfkit, checksheet-pdf.mjs) is the only real PDF.
- **C3** `POST /api/jobs/:id/send` (app.mjs:1510) → `sendMail` (mail.mjs:12). From = `MAIL_FROM ?? compliancecertifier@assuresafety.co.nz` — already Bryan's address. **Live has no `SMTP_URL`** (checked `vercel env ls production`), so nothing has ever been sent: every send is recorded "prepared … (not sent)". The NCR is attached as HTML. Any recording role may send an NCR; a reviewer may not send a certificate.
- **C4** Server accepts `application/pdf` everywhere (app.mjs:170; tests evidence.test.mjs:71-247). But the two kinds take **different paths**: photos → `POST /api/evidence/upload` (server writes to Blob — works on live); PDFs → `uploadEvidenceFile` → `upload-url` → **browser PUT straight to a Vercel Blob presigned URL** with `x-vercel-blob-*` headers → `confirm` (api_client.dart:142-185; app.mjs:237-260). That direct path is covered only by a mocked SDK in tests and has never been proven against the real store from a browser. Most likely failure: the Blob presigned PUT from the browser (CORS preflight on the custom headers, or the presign/API-version contract). Not yet confirmed — needs the error text or one test upload on live.
- **C5** No user-entered name exists. Names are generated: `Item <s>.<i> - <n>.<ext>` (export/naming.mjs:39-105); `original_name` is set only for PDFs (evidence_capture.dart:246), photos get none (line 178). Check sheet PDF evidence column draws `fileName` + grey version line, plain text, no link (checksheet-pdf.mjs:199-212). ZIP uses the same names (app.mjs:1467-1470). App tile title = `originalName` or "Photograph" (models/evidence.dart:83-87).

## 3. Found, not asked

- **F1 (security, urgent).** Document links carry the 30-day **session** token as `?token=` (auth.mjs:116-121; api_client.dart:201). Tatenda's NCR screenshot shows the full URL with Bryan's token, now in WhatsApp. With one shared login, that token is as good as Bryan's passcode until it expires (30 days) or is revoked. Logout revokes only the token presented. There is no "sign out everywhere".
- **F2.** "Email to client" is shown even though mail is not configured; the user learns only from the "(not sent)" line. `/api/dashboard` already returns `mailConfigured`.
- **F3.** Photos with a `.webp` name map to `image/webp`, which the server refuses with 415 (evidence_capture.dart:210-215). Minor.

## 4. Graph

```mermaid
graph LR
  subgraph Phase A — build now
  C1[History subtitle wording] --> JS[job_screen.dart]
  F1[Short-lived document link] --> AUTH[auth.mjs: doc token, path-scoped, 10 min]
  AUTH --> R1[/non-compliance.html/.pdf/]
  AUTH --> R2[/checksheet.pdf/]
  AUTH --> R3[/bundle.zip/]
  AUTH --> R4[/evidence/:key, certificate.html/]
  APP[api_client.authedUri → POST /api/docs/link] --> AUTH
  C2[NCR as PDF] --> NCRPDF[ncr-pdf.mjs pdfkit, reuse checksheet-pdf drawing]
  NCRPDF --> BTN[NCR: Open + Download PDF buttons]
  NCRPDF --> ZIP[bundle.zip: 03 Non-compliance report.pdf]
  NCRPDF --> MAIL[send: attach PDF not HTML]
  C5[Evidence label] --> MIG[migration: evidence.label text NULL]
  MIG --> CAP[capture screen: Name field, photo + PDF]
  MIG --> NAMING[naming.mjs: Item 4.3 - label.ext]
  NAMING --> PDFCOL[check sheet PDF evidence column]
  NAMING --> ZIP
  MIG --> TILE[app evidence tile title]
  C4[PDF upload] --> SRV[PDF ≤4 MB → server upload path, same as photos]
  F2[Email button state] --> JS
  end
  C4 -.-> DIRECT[direct Blob PUT for >4 MB — diagnose on live first]
  C3 -.-> SMTP[SMTP_URL for compliancecertifier@ — needs Bryan's mail provider]
```

## 5. Decisions

- **B1** One login for everyone (owner, 17 Nov). History stays as recorded; only the subtitle changes to "Every record on this job." · Why: owner decision; rows already read Bryan Wilson. · Reverse: text only.
- **B2** Document links stop carrying the session token. The app asks `POST /api/docs/link {path}` and gets a token valid **10 minutes, for that one path, GET only**; the server accepts it only on the document routes. Bearer header unchanged for the API. · Why: a screenshot or a forwarded link must not hand over the account. · Reverse: keep accepting the old `?token=` (feature flag) for one release.
- **B3** A certifier-only "sign out all devices" (revoke every token of the user). Running it on live after deploy is **its own yes** — with one shared login it signs everyone out once. · Reverse: people sign in again; no data touched.
- **B4** NCR gets a real PDF (`/api/jobs/:id/non-compliance.pdf`, pdfkit, `Content-Disposition: attachment; filename="NCR - <client> - <location> - job <id>.pdf"`). The app shows **Download PDF** beside the existing open-in-browser. ZIP and email carry the PDF instead of the HTML. · Why: WorkSafe/backup need a file, not a page. · Reverse: route is additive; HTML route stays.
- **B5** Evidence gets an optional `label` (additive nullable column). Capture screen asks "Name (optional)" for photos and PDFs; also editable later on the tile (sync event `evidence.label`, certifier/reviewer). File names become `Item 4.3 - <label>.<ext>` (sanitised, de-duplicated with " (2)"); without a label, today's names. A PDF's label defaults to its original file name. · Why: names in the check sheet PDF must match the files in the ZIP sent to WorkSafe. · Reverse: column ignored, names fall back.
- **B6** PDFs up to 4 MB go through the server upload route photos already use (proven on live). Over 4 MB keep the direct path, which is fixed only after one diagnostic upload on live (B7). · Why: unblocks the common case today without guessing. · Reverse: one branch in `uploadEvidenceFile`.
- **B7** Diagnostic: one test PDF upload on live from Bryan's signed-in browser session, to read the real Blob error. Writes one small object to the live Blob store (no DB row unless confirmed). **Needs its own yes.**
- **B8** "Email to client" shows "Email isn't set up yet — download the PDF and send it yourself" when `mailConfigured` is false (F2).

## 6. Questions (for owner / Bryan)

1. **C3 email:** to really send from compliancecertifier@assuresafety.co.nz the portal needs that mailbox's SMTP access. Who hosts it (Microsoft 365, Google Workspace, the web host)? Today nothing is sent; every send is "prepared (not sent)".
2. **B7:** may I do one test PDF upload on live (small dummy file, in Bryan's session) to see why the direct upload fails? Alternatively Tatenda sends a screenshot of the red error text under the upload.
3. **B3:** after deploy, sign every device out once to kill the token in the WhatsApp screenshot? Everyone signs in again with Bryan's passcode.

## 7. Phases

- **A (build now, no answers needed):** C1 wording, F1/B2 short-lived links, B3 endpoint (not run), C2/B4 NCR PDF, C5/B5 label, C4/B6 server path ≤4 MB, F2/B8, F3.
- **B (waits):** SMTP (Q1), direct Blob >4 MB (Q2), running sign-out-all (Q3).

## Adviser (round 1 — Opus; Fable was rate-limited until 19 Nov)

| # | Finding | Verified | Done |
|---|---|---|---|
| A1 | B2 alone doesn't kill the leaked token: `?token=` works on every route incl. POST /api/sync (auth.mjs:116, app.mjs:371); a "keep old ?token=" flag keeps the leak open. A passcode reset already revokes every token of the user (app.mjs:1297), so B3 is redundant. | yes | **B3 dropped.** New first step: Bryan sets a new passcode (People → reset) — own yes. No compatibility flag. |
| A2 | Awaiting a token fetch before `launchUrl` can be blocked as a popup on iPad Safari. | plausible | **B2 revised:** no token in the URL at all. Login (and `/api/auth/me`) sets an HttpOnly, Secure, SameSite=Strict cookie; the server accepts it **only for GET on document routes** (NCR html/pdf, check sheet PDF, ZIP, certificate, evidence files). `?token=` is no longer read. Buttons open plain same-origin URLs, no await. |
| A3 | B7 (live test upload) isn't needed to diagnose C4; get the error text first. Server photo path is genuinely proven on live; 4 MiB < Vercel 4.5 MB is right; B6 must call `uploadEvidence` directly (upload-url always answers direct/exists on Blob). PNG photos skip `imageQuality` and can exceed 4 MB. | yes | **B7 dropped**; Q2 becomes "send the error text". B6 calls `uploadEvidence` for PDFs ≤ 4 MiB; PNGs re-encoded to JPEG when over the limit. |
| A4 | Label naming renumbers neighbours and renames existing PDFs; versions must inherit the label; pdfText strips non-WinAnsi so PDF and ZIP names diverge; issuance check reads `fileName` (app.mjs:947). | yes | **B5 revised:** `Item 4.3 - 1 - <label>.png` (index kept), no default from original_name, label inherited by a replacing version (like appendixCategory, apply.mjs:212), label folded to ASCII (NFD, strip marks) once for all readers. |
| A5 | Editing a label after issue breaks name matching with what was sent. | yes | Label at capture; editable only before the certificate issues; old → new recorded in the event. |
| A6 | C1 "all info should say Bryan" covers more than History (captured_by_name free text, other app_user rows). | yes | Q4 added: deactivate the other accounts (Tendai, Josh, viewer, reviewer). Capture screen's "photographer" already defaults to the signed-in user (Bryan). |
| A7 | `/send` lets a reviewer send an NCR (app.mjs:1513); M365 often blocks SMTP AUTH; interim mailto. | yes | `/send` requires certifier for both documents. Until SMTP: "Email to client" becomes Download PDF + open Bryan's own mail app (mailto). |
| A8 | Keep the NCR HTML in the ZIP beside the PDF; C5 "or link" may mean a clickable link. | yes | ZIP carries both. Link: Q5. |

## Questions (revised)

1. Who hosts compliancecertifier@assuresafety.co.nz (Microsoft 365 / Google / web host)? Needed for real sending.
2. Tatenda: the red error text shown when a PDF fails to upload (screenshot).
3. May Bryan set a new passcode now? That signs every device out and kills the token in the WhatsApp screenshot; everyone signs in with the new one.
4. Deactivate the other test accounts (Tendai, Josh, Office viewer, Document reviewer) so only Bryan exists?
5. "Name or link" — should each evidence name in the check sheet PDF be clickable, opening the file from the extracted ZIP?

## Built (17 Nov 2026, branch feat/tatenda-snags-1117)

| Ask | What changed |
|---|---|
| C1 | History subtitle: "Every record on this job." (single login, B1). |
| C2 | `GET /api/jobs/:id/non-compliance.pdf` (export/ncr-pdf.mjs, pdfkit, letterhead, rows split across pages); **Download PDF** button; ZIP carries `03 Non-compliance report.pdf` beside the HTML. |
| C3 | `/send` needs the certifier for every document; NCR attached as PDF. Without SMTP: a dialog with **Download PDF** and **Open email** (mailto to the client), each its own tap; the log says "not sent by the portal … to go from the certifier's own email". |
| C4 | PDFs ≤ 4 MiB go through `POST /api/evidence/upload` (the photo route proven on live); larger PDFs keep the direct Blob path (undiagnosed — needs Tatenda's error text). |
| C5 | `evidence.label` (migration 017): Name field at capture, Name/Rename on a file until the certificate issues (`evidence.label` event, old→new in the sync result); names `Item 7.1 - 1 - <label>.ext`, ASCII-folded, kept by a new version; the app shows the PDF/ZIP name. |
| F1 | `?token=` no longer read anywhere. Documents open by an HttpOnly SameSite=Strict cookie (GET, document routes only) or, where the cookie cannot reach (iPad home-screen app), a job ticket `?t=` (migration 018: random, hashed, one job, GET, 2 h, dies with its session). CORS credentials only for a named origin. |

## Adviser (round 2 — Opus, on the diff)

| # | Finding | Done |
|---|---|---|
| H1 | iPad home-screen app keeps cookies apart from Safari: documents would 401 there. | Job ticket `?t=` (above), delivered with the job so buttons open without an await. |
| H2 | Opening PDF then mailto after awaits: second window popup-blocked. | Dialog with two buttons, one tap each. |
| M1 | NCR row taller than a page was cut. | Rows split across pages, header repeated; test with a 900-word reason. |
| M2 | PNG over 4 MiB still 413 on live (A3 not built). | **Deferred**: camera/gallery picks are capped at 2048 px; recorded here. |
| M3 | CORS reflected any origin with credentials. | `credentials` only when ALLOWED_ORIGIN is set (it is not on live). |
| L1 | Emoji-only name cleared the label while History said "named". | Refused with a reason. |
| L2 | Rename shown after issue. | Hidden once the job has a certificate. |
| L3 | "not sent" wording when Bryan then sends it himself. | Reworded. |
| L4 | NCR data read twice for the ZIP. | Left (cheap). |

## Results

- Server: 19 suites green (`npm test -w apps/server`), incl. `snags-1117.test.mjs` 20/20. Three old tests changed on purpose: `?token=` → cookie (auth, export), reviewer no longer sends the NCR (loops); ZIP lists the NCR PDF (export).
- App: `flutter analyze` (1 pre-existing info in sync_service.dart), `flutter test` 197 passed.
- Browser walk on a local PGlite server (AUTH_REQUIRED=1): documents 200 by cookie with no token in the address; `/api/jobs/1` and `POST /api/sync` 401 by cookie; cookie invisible to script; History wording; Findings shows Download PDF; issuance check and History show "Bund wall north".
- Not verified: the iPad home-screen app (the ticket path is tested server- and widget-side only); live Blob direct upload > 4 MB; the name field driven by hand in the browser.
- Tests for the round-2 fixes were written alongside the fix, not before it.

## Deploy notes

Migrations 017 and 018 are additive (nullable column; new table). After deploy everyone signs in once more only if a document will not open (the cookie is set on the next API call anyway).

## Live test (18 Nov 2026, deploy dpl_BNYnar4DmkjmcwJNRLJXMn29wZZj, Bryan's signed-in session)

Read-only on the real jobs 1, 20, 21, 22, 25: check sheet PDF, NCR PDF, NCR HTML all 200 by cookie and by job ticket, no token in the address; ZIP redirects to the stored copy. Job detail returns `file_name` and `doc_ticket` (migrations 017/018 applied on boot).

Writes on a throwaway client "ZZ Test - delete me (17 Nov)" (client 26, job 31), then removed with client.archive + client.purge (1 job, 2 evidence rows, 2 Blob objects deleted, 0 kept; preview and job 404 after):
- photo (PNG) and a 200 KB PDF through `POST /api/evidence/upload`: 201, attached with names — **C4 fixed on live for PDFs up to 4 MiB**.
- names in the job, the issuance check and the live check sheet PDF's Evidence Portfolio: "Item 7.1 - 1 - Bund wall, north side.png", "Item 7.1 - 2 - Site plan.pdf"; rename applied; emoji-only name refused.
- Email to client → two-button dialog; Download PDF downloaded "Non-compliance report - ZZ Test … - job 31.pdf"; communication recorded with the new wording. Open email not clicked (would launch the mail app).
- Blob deletion verified against the real store for the first time.

Found:
- **F4 (C4 > 4 MiB, root cause):** the presigned PUT goes to `https://vercel.com/api/blob/` and the browser's request fails before reaching it ("Failed to fetch", every time) — a cross-origin block. Fix: Vercel Blob's own client-upload flow (`@vercel/blob/client` upload with a server-issued client token). Not built.
- **F5 (pre-existing):** the NCR's "Sheet / item" shows the item number without its section ("item 1" for check sheet item 7.1). Same in the HTML report. Not changed; ask before changing.
