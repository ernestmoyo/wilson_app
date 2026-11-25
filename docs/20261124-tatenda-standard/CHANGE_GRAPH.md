# Change graph: Tatenda's WhatsApp, 17–23 Nov 2026

Source: WhatsApp chat "Tatenda Assure Safety Bryan NZ", read on the web 24 Nov 2026. Screenshots are saved here:
- `2026-11-18-reg-10.6.jpeg`: reg 10.6, as replaced on 30 July 2026 by SL 2026/207 reg 6.
- `2026-11-18-class-2-3-sheet.jpeg`: live "Outdoor Ammonia Location", Class 2 & 3.1 sheet, item 3.1, `10.6(1)(a)`, with "60079.10.1:2009" underlined.
- `2026-11-23-site-plan-sheet.jpeg`: live "Dangerous Goods Store", Site Plan tab, item 2.2, `10.26(4)(b)(ii)`, citing 2009 in both the action and the records column. That item is already answered "Compliant".

## 1. The asks

| # | Ask (Tatenda's words, short) | Date | Status |
|---|---|---|---|
| C1 | "our checksheet has referenced an old standard, it has since changed to the AS/NZS 2022 not 2009" (class 2.1.1 job) | Wed 18 Nov | Asked |
| C2 | Class 2/3 sheet: "the AS/NZS standard showing there has been changed to a more recent 1... is it possible to change that as well??" | Sun 23 Nov | Asked |
| C3 | "the standard … is AS/NZS 60079.10.1:2022 not the 2009 version. So I might need to get Bryan to **sign off** on that then we can change it" | Sun 23 Nov | **Waiting on Bryan's sign-off**, in Tatenda's own words |
| C4 | Process container sheet: "put in all the additional information which is missing. Your docs seem more detailed … I suggest we use these" (reply to `Process-Container-Compliance-Checksheet-r1.docx`) | Sat 21 Nov | Asked. Separate work stream |
| C5 | Unanswered from my 17 Nov message: can a stationary container get a conditional certificate, and what should its certificate show? | 17 Nov | **Open** |

C4 answers two of the 17 Nov questions, by reading. **Pre-2006 Part B (B1–B15): add them.** **The four tank-rule rows (17.91(2)(b)(iv),(v), 17.78(2)(b), 17.75): keep them**, since the instruction was "put in all the additional information". The second is my inference, not her words, and is listed under Q4.

## 2. The system today

| Ask | Today | Where |
|---|---|---|
| C1/C2 | Class 2/3.1 sheet **rev 2**, section 3 item 1, action: "Verify whether the hazardous area is delineated in accordance with AS/NZS 60079.10.1:2009" | `packages/checksheets/data/wks17-class-2-and-3-1-substances.template.json:136` |
| C1/C2 | Site plan sheet **rev 1**, section 2 item 2, action **and** records cite 2009 | `packages/checksheets/data/site-plan.template.json:300-301` |
| Mechanism | A published template is never edited. Changed content becomes revision n+1, the seed inserts it and marks rev n superseded, and **each inspection stays pinned to the revision it was opened on** | `packages/checksheets/tools/revision.mjs`; `apps/server/src/sync/apply.mjs:120-128` (pin on open), `:46-83` (answers resolve against the pin) |
| Readers | Generated TS, Dart (package **and** an `apps/mobile` mirror) and SQL seed; the Vercel vendor copy of the seed (built at deploy); check sheet screen and PDF (both read the pinned item text from the database) | `tools/generate.mjs:201,575-582,702`; `apps/server/scripts/vendor.mjs`; `apps/server/src/app.mjs:720-900` |
| Already known | REGULATORY_ALIGNMENT row 15 (19 Oct) flagged this exact change, and noted that Schedule 1 cl 55–56 (transitional) lets the 2009 edition stand for some existing areas | `docs/20261019/REGULATORY_ALIGNMENT.md:37` |
| C4 | Process container sheet Rev 1 draft lives in the sibling repo; platform integration waits on its own questions | `../wilson_process_containers/docs/20261020/CHANGE_GRAPH.md` |

## 3. Found while reading (not asked)

- **F1.** The two **open** live jobs in Tatenda's screenshots (Outdoor Ammonia, 18 Nov; Dangerous Goods Store, 23 Nov) are pinned to rev 2 / rev 1. A new revision will **not** change their wording. Only new inspections get it. There is no "move to the new revision" event.
- **F2.** The site plan item 2.2 is shown to every class (2/3, 3.2/4, 5.1, 6/8) with the 60079 wording. Reg 10.26(4)(b)(ii) is a class 2/3/4 duty. For 5.1 and 6/8 locations, "N/A" is the right answer today. Not changing that in this round.
- **F3.** `generate-sop.mjs:189` (the SOP document generator) lists "AS/NZS 60079.10.1:2009". It's cheap to fix in the same change.
- **F4.** The retired `apps/api` cites "AS/NZS 60079" with no edition. It's retired, so this is left alone.

