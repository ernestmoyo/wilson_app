# Change graph — Tatenda's check sheets of 5 Nov 2026 (reconciled)

Reconciler, 17 Nov 2026. Inputs: `blind-A.md`, `blind-B.md`, the three attachments in this folder, the repo, and the sibling `wilson_process_containers`. I re-checked every claim below against the workbooks (cell dump with `exceljs`, plus the raw xlsx parts) or the code. Where A or B is not repeated here, the claim was either unverified or did not matter. I built nothing, deployed nothing, made no git writes, and did not touch live data or `.env.local`.

**Client-data note.** The three `.xlsx` files are git-ignored (`.gitignore:21 *.xlsx`). `blind-A.md` and `blind-B.md` are not ignored, and they name clients and one site address. Check them before any commit. This file names clients only.

---

## 1. The asks

| # | Ask (client's words) | Status |
|---|---|---|
| **C1** | "I have attached a checksheet for pre-2006 stationary container systems. Could you please make provision for this within the relevant section of our portal?" | Open |
| **C2** | "I have also attached … Site Plan checksheets for use across all locations … I recommend updating the existing checklists with these more comprehensive versions." | Open |
| **C3** | "These could either be added as separate ERP and Site Plan tabs for each location or incorporated into the existing checksheets, depending on what works best within the portal." | Open. She left the choice to us; it now covers the Site Plan only |
| **C4** | The same request for **ERP** ("ERP … checksheets for use across all locations … more comprehensive versions") | **Withdrawn.** WhatsApp, 5 Nov evening: *"Sorry, ERP does not need to be adjusted. Just the site plan only."* |

---

## 2. Today, per ask (verified, file:line)

### C1 — pre-2006 stationary container systems

- **No SCS sheet set exists.** The sets are `class_6_8`, `class_2_3`, `class_5_1`, `class_3_2_4`, `handler_6`, `cylinder_fern` and `cylinder_un` (`packages/checksheets/data/sheet-sets.json:5-84`). SCS appears only under `planned` (`:92`), and that entry points at `scs-existing-tanks`, not at process containers.
- **Bryan is authorised** under `scs-existing-tanks`, `scs-dispensers` and `scs-process-containers` (`authorisation.json:127, 148, 169`). A set opens jobs only when its authorisation resolves (`apps/server/src/scope.mjs:26-30`; job creation refuses with clause IPS 8 at `app.mjs:631-633`).
- **What exists for SCS work today:** a peer-review flag set when the job is created (`app.mjs:605-608`, labelled in the app at `screens/jobs_board.dart:201-203`).
- **Job kinds:** `location`, `handler` and `cylinder` only. Non-location kinds use the form certificate.
- **The template schema** has no field for the "SWI Requirements" column or the HSL/SCC scope column (`packages/checksheets/schema/checksheet.schema.json:85-105`). It also lacks `regulationRefsByClass`, which the data already uses. No tool in the repo validates against the schema.
- **Prior work:** the sibling `wilson_process_containers` (commit 295711e) holds `scs-process-containers.source.json`, a **draft** with 4 sections and **56 items**. Bryan has not reviewed it.
- **A stale reference** says SCS is "NOT authorised" (`reference/worksafe-guides/Compliance-Certifier-Authorisation-Guide.md:37`). This contradicts `authorisation.json`.

### C2/C3 — Site Plan

- The Site Plan is **section 8 of `wks17-general`** (rev 4, `wks17-general.template.json:6, 1167-1222`). All four location sets share it. It has **2 composite items**:
  - **8.1** checks that the plan is specific to the place and accurate. Its records list boundary dimensions, north point, HS locations, hazardous areas, separation distances and controlled zones.
  - **8.2** checks that the plan has enough detail. Its records list scale, elevation drawings, legend and separate drawings.
- The regulation cited per class comes from `regulationRefsByClass`: class_6_8 → 13.34(5)(b); class_2_3 → 10.26(4)(b); **class_5_1 → 13.34(5)(b)**, which is wrong (it should be 12.8(5)(b)); class_3_2_4 → 10.26(4)(b) (`:1187-1200, 1211-1222`).
- There is no per-item, per-class applicability. Scope choices only exclude whole sections (`scope.mjs:56-77`). The only exclusion reasons are `not_chosen` and `not_in_scope` (`packages/db/migrations/013_scope_of_work_1019.sql:26-31`). A set cannot say "always omit section X" without a choice: no such field exists.

### C4 — ERP (withdrawn)

- General §6 has 12 items (5.6(1)–5.12). Column B of Tatenda's ERP sheet is the portal's own items 2–10, numbered as in the portal. It also has an unnumbered 5.11 row, and 5.7(4)(b) is split unnumbered (ERP B7–B17). It has no item 1 (5.6(1)) and no 5.12. **Nothing in it is missing from the portal.**

### How a template change reaches a live job (shared by C1 and C2)

| Step | Verified behaviour | Evidence |
|---|---|---|
| Seed | Each `data/*.template.json` is inserted by content hash with status hard-coded `'current'`. A changed template becomes rev n+1; the old one is marked `superseded` and kept. | `packages/checksheets/tools/generate.mjs:30-35, 650-680` |
| Pin | `inspection.open` pins the **codes the app sends** to their current rows | `apps/server/src/sync/apply.mjs:73-96` |
| Exclusions | Resolved once, at open, against the pinned sections | `apply.mjs:98-115` |
| **Fallback** | `resolveItemId` prefers the pinned row. If the pinned revision lacks the (section, item) ordinal, **or the code is not pinned at all**, it falls back to the **current** row. | `apply.mjs:37-50` (`p.inspection_id IS NOT NULL OR t.status IN ('current','draft')`) |
| Readers that respect the pin | Check sheet PDF; `inspection_item_in_scope` (unanswered count); `itemsInScope` in the payload | `export/checksheet-pdf.mjs:126-135`; `013:35-46`; `app.mjs:831` |
| Readers that do **not** | `finding_in_scope` (open NCs, pending count) and `openRequirements` ("requirements not met", NCR) | `013:51-58, 96-129`; `app.mjs:848-863` |
| App | Renders the **compiled** set for every job: `templatesFor(classKey)` → `kTemplatesByCode` (one revision per code, e.g. general rev 4 at `checksheets.g.dart:2354`). Sends those codes at open. Never reads `template_codes`. | `apps/mobile/lib/bootstrap.dart:200-209`; `sync/sync_service.dart:121`; `models/inspection.dart:270` |
| Payload | `template_codes` is **codes only, no revision** | `app.mjs:717` |
| `/api/templates/:code` | Current revision only; no `?revision=` | `app.mjs:495-500` |
| Labels | Any non-general code prints as "Class sheet s.i" in requirements-not-met | `app.mjs:859` |
| Existing test | `revision-pin.test.mjs` covers a **reworded item at the same ordinal**. It does not cover an added ordinal or an added code. | `apps/server/test/revision-pin.test.mjs:1-10` |

---

## 3. Findings (verified)