## 4. Graph

```mermaid
graph LR
  REG[reg 10.6(1)(a) as replaced 30 Jul 2026<br/>AS/NZS 60079.10.1:2022 + Sup 1:2022] --> T23[class 2/3.1 template rev 3<br/>s3 item 1]
  REG --> SP[site-plan template rev 2<br/>s2 item 2 action + records]
  T23 --> GEN[generate: TS / Dart / Dart mirror / seed SQL]
  SP --> GEN
  GEN --> VEND[vendor copy at deploy]
  VEND --> SEED[seed on boot: insert new rows,<br/>mark old superseded]
  SEED --> NEW[new inspections pin rev 3 / rev 2]
  SEED -.-> OLD[open inspections keep rev 2 / rev 1<br/>(F1, Q2)]
  NEW --> SCREEN[check sheet screen]
  NEW --> PDF[check sheet PDF]
  SOP[generate-sop.mjs F3] --> GEN2[SOP docx]
  BRY{{Bryan sign-off C3 / Q1}} -.-> SEED
  PC[process container sheet C4] -.-> PCG[separate graph in wilson_process_containers<br/>waits on C5]
```

## 5. Decisions

- **B1. New revisions, never edits.** Class 2/3.1 becomes rev 3 and site plan becomes rev 2. The wording is the regulation's: "AS/NZS 60079.10.1:2022 (IEC 60079.10.1:2022), including AS/NZS IEC 60079.10.1:2022 Sup 1:2022". *Why:* this is the existing mechanism, and completed sheets keep the wording they were inspected against (IPS record integrity). *If wrong:* a further revision. Nothing recorded is touched.
- **B2. Open inspections keep their wording** (F1). *Why:* moving answered items to new text after the fact changes what was signed. On the Dangerous Goods Store, 2.2 is already "Compliant" against the 2009 text. *If wrong:* the certifier notes the 2022 edition in the item's general comment, or we build a re-pin event later (Q2).
- **B3. Fix the SOP generator line (F3) in the same change.**
- **B4. Nothing is deployed until Bryan's sign-off (C3) and the owner's word.** The build and tests can be done now.

## 6. Questions

For Bryan, via Tatenda (copy-paste):

> **Q1.** Since 30 July 2026, reg 10.6(1)(a) cites AS/NZS 60079.10.1:2022 (with Sup 1:2022) instead of the 2009 edition. Can we change the check sheets to the 2022 edition? This affects the class 2 & 3.1 sheet (item 3.1) and the site plan sheet (item 2.2). New jobs would get the new wording.
>
> **Q2.** Two open jobs still show the 2009 wording: Outdoor Ammonia and Dangerous Goods Store. Should they stay as they are (note the 2022 edition in the comment if needed), or do you need them moved to the new wording?
>
> **Q3.** The 2026 amendment has transitional clauses that let some existing hazardous areas stay classified under the 2009 edition. Do you want the item to ask which edition the site relied on?
>
> **Q4.** Process containers: Tatenda said to use the more detailed sheet (r1). That means keeping the pre-2006 checks (B1–B15) **and** the four tank-rule rows (17.91(2)(b)(iv) and (v), 17.78(2)(b), 17.75). Is keeping the tank rows right?
>
> **Q5.** Process containers: can a stationary container get a conditional certificate, or only grant/refuse? What should its certificate show?

## 7. Phases

| Phase | What | Needs |
|---|---|---|
| **1 (build now, do not deploy)** | B1 + B3: the two new revisions, regenerate, tests (new inspection gets 2022; a pinned rev-2/rev-1 inspection keeps 2009; the old item still accepts answers) | nothing |
| 1-deploy | Deploy phase 1 | Q1 (Bryan) + owner's word |
| 2 | Q2/Q3 follow-ups if Bryan asks for them | Q2, Q3 |
| 3 | Process container sheet into the platform (C4): its own change graph in `wilson_process_containers`, then sheet set + SCS job type here | Q4, Q5 + owner's go |

## Adviser

Round 1 (fable, 24 Nov), on the plan above. Each point was checked against the code.