| # | Finding | Evidence | Found by |
|---|---|---|---|
| **F1** | **The pin leaks.** A finding on an ordinal the pinned revision lacks, or on a code the inspection never pinned, is **accepted** and stored on the current revision's row. The result: it is not printed on the check sheet PDF and not counted as answered, but it **is** counted as an open non-compliance and listed in "requirements not met". One inspection ends up split across two revisions. This is latent today because no template used by a live job has ever gained items or codes (general revs 2→4 changed text only). | `apply.mjs:37-50`; `checksheet-pdf.mjs:126-135`; `013:51-58`; `app.mjs:848-863` | both |
| **F2** | **The app ignores the pin.** It shows the compiled, latest sheets on every job. So any added item, added code (a "tab") or reworded text reaches in-progress live jobs on screen and feeds F1. | `bootstrap.dart:200-209`; no `template_codes` read in `apps/mobile/lib` | both |
| **F3** | Reusing an ordinal for different wording would re-label existing answers. Ordinals must stay stable. | `packages/db/migrations/006_repin_stray_findings.sql:9-10` | A |
| **F4** | **SAT 201 T025 is a mock, not a record.** H45: *"this mock assessment was completed as part of my engineering duties at this plant … the independent engineer referred to in the report is myself."* The Decision row (A53) refers to the **50 % Sodium Hydroxide** report; it was carried over unchanged from the 19 Oct tank sheet (19 Oct A55). Use it as a template source only, never as an Argenta record. | T025 H45, A53; 19 Oct file A55 | both (lineage: B) |
| **F5** | **The "pre-2006" sheet has no pre-2006 content.** It has only a TNK field ("Pre 2006 Tank no TNK number", C22). It has nothing on Schedule 1 cl 41–50 (compliance plan, the SWI pathway, the cl 45 certificate gate). The "Reference SWI" cell (F24) names the 2018 *Validity Periods* SWI, but no item uses it. The sibling draft's Part B (15 items) covers this gap. | T025 C22, F24; sibling source.json | both |
| **F6** | **T025 is the 19 Oct *tank* sheet converted to a process container.** It drops 17.91(2)(b)(i)–(iii) and (vi)–(xi) and the SWI references, and adds 17.44, 17.45, 17.46 and r 2.4 (rows 38–41). Items 8–9 still cite 17.91(2)(b)(iv),(v), item 17 cites 17.78(2)(b) and item 18 cites 17.75. **All four are stationary-tank provisions.** | T025 A29–A48 vs 19 Oct A29–A50 | B (A noted items 8–9) |
| **F7** | **Wrong sub-paragraph in the example.** F29 certifies under 17.90(2)(b)(ii), which is a process container holding a **gas** over 250 L. A 10,000 L liquid falls under 17.90(2)(b)(iii) (over 1,000 L). | regs text, sibling `reference/extracts/hsw-hs-regs-2017.txt:27729-27770` | B |
| **F8** | **The `#VALUE!` cells are not errors.** G30, G32, G34, G36, G40 and G48 are in-cell pictures (rich values, `vm="1..6"`). There are **4 threaded comments** showing the example is unfinished: F30 "Need more information…" plus a reply about heating above 40 °C, F32, F35 "TBC", and F48 "Need images…". The sheet has 70 merges. | `xl/worksheets/sheet1.xml`, `xl/richData/*`, `xl/threadedComments/threadedComment1.xml` | B (A misread them as defects) |
| **F9** | **Typos in the template text** are fixed at extraction and logged in `source.corrections`: "7.99 (4)" → 17.99(4); "17.91c" → 17.91(2)(c); "17.4 (b)"; "17.72c/d"; "Commments" in the header F27. Instance typos (Staineless, hermisphere …) are not imported. | T025 A36, A43, A45, A46, F27 | both |
| **F10** | **r 3(3) is the definition of a site plan**: "accurate and drawn to scale … to identify actual distances and other relevant dimensions". It does **not** list PCBU name, address, date/version, north arrow or legend. So a "No" on those rows (T1–T6) is good practice, not a regulatory breach as written. A was wrong to call 3(3) "not a site-plan provision". | regs text line 3270 (r 3(3)) | B |
| **F11** | **The site-plan regulation column cites all four Parts on every row.** The actual duties: hazardous areas (T9) only under **10.26(4)(b)(ii)** (classes 2/3/4); controlled zones under 10.26(4)(b)(ii) and **12.8(5)(b)(ii)**; distances to protected places, public places and **other HSLs** (T11) under **13.34(5)(b)(ii)**. T12 (class 5.2 separation) is **r 12.36(2)**, a separation duty rather than plan content, and Bryan has **no class 5.2 authorisation**. | regs text 10.26, 12.8, 13.34, 12.36; `authorisation.json` (no 5.2 key) | B (A raised the 5.2 point) |
| **F12** | The class_5_1 Site Plan cites 13.34(5)(b); it should be **12.8(5)(b)**. This has been open since 19 Oct. | `wks17-general.template.json:1187-1200` | both |
| **F13** | **The location Site plan and the SCS "SCC Site Plans" tab are one design with a Scope column.** It has 7 common rows (T1–T7), 5 HSL rows (T8–T12) and 8 SCS rows (r 17.80(a)–(h)). Tatenda's location copy leaves out the 17.80 rows **on purpose** ("Stationary container system (r.17.80) items are excluded", A23). | Site plan A23; T025 "SCC Site Plans" A8–A30 | both |
| **F14** | **The seed takes every `data/*.template.json` as `current`**, whatever its `status` field says. A draft placed in `data/` goes live on the next deploy. | `generate.mjs:30-35`, the `'current'` literal in the insert | A |
| **F15** | **The pending-items guard message hard-codes "reg 13.39"** for every kind. `openRequirements` labels every non-general code "Class sheet". A new `site-plan` code or an SCS code would print, for example, "Class sheet 1.3 …". | `013:115`; `app.mjs:859` | B |
| **F16** | **Conditional certificates (r 6.24) exist for locations only.** For an SCS, a non-compliance means refusal (r 6.23(2)) unless 6.23(3)(a) applies. The portal's certificate wording is location-only. | `packages/checksheets/lib/render-certificate.mjs` locationWording | A |
| **F17** | The authorisation guide wrongly says SCS is "NOT authorised". `sheet-sets.json` `planned` points at `scs-existing-tanks` for what is a process-container sheet. | guide `:37`; `sheet-sets.json:92` | both |
| **F18** | The site-plan sheet's footer says "Tool by Comsol Limited … A calculation and review aid only … No liability accepted." This is third-party branding. | Site plan A25–A26 | both |
| **F19** | **The schema is out of step with the data** (no `regulationRefsByClass`, `kind` or `subjectBlock`). It is **not enforced**: no tool reads it. So this is hygiene, not a blocker; A overstated it as "will fail". | `checksheet.schema.json`; grep finds no reader | A (impact corrected) |
| **F20** | **Before the server starts rejecting unpinned findings, someone must know whether any already exist on live.** The strict rule only affects future events, but an existing split (a finding whose item's template is not pinned by its inspection) would already sit outside the PDF. A read-only count on live answers this; it needs the owner's yes. | reasoning from F1 | reconciler |

---

## 4. Reconciliation — where A and B differ

| Point | A said | B said | What is true / decided | Evidence |
|---|---|---|---|---|
| Ask numbering | C1 SCS, C2 Site plan, C3 tab-or-merge, C4 ERP withdrawn | C1, C2 (ERP+SP), C3 ERP withdrawn, C4 SP, C5 tab-or-merge | Same content. I use A's four. | — |
| T025 merges / images | 70 merges, 3 images; `#VALUE!` cells are defects | 69 merges; 6 in-cell images + 3 drawings; 4 threaded comments | **70 merges** (A). **B is right** on the 6 in-cell images and 4 comments. They are not defects. | sheet1.xml `vm=`; richData; threadedComment1.xml |
| SCC tab legal-boundary row | Cites 10.26/12.8/13.34 | Also cites 12.34(5)(b) | **B**: the cell reads "17.80, 10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b)" | SCC A14 |
| Item counts | Site plan 12, SCS 18, SCC 15 (7+8), combined design 20 | Same | Agreed and verified | dumps |
| r 3(3) | "Not obviously a site-plan provision"; question | The site-plan definition; does not list name/north arrow etc. | **B.** A's question 6 is dropped; B's question on severity is kept (Q2). | regs r 3(3) |
| "WorkSafe PS 2021" | Question | Not raised | Header text only; we do not print it (B8). No question. | Site plan A2 |
| Per-row regulations | Use `regulationRefsByClass` per Part | Cite each row to its actual sub-paragraph | **B's precision, A's mechanism**: per-class refs to the exact sub-paragraph (B7). | regs; F11 |
| 17.90(2)(b)(ii) in F29 | Not raised | Wrong; should be (iii) | **B** | regs 17.90(2)(b) |
| Lineage of T025 | Not raised | Converted from the 19 Oct tank sheet | **B** | 19 Oct file A29–A55 |
| Process-container rows citing tank clauses | Items 8–9 only | Items 8, 9, 17, 18 | **B** | regs 17.75, 17.78, 17.91(2)(b) |
| Class 5.2 row (T12) | Keep as N/A; ask | Drop; ask | **Leave it out by default** (outside authorisation; a separation duty, not plan content), and ask (Q3). | F11 |
| Class-specific rows (T9, T11) | Ask | Certifier marks N/A with a reason; regulation shown per class | **B**: N/A with reason, which is the existing model. No question. | `scope.mjs` has no per-item applicability |
| **Site plan form** | **New template code `site-plan`** (separate tab), shared with SCS by sections Common/HSL/SCC; omit general §8 for new jobs | **`wks17-general` rev 5**: keep 8.1/8.2, append 8.3+ | **A's form, with corrections** (B3). A new code creates **no new revision of a template any live job is pinned to**, so the Phase-0 fix needed is smaller: filter by pinned *codes*. B's route needs the app to render *superseded revisions*. It also gives the SCS sheet the same common rows (F13). The costs A missed: (i) "omit §8 for new jobs" needs a **new set-level field** in `scope.mjs`/`sheet-sets.json`, because today `not_chosen` arises only from unpicked choices (A's "no code change" was wrong; no migration is needed); (ii) the "Class sheet" label (F15) must be fixed. | `scope.mjs:56-77`; `app.mjs:859`; `checksheets.g.dart` one revision per code |
| Keep 8.1/8.2 content | Ask | Keep at ordinals, append | **Ask (Q1).** The default carries "plan is specific to the place and accurate", "elevation drawings where relevant" and "separate drawings where relevant" as items on the new tab, so nothing checked today is lost. | §8 text |
| Phase-0 fix | App renders pinned codes; server rejects unpinned codes | Payload carries revision; app renders pinned revision; strict resolve | **Both are needed in the end. Phase 0 is the part this change requires**: the server rejects a finding whose code or ordinal is outside the pin (a client error with a clause), and the app shows only pinned codes. A revision-aware app (B's extra) is deferred, and a written rule stands until it is built: **no in-place revision that adds or renumbers items in a template live jobs pin.** | F1, F2 |
| Is the Phase-0 fix needed for SCS? | Yes (in sequence) | "Not strictly" (a new set has no live jobs) | **B is right for C1 alone.** C2 needs it, and it comes first anyway. | — |
| Schema | Fix it; "validator will fail" | Notes the missing fields | It is unenforced (F19). Update it as hygiene. | grep |
| Draft extractions | Keep outside `data/` | "scratch folder" | **A's reason is the real one** (F14). Drafts go in `packages/checksheets/drafts/`. | generate.mjs |
| SCS template source | Bryan's T025 is the template; the sibling draft is a gap list | Same, plus a side-by-side for Bryan | Agreed | — |
| Questions | 17 | 12 | Merged into **10** (§7). Dropped: tab-or-merge (she delegated it); 3(3); PS 2021; 17.80 rows on location jobs (her own note excludes them); class-specific rows; "all locations" (she said all); ERP re-confirm (she already said); design/fabricator rows (decided 19 Oct B4: excluded work, kept as identity fields); "relevant section" (decided: New-job list); mock confirmation (moved to a for-information line; changes nothing built). | — |

---

## 5. The graph

| Ask | Today | Change | Size |
|---|---|---|---|
| Phase 0 (F1, F2) | Server accepts findings outside the pin; app shows compiled sets | Server: reject a finding outside the pin (when the inspection has any pin). App: render only the inspection's pinned codes. Read-only live count first (F20). | **S–M** |
| C2/C3 Site plan | General §8, 2 items, all location sets | New code `site-plan` rev 1: §1 Common (7), §2 Hazardous substance location (4–5, plus the kept 8.1/8.2 points per Q1), §3 Stationary container system (8). Add it to the 4 location sets, omitting §3 and general §8 for **new** jobs (new set-level field). Per-class refs. "Site plan" label. | **M** |
| C1 SCS | Planned only | New template `scs-process-container` from T025 (18 items + tank identity), plus `site-plan` omitting §2. New kind, set, New-job entry, certificate and outcome wording, peer-review default. Possibly the sibling Part B. | **L** |
| C4 ERP | §6, 12 items | None | — |

```mermaid
graph TD
  subgraph Request
    C1[C1 pre-2006 SCS sheet]
    C2[C2 Site plan more detail]
    C3[C3 tab or merge - ours to choose]
    C4[C4 ERP - WITHDRAWN 5 Nov WhatsApp]
  end
  C4 -.no change.-> ERP[General s6 ERP 12 items - unchanged]

  P0[Phase 0: strict pin on server + app shows pinned codes]
  LIVE[(live jobs pinned to general rev 4)] --> P0

  C2 --> SPT[new code site-plan rev 1: Common / HSL / SCS]
  C3 --> SPT
  C1 --> SCST[new code scs-process-container from T025]
  C1 --> SPT
  SIB[sibling draft 56 items, Part B pre-2006] -.gap list, Q5.-> SCST

  SPT --> SETS[sheet-sets.json: 4 location sets + SCS set]
  SCST --> SETS
  SETS --> OMIT[scope.mjs: new set-level omit - general s8 and site-plan s3 for location, s2 for SCS]
  AUTH[authorisation.json scs-process-containers] --> SETS
  SETS --> GEN[generate.mjs -> seed SQL, checksheets.ts, checksheets.g.dart]
  GEN --> SEED[migrate: new codes only, no supersede of rev 4]
  SEED --> PIN[inspection.open pin - apply.mjs 73-116]
  OMIT --> PIN
  P0 --> RES[resolveItemId - apply.mjs 37-50]
  P0 --> APP[app: bootstrap templatesFor, checksheet_screen, sheet_view, item_screen]
  GEN --> APP
  PIN --> RES
  APP --> RES
  RES --> FIND[finding]
  PIN --> PDF[checksheet-pdf - pinned only]
  FIND --> ISS[issuance guard 013 - unanswered pinned, NCs all]
  FIND --> REQ[openRequirements label app.mjs 859 + NCR pdf]
  FIND --> ZIP[ZIP / evidence names naming.mjs]
  PIN --> BOARD[jobs board item_total]
  SCST --> KIND[SCS kind + tank identity block - New Job dialog, subject editor]
  KIND --> CERT[r 17.97 certificate / refusal wording, guard message 013:115]
  KIND --> PEER[peer_review_required default]
  SETS --> TESTS[tests: api.e2e 182, scope.test 36, widget_test 36, export.test s8 band, revision-pin new cases, fake_server fixtures]
  SETS --> DOCS[CHOICES.md, README counts, authorisation guide :37]
```

---

## 6. Decisions

| # | Decision | Why | How to reverse |
|---|---|---|---|
| **B1** | ERP: **no change**. Record the 5 Nov WhatsApp withdrawal. | Withdrawn; her sheet is a subset of the portal's 12 items. | If she asks again, compare item by item. |
| **B2** | **Phase 0 first:** (a) `resolveItemId` rejects, with a clause, a finding whose code or (section, item) is not in the inspection's pin, whenever that inspection has any pin; inspections with no pin keep today's fallback. (b) The app renders, for a job with an inspection, only the codes in `template_codes`. (c) Tests first: an added ordinal and an added code in `revision-pin.test.mjs`; a Flutter test that an old job never shows a new tab. (d) Before it ships, the owner says yes to one read-only count on live: findings whose item's template is not pinned by their inspection. | F1, F2, F20. A rejection is visible; today's fallback corrupts silently. | Revert the commit: the fallback returns. |
| **B3** | The Site plan becomes a **separate tab**: new code `site-plan` rev 1, not a rev 5 of `wks17-general`. | Tatenda gave us the choice. It touches no template that live jobs pin; one design serves locations and SCS (F13); B's route would need a revision-aware app. | Remove `site-plan` from the sets: new jobs get §8 back; pinned jobs keep what they had. |
| **B4** | `site-plan` has sections **1 Common** (T1–T7), **2 Hazardous substance location** (T8–T11, plus the three current checks per Q1) and **3 Stationary container system** (17.80(a)–(h)). A new set-level `omit` list in `sheet-sets.json` (read by `scope.mjs`, reason `not_chosen`, **no migration**) hides site-plan §3 and general §8 on location sets, and site-plan §2 on the SCS set. | Mirrors her Scope column. `not_chosen` sections are already left out of the PDF and the counts (`export.test.mjs:134`). Exclusions are resolved at open, so old jobs are untouched. | Remove the `omit` entries; pinned inspections keep theirs. |
| **B5** | **Jobs already open keep their current Site Plan** (general rev 4 §8). New jobs get the tab. | The system's own rule; live data is real. Q4 only asks whether she wants otherwise. | Per job, on the owner's word, via a re-pin event (not raw SQL). |
| **B6** | **Regulations per class, to the exact sub-paragraph:** T8 to the Part's (b)(i); T9 10.26(4)(b)(ii); controlled zones 10.26(4)(b)(ii) and 12.8(5)(b)(ii); T11 13.34(5)(b)(ii); T1–T6 r 3(3); T7 the Part's (b) plus 17.80 for SCS. **class_5_1 → 12.8(5)(b)** (fixes F12 for new jobs). Rows that do not apply to a class are answered N/A with a reason. Her verbatim cell is kept in `regulationRaw`. | F10, F11; the existing `regulationRefsByClass` mechanism. | Edit the data; that produces a new `site-plan` revision only, under the rule in B2. |
| **B7** | **T12 (class 5.2) left out** by default. | Outside the authorisation (r 6.22(1)); r 12.36(2) is not plan content. | Add it as an item if Q3 says keep. |
| **B8** | Nothing prints "WorkSafe PS 2021", the Comsol footer or the disclaimer. | F18; unsourced header text. | — |
| **B9** | Yes / No / N/A map to compliant / non_compliant / not_applicable. PCBU name, address and date/version are checks, not data fields. | Same answer model as every sheet. | — |
| **B10** | The SCS template is **Bryan's T025 layer only**: no Argenta values, comments, pictures or signatures. Rows 17–22 (designer, fabricator, TNK, other certificates) become tank-identity fields, not assessed items. The "SWI Requirements" text goes into the item's records/guidance. Typos are corrected with provenance (F9). The sibling draft is offered as a gap list, not merged unasked. | F4–F9; the 19 Oct B4 decision (design/fabricator are excluded work). | Merge sibling items as a new revision on the client's word (Q5). |
| **B11** | Drafts live in `packages/checksheets/drafts/`, never in `data/`, until they are wired. | F14. | — |
| **B12** | **Hygiene in its own commits:** "Class sheet" label per code (`app.mjs:859`, e.g. "Site plan 1.3"); the guard message per kind (`013:115`, in a new additive migration, not an edit); the `planned` entry names process containers; the authorisation guide `:37`; the schema brought up to the data. | F15, F17, F19. | Revert the commits. |
| **B13** | Nothing is deployed without the owner's word. Deploy is additive: new template codes only, and no rev-4 supersede. | Live-data rules. | Redeploy the previous build; the new rows stay inert. |

---

## 7. Questions for Tatenda / Bryan

Ten questions, each changing what gets built. For information (no answer needed): we will treat the T025 file as a template only. It is marked as a mock, its decision row names the sodium hydroxide tank, and it certifies under 17.90(2)(b)(ii) (gas) where (b)(iii) (liquid over 1,000 L) fits. Nothing from it will be recorded against Argenta.

1. Site plan: your sheet drops three checks we make today: the plan is specific to the place and accurate, elevation drawings where relevant, and separate drawings for complex sites. Keep them on the new tab? (Today: these sit inside the 2 Site Plan items.)
2. If a plan lacks the PCBU name, address, date/version, north arrow or legend, is that a non-compliance or a comment only? (Today: they are part of one item, and a "No" is a non-compliance.)
3. The class 5.2 separation row: leave it out, since Bryan is not authorised for class 5.2? (Today: there is no 5.2 item.)
4. Jobs already open (Argenta, Fluidex, GSF Fresh, Poulter, Abecca): keep their current 2 Site Plan items, or move them to the new tab? (Today: a job keeps the sheet version it started on.)
5. Pre-2006 sheet: add the pre-2006 checks (WorkSafe compliance plan, the pre-2006 Safe Work Instrument, the Schedule 1 certificate gate) from the 20 Oct draft, or use your sheet as sent? (Today: the portal has no stationary container sheet.)
6. Process containers only, or existing tanks and dispensers as well, and classes 6 and 8 only? (Today: Bryan is authorised for all three, and four rows on your sheet are tank rules.)
7. One container per job, or several containers on one job? (Today: one job is one location; only cylinder jobs list several units.)
8. Should every stationary container job need the peer reviewer's approval automatically? (Today: it is a tick box at job creation, off by default.)
9. Stationary container outcome: grant or refuse only (no conditional certificate), and which details should the certificate show (container ID, capacity, substances, design code, year)? (Today: every job offers grant / conditional / refuse with location wording.)
10. The site plan sheet says "Tool by Comsol Limited … no liability accepted". May we use its wording without that line? (Today: portal sheets carry Assure Safety branding only.)

---

## 8. Phases

**Phase 0: must come first (S–M; no answers needed; tests first)**
- B2 (a)–(c): strict pin on the server, the app shows pinned codes only, red tests first (`revision-pin.test.mjs` with added-ordinal and added-code cases; a Flutter widget test with `fake_server.dart`).
- B2 (d): one read-only count on live, **only on the owner's yes**.
- Prove nothing moved: full server suite, `flutter analyze && flutter test`, checksheets verify; counts unchanged (182 / 36).
- Deploy only on the owner's word.

**Phase 1: safe to build now, without answers (M; not deployed until Phase 2 answers)**
- Record B1 (ERP withdrawn) in `CHOICES.md`.
- B12 hygiene: label, guard-message migration, `planned` entry, guide, schema.
- The `omit` set-level field in `scope.mjs` / `sheet-sets.json`, with tests (pure-function tests in `scope.test.mjs`; an open on PGlite writes `not_chosen` for the omitted sections; an old inspection is untouched).
- Draft `site-plan` (Common 7, HSL 4 + the three kept checks, SCS 8) and `scs-process-container` (18 items + identity block) in `packages/checksheets/drafts/`, with `corrections` and no client data.
- A side-by-side of T025 and the sibling draft for Bryan.

**Phase 2: waits on answers**
- **Site plan (Q1–Q4, Q10; M):** move `site-plan` into `data/`; wire it into the 4 location sets with the `omit` entries; per-class refs (B6); regenerate; update count tests (`api.e2e` 182, `scope.test` 36, `widget_test` 36, `export.test` §8 band, `fake_server` fixtures), README and CHOICES. On PGlite, prove that an old job is unchanged and a new job has the tab (PDF, ZIP, NCR, issuance, board). Then adviser review of the diff, and deploy on the owner's word.
- **SCS (Q5–Q9; L):** SCS set on `scs-process-containers` (and the others per Q6); kind and tank-identity block in the New Job dialog and subject editor; `site-plan` with §2 omitted; outcome and r 17.97 certificate/refusal wording (F16); peer-review default; units per container; optional sibling Part B; remove the `planned` entry. Tests: opens only when authorised, omitted sections never assessed, certificate fields. Deploy on the owner's word.

---

## Copy-paste: questions

```
1. Site plan: your sheet drops three checks we make today: the plan is specific to the place and accurate, elevation drawings where relevant, and separate drawings for complex sites. Keep them on the new tab? (Today: these sit inside the 2 Site Plan items.)
2. If a plan lacks the PCBU name, address, date/version, north arrow or legend, is that a non-compliance or a comment only? (Today: they are part of one item, and a "No" is a non-compliance.)
3. The class 5.2 separation row: leave it out, since Bryan is not authorised for class 5.2? (Today: there is no 5.2 item.)
4. Jobs already open (Argenta, Fluidex, GSF Fresh, Poulter, Abecca): keep their current 2 Site Plan items, or move them to the new tab? (Today: a job keeps the sheet version it started on.)
5. Pre-2006 sheet: add the pre-2006 checks (WorkSafe compliance plan, the pre-2006 Safe Work Instrument, the Schedule 1 certificate gate) from the 20 Oct draft, or use your sheet as sent? (Today: the portal has no stationary container sheet.)
6. Process containers only, or existing tanks and dispensers as well, and classes 6 and 8 only? (Today: Bryan is authorised for all three, and four rows on your sheet are tank rules.)
7. One container per job, or several containers on one job? (Today: one job is one location; only cylinder jobs list several units.)
8. Should every stationary container job need the peer reviewer's approval automatically? (Today: it is a tick box at job creation, off by default.)
9. Stationary container outcome: grant or refuse only (no conditional certificate), and which details should the certificate show (container ID, capacity, substances, design code, year)? (Today: every job offers grant / conditional / refuse with location wording.)
10. The site plan sheet says "Tool by Comsol Limited … no liability accepted". May we use its wording without that line? (Today: portal sheets carry Assure Safety branding only.)
```

## Owner answers (17 Nov 2026)

- **Q1: yes.** The three checks made today (plan specific to the place and accurate; elevation drawings where relevant; separate drawings for complex sites) stay, as items on the new tab.
- **Q4: move the open jobs to the new tab, "as long as we are not distorting what's live".** Built as `inspection.add_template` (certifier only) with a read-only preview (`GET /api/inspections/:id/add-template-preview?code=site-plan`). Nothing recorded changes: every finding keeps its item and revision. General §8 is left out only where it was never answered; an answered §8 stays on the record and the PDF beside the new tab. A job with a certificate is never moved. Running it on live is a separate yes, per job, after the owner sees each preview.
- Still waiting on Tatenda: Q2, Q3, Q5–Q10.

## Built so far (branch feat/site-plan-scs)

- **Phase 0** (`a50bb6b`): `resolveItemId` refuses answers outside the inspection's pinned sheets (`test/pin-strict.test.mjs`, red then green); the app shows an open inspection only its pinned sheets (`templatesForJob`, `test/pinned_templates_test.dart`).
- **Phase 1**: set-level `omit` in `scope.mjs` (`scope.test.mjs`); `inspection.add_template` + preview (`test/add-sheet.test.mjs`, red then green). Not yet wired: `site-plan` is not in any set, so nothing changes on live until Phase 2.
- Server 21 suites green; app 200 tests green.

## Site plan wired (Phase 2, site plan part) — Tatenda's answers 17 Nov

Q2 non-compliance (as drafted); Q3 5.2 row left out (as drafted); Q10 content only (as drafted); Q7 one container per job; Q8 every tank peer reviewed. Q5 (pre-2006 checks): she will compare with the 20 Oct draft. Q6 reworded and resent. Q9 pending with Bryan.

`4d100e5`: site-plan in the four location sets; omit general §8 `when` site-plan is on the job (an older app or an imported workbook keeps §8: never neither); imports pin without site-plan; "Site plan s.i" label.

## Adviser (Opus, on the wired diff)

No blocker: deploy changes nothing for jobs already open (seed adds the site-plan block only; every reader follows the job's pins). Fixed:
- **Race** in moving a job onto the tab: the move locks the inspection (`FOR UPDATE`), answers take `FOR SHARE`, so an answer and a move never interleave. Procedure for the live moves: only when no device has that job open.
- **Evidence** against an item outside the pins is kept on the job, unfiled, with a warning, never refused and lost.
- **Inspections with no pins** never resolve onto site-plan (server) or show it (app).
- **Pins this app does not know** fall back to the class sheets, never an empty sheet.
- **Site plan 2.2–2.4**: every class has its own reference, so the verbatim cell (which cites the 5.2 regulation 12.34) never prints.
- `setCatalogueForTests` and `itemTotalFor` removed (unused).
Left, noted: the three kept checks appear twice where §8 was already answered (kept to avoid distorting the record); a device with the job open sees the tab after reloading; an approved peer review is not reset by a move. Not tested: the lock race itself (single PGlite connection).

**Before the per-job moves on live (owner's yes):** read-only counts of inspections with no pins, and of inspections pinned to a superseded revision.

## Tatenda, WhatsApp 17 Nov 7:15 pm

- **Q6 (reworded): process containers now.** "We should have dispensers and existing tanks ... lets upload process tanks now then when we get dispensers and existing tanks they will have their own checksheets." So: one SCS set for process containers now; existing tanks and dispensers later, each with its own sheet (she will look in Bryan's folders).
- **Q5:** she has the 20 Oct draft (xlsx + docx) and will compare Part B "once settled". Pending.
- **Q9:** conditional certificates for stationary containers: pending with Bryan.

## Live test after deploy (17 Nov 2026, Chrome, Bryan's session)

- **Real jobs (read-only):** all 10 (1, 20, 21, 22, 25–30) still on general + class sheet, no site-plan, items in scope unchanged (54; 47 for the 2/3.1 job), check sheet PDFs 200. GSF Fresh's sheet in the app: General · 36 (with §8, 36/36 answered) + Class 6 & 8 · 18, no Site Plan tab.
- **New job through the real New job dialog** (throwaway client 27, job 32): class list has no SCS entry (draft); Start site inspection opened tabs **General · 34 | Class 6 & 8 · 18 | Site Plan · 14**; General shows §1–7; Site Plan shows §1 Common 7 and §2 HSL 7 (§3 left out). Server: pins site-plan + class + general; left out site-plan#3 and general#8; 66 items in scope.
- Answers through the UI: 1.1 compliant saved; 1.5 non-compliant refused until a reason was typed (existing IPS 21(1)(f) behaviour), then saved. Live check sheet PDF prints "Site Plan Checklist - Hazardous Substances" with class 6/8 refs, green compliant, red non-compliance with its reason. NCR lists it.
- Removed afterwards with client.archive + client.purge (1 job, 2 findings); job 404; board back to 10 jobs.
- **Found (F5, now sharper):** the NCR prints "Site Plan item 5" without its section; the site plan tab has an item 5 in both §1 and §2, so the reference is ambiguous. Fix: print section.item ("1.5"), as the check sheet does.

## Read-only counts and the moves (17/18 Nov 2026, owner's go)

Read-only (READ ONLY transaction): 10 inspections; **0 with no pins**; **0 findings outside their inspection's pins** (the F1 leak never happened on live); pinned to superseded revisions: job 1 (general r1, class 6/8 r1) and job 20 (general r3). Current general is r6, created 20 Oct, so the 17 Nov deploy created no new revision of it.

Previews (`/api/inspections/:id/add-template-preview?code=site-plan`) split the open jobs in two:
- **Moved** (general §8 never answered: a clean swap, no answer touched): **28 Poulter Group / HCN location, 20 Argenta / G2 Chiller, 1 Argenta Manufacturing / G2 Chiller**. After: pins site-plan + class + general; left out site-plan#3 and general#8; 66 items in scope; findings byte-identical before/after; check sheet PDF 200; the app shows General · 34 | Class 6 & 8 · 18 | Site Plan · 14.
- **Held for the owner** (fully answered, general §8 answered): 30 GSF Fresh, 29/25/22/21 Fluidex, 27 Poulter Family Wines, 26 Abecca. A move would keep §8 and add 14 unanswered items: complete inspections become incomplete, the certificate is blocked until the tab is answered, and three checks appear twice. 21, 22 and 29 are past site inspection.

NCR numbering fixed in code (`0833a1f`, "item 7.1"); not yet deployed.