| # | Finding | Verified | What I did |
|---|---|---|---|
| A1 | **Blocker.** The app screen draws item text from the compiled Dart constants, keyed by template code only (`apps/mobile/lib/bootstrap.dart:201-222`), not from the pinned row. After a deploy, open jobs would **show 2022 on screen** while answers file against the 2009 item and the PDF prints 2009 (`export/checksheet-pdf.mjs:128-135`). B2 and F1 were wrong about the screen | Yes | **B2 replaced by B5.** Phase 1 now starts with "screen shows the pinned wording" |
| A2 | The committed web build `apps/server/public/main.dart.js` carries the 2009 text. Without a `flutter build web`, new jobs pin 2022 and still display 2009 | Yes (2 hits) | Web build added to the deploy phase |
| A3 | The seed never sets a superseded row back to `current`. A rollback to the old build leaves the code with no current template, so `inspection.open` pins nothing and `/api/templates/:code` returns 404 | Read `generate.mjs:668-678` | **Roll forward only**, stated in the deploy request. The deploy note also says the seed updates two live `checksheet_template` rows |
| A4 | `inspection.add_template` pins the *current* site plan, so an older class 2/3 job moved onto the site plan gets mixed editions | Read `apply.mjs:691` | Added to Q2; add-sheet test to cover it |
| A5 | Use `adopt.mjs` (copy to scratch, edit, adopt with `--note "SL 2026/207 reg 6"`) plus a `source.corrections` entry, so a re-extract of Bryan's 2009 workbook does not revert the wording | — | Procedure for B1 |
| A6 | Ask Q1 and Q3 together, then build **one** revision. Otherwise a "which edition" answer forces a second revision | — | **The B1 build waits for Q1 + Q3** |
| A7 | DB revision numbers are `max+1`, so they may not match the JSON "rev 3 / rev 2". `generate-sop.mjs` is gitignored, so F3 will not be in any commit. The new pin test must build its own old revision (as `pin-strict.test.mjs:45-55` does) instead of depending on git history | `.gitignore:68` yes | Revision numbers are not quoted to Bryan. F3 fixed locally only |

### Revised decisions and phases

- **B5 (replaces B2). The screen shows the wording the inspection was opened on.** The job payload carries the pinned item text (action, records, regulation) for any pin that is not the current revision, and the app overlays it by section/item ordinal. *Why:* without it, **every** future revision of any sheet silently rewrites what open jobs show. This is a defect today, not only for this change. *If wrong:* drop the overlay; the server field is additive.

| Phase | What | Needs |
|---|---|---|
| **1a (build now)** | B5: the pinned text is served and overlaid on screen. Tests: server payload test, plus a Flutter test where a superseded pin shows the old wording | owner's go |
| 1b | B1: one new revision of each sheet via `adopt.mjs`, worded per Bryan's Q1/Q3 answers. Regenerate, web build, tests | Q1 + Q3 |
| 1-deploy | 1a + 1b + web build together, roll forward only | owner's word |
| 2 / 3 | as above | Q2 / Q4, Q5 |

### Owner, 24 Nov

"Bryan is fine all this": Q1 yes (2022), Q3 yes (the transitional case is mentioned). Q2: open jobs keep the wording they were opened on (B5). Q4/Q5 (process containers) are not covered, so that work stays waiting.

## Results (24 Nov)

- **B5 built.** `withPinnedSheets` (`apps/server/src/app.mjs`) adds `pinned_sheets` (superseded pins only) to each inspection in `GET /api/jobs/:id`. `templatesForJob(…, pinnedSheets:)` (`apps/mobile/lib/bootstrap.dart`) draws them.
- **B1 built** through `tools/adopt.mjs`. Class 2/3.1 is rev 3 and site plan is rev 2, each with `source.corrections`. Wording: action "AS/NZS 60079.10.1:2022 (IEC 60079.10.1:2022), including AS/NZS IEC 60079.10.1:2022 Sup 1:2022". Records add "Where an existing hazardous area relies on the 2009 edition under the transitional provisions in Schedule 1 of the Regulations (inserted by SL 2026/207), the note / the site plan or the certifier's record says so". The clause numbers (55–56) are not cited, because I have not read their text.
- **Tests first.** `apps/server/test/pinned-text.test.mjs` (7 steps, red then green) and `apps/mobile/test/pinned_templates_test.dart` (3 new, red then green).
- **Everything else:** all 22 server suites green; flutter test 205 green; analyze has 1 pre-existing info (`sync_service.dart:51`); checksheets verify OK; web build rebuilt (2022 present, 2009 absent).
- **Checked by eye on a local server (PGlite):** a new class 2/3 job shows the 2022 text and the note on item 3.1.
- **Not verified:** how live open jobs pinned to an already-superseded revision (for example class 2/3.1 rev 1) look on screen after deploy. That needs a read-only look at live (owner's yes).

## Adviser round 2 (finished diff)

| # | Finding | What I did |
|---|---|---|
| R1 | The site plan records said "the note says so", but that record is a site plan, not a note. The amendment was named as holding the transitional provisions, but it inserts them into Schedule 1 | Reworded both. Schedule 1 is cited without clause numbers |
| R2 | The overlay covers **every** superseded pin. Live open jobs on old revisions will switch on screen to their pinned items. That is correct and matches the PDF, but it is a visible change. Sheet nodes (title, declaration) stay compiled | Open: a read-only list of live open inspections with superseded pins, before deploy (owner's yes) |
| R3 | The overlay fails open: a bad payload falls back to the compiled text. A cached old bundle shows 2009 on new jobs until reload | Accepted. Tatenda should do a hard refresh after the deploy |
| R4 | Rollback is not clean: the seed never restores `current` | **Roll forward only**, stated in the deploy request. The seed updates two live `checksheet_template` rows on boot |
| R5 | `pinned_sheets` should group by code **and** revision | Fixed (ORDER BY and grouping) |
| R6 | Mixed editions via `inspection.add_template` are untested. The site plan rev-1 revisionNote now lives only in git. The new test asserts literal wording | Noted. Low |

## Questions re-checked (25 Nov, adviser round 3)

Owner: "some of the things you are asking you already know". Re-checked against the regs, the r1 source and earlier instructions.

- **Transitional clause found (legislation.govt.nz, read in browser 25 Nov):** Schedule 1 Part 3, inserted by SL 2026/207 reg 21(a). Cl 55 defines the 2009 / 2022 standards and the commencement date (30 July 2026). **Cl 56:** a PCBU using class 2.1.1A, 2.1.1B, 2.1.2A, 3.1A, 3.1B or 3.1C that set up a hazardous area before 30 July 2026, **or sets one up before 30 July 2029**, may comply with the 2009 or the 2022 standard.
- **F5 (new): the deployed note is too narrow.** It covers only existing areas and names no clause. Fix: a new revision of class 2/3.1 item 3.1 and site plan item 2.2 that names cl 56 and the 30 July 2029 cut-off. Waits on the owner's go.
- Q2 (open jobs): settled. 2009 stays lawful under cl 56. Note the cl 56 basis in the item comment before a certificate is issued.
- Q4 (tank rows): **reversed: drop them.** All four (17.91(2)(b)(iv),(v), 17.78(2)(b), 17.75) are stationary-tank provisions, and r1 has none of them (20261117 F6). r1 S-06 already routes a tank to its own sheet.
- Q5 (conditional / certificate contents): settled by statute. Grant or refuse only (r 6.23, 6.24 is for locations only). Contents are r 17.97(1)(a)–(j), with a copy to WorkSafe within 15 working days.
- Process container Q1, Q2, Q4, Q5 (20261020): decided (SWI-17 cl 5, r 17.91(2)(e), order kept, one Due column). **Only Q3 goes to Bryan**: will he sign on "unknown — estimated" nameplate data?

## Clause 56 correction (25 Nov, owner: "deploy, make necessary corrections")

New revisions: class 2/3.1 rev 4 (live will number it 6), site plan rev 3 (live 3).
- **Action** of both items: the 2022 standard "or, where Schedule 1 clause 56 of the Regulations applies, AS/NZS 60079.10.1:2009 (IEC 60079.10.1:2009)". A lawful 2009 area is no longer forced to a "no".
- **Records**: cl 56 applies to a hazardous area for class 2.1.1A, 2.1.1B, 2.1.2A, 3.1A, 3.1B or 3.1C established before 30 July 2029. Where it relies on 2009, the record says so and when the area was established.

**Adviser round 4**, on the first draft:
1. The action must allow 2009. Done.
2. Use "established", not "set up". Done.
3. Record when the area was established. Done.
4. Confirm cl 56 has only (1) and (2). Confirmed on the page.
5. The class list does not mislead. No change.
6. The reason overstated. Reworded.
7. Cite "2009" as defined in cl 55 (AS/NZS 60079.10.1:2009, IEC 60079.10.1:2009). Done.
8. Tests: added cl 56 / date / classes / "established" assertions. Pinned old wording is covered by the existing pin steps.

**Results**: 22 server suites green, 205 Flutter tests green, checksheets verify OK. The web bundle carries "Schedule 1 clause 56".
