# Blind analysis B — Tatenda's 5 Nov 2026 request (pre-2006 stationary container sheet, Site plan, ERP)

Graph approach, steps 1–5. Nothing built. Analyst B, 17 Nov 2026. I read the three attachments cell by cell with exceljs. I also unzipped them to get the comments, the in-cell images and the drawings. I compared them with the 19 Oct SAT 201 workbook (`docs/20261019/Checksheet Stationary Container Systems - SAT 201.xlsx`), the sibling repo `wilson_process_containers`, and the regulations text in `wilson_process_containers/reference/extracts/hsw-hs-regs-2017.txt` (as at 20 Oct 2025).

---

## 1. The asks

| # | Ask (client's words) | Status |
|---|---|---|
| **C1** | "I have attached a checksheet for **pre-2006 stationary container systems**. Could you please **make provision for this within the relevant section of our portal**?" | Open |
| **C2** | "I have also attached ERP and Site Plan checksheets **for use across all locations**." | Open (Site plan only, see C4) |
| **C3** | "I feel the **ERP** … sections would benefit from more detail. I recommend updating the existing checklists…" | **Withdrawn.** WhatsApp, same evening: *"Sorry, ERP does not need to be adjusted. Just the site plan only."* |
| **C4** | "…the **Site Plan** sections would benefit from more detail. I recommend **updating the existing checklists with these more comprehensive versions**." | Open |
| **C5** | "These could either be added as **separate ERP and Site Plan tabs for each location** or **incorporated into the existing checksheets**, depending on what works best within the portal." | Open. She leaves the choice to us. After the reversal it covers Site Plan only |

How I read the reversal: C3 is dropped, and the ERP half of C2 and C5 goes with it. I still read the ERP workbook (§2.3). Nothing in it needs carrying into the portal.

---

## 2. The other side: the attachments, read in full

### 2.1 `Checksheet Stationary Container Systems T025 - SAT 201.xlsx` (C1)

**Workbook facts.** Creator "BWilson (Bryan)", created 2022-08-19, modified 2026-10-28. Two visible sheets. It holds 6 in-cell images (rich-value, "Place in Cell") in G30, G32, G34, G36, G40 and G48; an ordinary reader shows these as `#VALUE!`. It also has 3 drawing anchors: a signature near B50, a signature near F56, and an image at E47 (the pipework-marking figure). There are 4 threaded comments (§3, F-W4).

**Sheet 1: "AG Stationary Container T025"** (64 rows × 8 cols, 69 merged ranges)

| Block | Rows | Content |
|---|---|---|
| Title | A1 (merged A1:F1) | "Check sheet: Above Ground Stationary Container System intended to be used to contain a class 6 or 8 hazardous substances. Conditions: Process container design, construction, installation, process and pipework". G1:G24 is merged and labelled "Evidence Portfolio" |
| PCBU block | 2–12 | Legal entity, trading as, site address, postal, phone, email, website, NZBN, business description, manager, direct dial (11 fields; yellow fill = filled-in values) |
| Tank identification | 13–25 | Tank type ("Process container") · serial no. · other identifier ("Tank T025") · substance and HSR numbers and class · roof type · designer, company, address, qualifications (CPEng no / relevant experience) · fabricator details (no. / name) · **TNK number ("Pre 2006 Tank no TNK number")** · other certificates · reference regulations ("HSW (HS) Regulations of 2017") · **Reference SWI ("…Validity Periods of Compliance Certificates for Stationary Container Systems SWI 2018")** · system description (red text) |
| Column header | 27 | **Reg · Regulatory Requirement (B:D merged) · SWI Requirements (E) · Compliance Certifier Comments (F)**, plus Evidence Portfolio (G). Column H carries a free note in one row |
| Items | 29–48 | **18 items in 3 groups** (below) |
| Legend | 49 | "All non compliance are in red" (red font = non-compliant, same convention as Bryan's location sheets) |
| Declaration | 50 | r 17.91 / IPS 21(4), 21(1)(d),(e), 6.22(2), 23(1); signature image |
| Decision | 52–53 | "Refused to issue certificate see attached Appendix 10_ SAT 201_Non_Compliance_Report_50_percent_Sodium_Hydroxide…" |
| Document control | 54–58 | Owner BW · Revision 1 · Status Current · Date of last revision 2026-10-28 |
| Scope of authorisation | E55–G60 | Process containers r 17.91(2)(e). Stationary tanks: installation of **existing** AG/BG tanks ≤ 60,000 L (r 17.91(2)(b)(iii)); excludes (b)(i) design and (b)(ii) construction. Confirmation and signature |
| Other references | 61 | WorkSafe URL for the *Markings for Pipework Connected to Above Ground Stationary Tanks* SWI |

Items (Reg column verbatim; grey = rows added since the 19 Oct SAT 201 tank sheet, cell fill `theme0`):

| # | Row | Reg (verbatim) | Requirement (short) | Group |
|---|---|---|---|---|
| 1 | 29 | 17.90 | Does the system require certification under r 17.90? | (untitled) |
| 2 | 30 | 17.91 (2)(a)(i) | Suitable for service, no leakage, all foreseeable P/T/stresses/loadings | |
| 3 | 31 | 17.91 (2)(a)(ii), 17.4(2)(b) | Materials compatible | |
| 4 | 32 | 17.4 (1)(a) 17.4 (2)(a)(iii) 17.91(2)(a)(i) | Operating temperatures (−10 °C to 50 °C) | |
| 5 | 33 | 17.4 (1)(b), 17.91(2)(a)(i) | Pressures | |
| 6 | 34 | 17.4 (1)( c), 17.91(2)(a)(i) | Stresses and loadings (seismic, wind) | |
| 7 | 35 | 17.4 (1)(d), 17.4 (2)(a)(ii) | Environmental conditions | |
| 8 | 36 | 17.91 (2)(b) (iv). 17.4 (b) | Pressure management | |
| 9 | 37 | 17.91 (2)(b) (v) | Emergency pressure management (its answer cell F36:F37 is merged with row 36) | |
| 10 | 38 | 17.44, 17.91 (2) (e) | Liquid level indicators / sight glass (full reg text) | grey |
| 11 | 39 | 17.45, 17.91 (2) (e) | Open process container: 150 mm freeboard | grey |
| 12 | 40 | 2.4 | Alternative labelling for tanks / process containers | grey |
| 13 | 41 | 17.46. 17.91 (2) (e) | Overflow provision (> 1 m² or > 750 L) | grey |
| 14 | 43 | 17.91c, 17.99 (1) b , 7.99 (4) | Secondary containment (Schedule 16, 110 %, bund) | "Secondary containment" |
| 15 | 45 | 17.91(2)(i)(i), 17.72c | Pipework design, construction, installation | "System's pipework" |
| 16 | 46 | 17.91(2)(i)(ii), 17.72d, 17.87 | Pipework operation, inspection, testing, maintenance | |
| 17 | 47 | 17.78(2)(b) | Markings for pipework connected to an AG stationary **tank** | |
| 18 | 48 | 17.91(2)(j) | Valves (r 17.75) | |

The "SWI Requirements" column holds text in only 3 rows (E29 "Photos", E32, E48). It is close to empty.

**Sheet 2: "SCC Site Plans"** (37 rows × 6 cols): "A GUIDELINE FOR ASSESSING STATIONARY CONTAINER SYSTEM SITE PLANS".

- Header: Stationary containers = Argenta; type = Above Ground Process Container; HSL = T025.
- Columns: **Regulation · HSL or SCC · Requirements · Yes/No · Comments**.
- **15 items**:
  - 7 rows marked "HSL and SCC": 3(3) PCBU name, site address, date and version number, scale, north arrow, legend/key, and "17.80, 10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b)" legal boundary.
  - a sub-header "SCC".
  - 8 rows **r.17.80 (a)–(h)**: boundary within 5 m, every building, every other stationary tank, package storage areas, gas cylinder storage areas, secondary containment, fire-fighting equipment and facilities, class 2.1.1/3.1 transfer points.
  - Answers in column D (yes / N/A); rows between items are blank spacers.

This tab has the same structure as the 19 Oct SAT 201 tab.

**Lineage (diffed against the 19 Oct file).** T025 is the 19 Oct *above-ground stationary tank* sheet (SAT 201, Ballance, sodium hydroxide) converted for a *process container*. The tank-only rows 17.91(2)(b)(i) design, (ii) construction, (iii) installation, (vi) level indicators, (vii) lightning, (viii) separation, (ix) fire fighting, (x) marking and (xi) plans were removed. Subpart 8 rows 17.44, 17.45, 17.46 and r 2.4 labelling were added. The SWI references to the Thermoplastic Tanks SWI and the Pipelines SWI were removed. The Decision row was carried over unchanged (F-W2).

### 2.2 `Site plan checksheet.xlsx` (C4)

**Sheet 1: "Site plan assessment"** (35 rows × 5 cols)

- **Header**: "Site Plan Checklist - Hazardous Substances", "HSWHSR 2017 rr 10.26(4)(b), 12.8(5)(b), 12.34(5)(b), 13.34(5)(b) & r 17.80 | WorkSafe PS 2021". The PCBU is Gallagher (37 Subway Road, Pukekohe), dated 24 Sep 2026 (documentation review).
- **Summary row 6**: "Yes: 9 · No: 2 · N/A: 1 · 12 answered" (static text).
- **Columns: Regulation · Scope · Requirement · Compliance · Comments.** There is no item number, no "Records" column and no evidence column.
- The Scope column is colour-coded: purple = "HSL and SCC", green = legal boundary (both), orange = "HSL". The colour repeats the text and adds no meaning of its own.
- **Notes (row 23)**: "Stationary container system (r.17.80) items are excluded – this assessment covers the Chromic Acid Store hazardous substance location only (renewal of certificate 000303-81240a)."
- Footer: "**Tool by Comsol Limited** — A calculation and review aid only… No liability accepted."

**12 items:**

| T# | Reg (verbatim) | Scope | Requirement |
|---|---|---|---|
| T1 | 3(3) | HSL and SCC | PCBU name |
| T2 | 3(3) | HSL and SCC | Site address |
| T3 | 3(3) | HSL and SCC | Date and version number |
| T4 | 3(3) | HSL and SCC | Scale |
| T5 | 3(3) | HSL and SCC | North arrow |
| T6 | 3(3) | HSL and SCC | Legend/key |
| T7 | 17.80, 10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b) | HSL and SCC | Legal boundary of the site |
| T8 | 10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b) | HSL | Physical position of all hazardous substances' locations in relation to the site boundary |
| T9 | same | HSL | Hazardous areas delineated in accordance with AS/NZS 60079.10.1:2009 |
| T10 | same | HSL | Separation distances/controlled zones |
| T11 | same | HSL | (Class 6&8) all distances from the HSL to protected places, public places, and other HSLs within the boundary of the workplace |
| T12 | same | HSL | The PCBU with management or control of an HSL where class 5.2 substances are manufactured or used must ensure that it is separated from any other such HSL |

**Sheet 2: "Non compliance action register"**: Regulation · Corrective action · Responsible person · Target completion date · Status. It has 2 rows, both separation distances (T10, T11), naming "Location 3 Dry goods store".

### 2.3 `ERP Checksheet.xlsx` (C3, withdrawn: read only to confirm nothing is lost)

- **Sheet 1 "ERP Checksheet"**: columns Regulations (full regulation text) · Performance Standard based checklist · Are the Requirements Met · Notes · Evidence.
  - Rows 7–17 hold 11 rows: items numbered **2 to 10** in column B (5.7(2), 5.7(3)(a), (b), (c), (d), 5.7(4)(a), 5.7(4)(b) with no number, 5.8, 5.9, 5.10), plus an unnumbered 5.11 FENZ row.
  - Item 1 (5.6(1)) is missing and there is no 5.12 row.
- **Sheet 2 "Non compliances summary"**: 7 corrective actions for Gallagher, "Location 3 Dry goods store".
- **Against the portal**: General section 6 "Emergency response plans" already has **12 items** (5.6(1) to 5.12, `wks17-general.template.json` section 6). The column-B action text is the same Performance Standard wording.
- The ERP workbook adds nothing the portal lacks, except the full regulation text beside each item. **Nothing needs carrying over. The reversal costs nothing.**

---

## 3. The system today, per ask (with every reader)

### C1: pre-2006 stationary container systems

| Fact | Evidence |
|---|---|
| **No stationary container sheet set exists.** Sets: class_6_8, class_2_3, class_5_1, class_3_2_4, handler_6, cylinder_fern, cylinder_un | `packages/checksheets/data/sheet-sets.json` |
| SCS is listed as **planned**: "Stationary container systems: existing tanks, dispensers, process containers … SAT 201 received; its design, construction, fabricator and repair rows are excluded work (C8). Waiting on Q1…" | `sheet-sets.json:92` |
| Bryan **is authorised**: `scs-existing-tanks` (r 17.91(2), (2)(b)(iii), ≤ 60,000 L per tank), `scs-dispensers` (17.91(2)(m)), `scs-process-containers` (17.91(2)(e)). All three share exclusions: repair/alteration, design certification, fabricator certification, 17.91(2)(b)(i),(ii), vapourisers, burners, ship-to-tank lines | `authorisation.json:127,148,169` |
| A set opens jobs only when its `authorisation` resolves | `apps/server/src/scope.mjs` `setAuthorised` |
| SCS work today: only a **peer-review tick box on *location* jobs**, "Existing stationary container system — 17.91 report (needs peer review)" | `apps/mobile/lib/screens/jobs_board.dart:201-203, 415-427`; `apps/server/src/app.mjs:605-608`; `sync/apply.mjs:531`; `peer-review.mjs:1-13` |
| Job kinds are `location`, `handler` and `cylinder` only. Non-location kinds use the form certificate (`meta.sheet.certificate`) | `app.mjs:47-52` (`kindFor`, `templatesForClass`); `app.mjs:1084` |
| Earlier decisions: SAT 201 design/construction/fabricator/repair rows go to `notInScope` (B4), and SAT 201 was "not extracted yet" | `docs/20261019/CHANGE_GRAPH.md:76,132`; `packages/checksheets/data/CHOICES.md:99`; `docs/20261019/PHASE1_CONTRACT.md:63` |
| Template schema: an item has only ordinal, number, regulationRefs, regulationRaw, guidanceUrl, action, records, evidenceRequired (`additionalProperties: false`). It has **no "SWI Requirements" field and no "HSL or SCC" scope field**. `records` is required | `packages/checksheets/schema/checksheet.schema.json:85-105` |
| The app's sheet view shows up to 5 workbook columns plus Evidence | `apps/mobile/lib/screens/sheet_view.dart:468-480` |
| Related prior work (fact): sibling `wilson_process_containers` holds a **regulation-derived, 56-item** process-container sheet (S 7 screening, A 27 all process containers, B 15 pre-2006, C 7 certification), Rev 1 draft, not reviewed by Bryan. It also emits a platform-schema template. Its own questions Q1–Q5 to Bryan are open | `wilson_process_containers/docs/20261020/CHANGE_GRAPH.md`; `packages/checksheets/data/scs-process-containers.source.json` |

**Readers a new SCS set would touch:**

- `sheet-sets.json`: new set, new `kind` (or reuse of the form-kind pattern with `units` = containers).
- `authorisation.json`: already present.
- Generator `tools/generate.mjs`: TS, Dart and SQL output, plus verify.
- `seed-templates.sql`: through `migrate()`.
- `checksheets.g.dart`: `kSheetSets`, `kTemplatesByCode`.
- New Job dialog (`jobs_board.dart`): kind and subject block.
- Subject/units editor (`widgets/subject_editor.dart`).
- `checksheet_screen.dart` / `sheet_view.dart` / `item_screen.dart`: columns.
- `checksheet-pdf.mjs`: column headings per kind, site block vs subject block.
- Certificate renderer: r 17.97 content (`render-form-certificate.mjs`).
- `openRequirements` label: `'General'` vs `'Class sheet'` (`app.mjs:861-878`).
- Issuance guard message (`003_guards_and_events.sql:92-104`).
- Peer-review flag.
- NCR (`ncr-pdf.mjs`) and ZIP (`bundle.mjs`): data-driven, so they follow the pinned data.
- Tests: `api.e2e.test.mjs:65` (`templateItems === 182`), `scope.test.mjs:216`, `widget_test.dart:30`, `apps/mobile/test/fake_server.dart:354-361` (sheet-set fixtures).

### C4/C5: Site plan

| Fact | Evidence |
|---|---|
| Site plan is **section 8 "Site Plan" of `wks17-general`** (revision 4), shared by all four location sets. It has **2 items** | `wks17-general.template.json:1169-1220`; `sheet-sets.json` (every location set lists `wks17-general`) |
| 8.1 action: "Verify that the site plan— (a) is of the relevant place and is specific to that place; and (b) is accurate and includes all prescribed information". Records: "(a) the dimensions in relation to the site boundary: (b) a north point accurately orientated: (c) hazardous substance locations: (d) hazardous areas: (e) separation distances from protected places and public places, if prescribed: (f) relevant controlled zone distances" | same |
| 8.2 action: "Verify that the site plan has sufficient detail to determine its purpose". Records: "(a) the scale … (b) where relevant, elevation drawings: (c) where relevant, a legend or key …: (d) if relevant … separate drawings" | same |
| Regulation per class (`regulationRefsByClass`): class_6_8 → 13.34(5)(b); class_2_3 → 10.26(4)(b); **class_5_1 → 13.34(5)(b)**; class_3_2_4 → 10.26(4)(b) | `wks17-general.template.json:1187, 1211` |
| The ERP item 6.6 (5.7(3)(d)) also checks a site plan. It does not change (C3 withdrawn) | section 6 item 6 |
| No per-class *applicability* of an item exists, only a per-class regulation overlay. Choices exclude whole sections, never single items | `scope.mjs` `excludedSections`; schema |

**Revision handling: how a template change reaches live jobs (the core risk).**

1. Seed: each template is inserted by content hash. A changed template becomes **revision n+1 `current`**, and the old row is set to `superseded` (old rows are kept) (`packages/checksheets/generated/seed-templates.sql:1279-1290`, and the same pattern for every code). This runs through `migrate()` on deploy.
2. `inspection.open` pins the job's inspection to the template rows of the named codes that are `current`/`draft` at that moment (`apps/server/src/sync/apply.mjs:70-91`). Exclusions are resolved against the pinned sections (`apply.mjs:93-111`).
3. Server readers that **respect the pin**:
   - the PDF (`export/checksheet-pdf.mjs:121-131`: templates, sections and items through `inspection_template`);
   - the jobs board `item_total` (`app.mjs:546-550`);
   - `itemsInScope` in the job payload (`app.mjs:831`).
   - The job payload also carries `template_codes`, but **codes only, not revisions** (`app.mjs:712-721`).
4. **The app does not respect the pin.** It renders sheets from the compiled Dart, which holds **one revision per code**: `templatesFor(classKey)` → `kTemplatesByCode[code]` (`apps/mobile/lib/bootstrap.dart:200-209`). It also sends `templateCodes` from the compiled set at open (`sync_service.dart:121`, `models/inspection.dart:270`). It ignores the payload's `template_codes`.
5. **`resolveItemId` falls back to the current revision when the pinned revision lacks the ordinal** (`apply.mjs:37-50`: `AND (p.inspection_id IS NOT NULL OR t.status IN ('current','draft')) ORDER BY pinned DESC, revision DESC`).
   - A finding on an item that exists only in rev 5 (say 8.3) on a job pinned to rev 4 is **accepted and lands on the rev 5 item**.
   - The PDF (pinned) never prints it.
   - The board counts it under "assessed" (from `finding`) but not in `item_total` (from the pin).
   - The issuance guard counts it if it is pending.
   - This splits one inspection across two revisions, the same failure the pin was introduced to stop (comment `apply.mjs:23-29`; `test/revision-pin.test.mjs` covers only *changed text at the same ordinal*, not *added ordinals*).
6. The same applies to a **new template code** ("separate tab"). Old jobs have no pin for it, the app would still show it (compiled set), and findings would resolve to its current revision with the same split.
7. Earlier general revisions 2→3→4 changed **text/references only, never item counts** (`docs/20261019/CHANGE_GRAPH.md:223,239`). This would be the first change that adds items to a template used by live jobs.

**Readers of a Site Plan change:**

- `wks17-general.template.json` (rev 5), and through it seed SQL, TS and Dart.
- `migrate()` on live Neon (adds a rev 5 row; rev 4 superseded, kept).
- App sheet/item screens.
- PDF (`checksheet-pdf.mjs`, regulation through `regulationForClass`).
- NCR / "requirements not met" lines (`openRequirements` labels "General 8.x").
- Evidence file names ("Item 8.x - n - name", `export/naming.mjs`).
- ZIP (`bundle.mjs`).
- Issuance check (pending count).
- Jobs board progress.
- `scripts/e2e-replay.mjs:519` (condition text citing 13.34(5)(b)).
- Tests: `api.e2e.test.mjs:65` (182), `scope.test.mjs:216` (36), `widget_test.dart:30` (36), `export.test.mjs:134,191` (section 8 used as the "not chosen" band), `README.md` verification table (182 items, 36 items), `CHOICES.md`.

### C3: ERP (withdrawn)

The portal stays as it is: General section 6, 12 items. No reader is touched.

---

## 4. Diff: Tatenda's Site plan sheet vs the portal Site Plan section

| Tatenda | Portal today | Verdict |
|---|---|---|
| T1 PCBU name (3(3)) | — (job carries the PCBU, but the *plan* showing it is not checked) | **New** |
| T2 Site address (3(3)) | — | **New** |
| T3 Date and version number (3(3)) | — | **New** |
| T4 Scale | 8.2 records (a) "the scale that enables the plan to meet its purpose" | Covered, now its own item |
| T5 North arrow | 8.1 records (b) "a north point accurately orientated" | Covered, now its own item |
| T6 Legend/key | 8.2 records (c) "where relevant, a legend or key…" | Covered, now its own item |
| T7 Legal boundary of the site | 8.1 records (a) "the dimensions in relation to the site boundary" | Covered, now its own item |
| T8 Physical position of all HSLs vs site boundary | 8.1 records (c) "hazardous substance locations" | Covered, now its own item |
| T9 Hazardous areas per AS/NZS 60079.10.1:2009 | 8.1 records (d) "hazardous areas" | Covered. Tatenda adds the standard. Applies only to classes 2, 3, 4 (r 10.26(4)(b)(ii)) |
| T10 Separation distances/controlled zones | 8.1 records (e) separation distances, (f) controlled zone distances | Covered, now its own item |
| T11 (Class 6&8) distances to protected places, public places, other HSLs | 8.1 records (e) "separation distances from protected places and public places, if prescribed" | Covered in part. Tatenda adds **"other HSLs within the workplace"**, which is the exact wording of r 13.34(5)(b)(ii) |
| T12 Class 5.2 separation (r 12.36(2)) | — | **New, and outside Bryan's authorisation** (no 5.2 location entry in `authorisation.json`) |
| — | 8.1 action (a) "is of the relevant place and is specific to that place", (b) "is accurate and includes all prescribed information" | **Dropped by Tatenda** (implied only by her 3(3) rows) |
| — | 8.2 records (b) "where relevant, elevation drawings" | **Dropped by Tatenda** |
| — | 8.2 records (d) "separate drawings … if the scale and complexity of the workplace so demand" | **Dropped by Tatenda** |
| Scope column (HSL / SCC) | none | No field for it in the schema |
| r 17.80 (a)–(h) rows | none | Tatenda excludes these from the *location* sheet on purpose (her note, row 23). They belong to the SCS sheet ("SCC Site Plans" tab in §2.1) |
| Compliance Yes/No/N/A, Comments | `finding.status` compliant / non_compliant / not_applicable, comment, N/A reason | Same model |
| NC action register tab | NCR PDF (`/api/jobs/:id/non-compliance.pdf`, snags of 17 Nov) | Already exists |

**Net:**

- 5 portal sub-points become their own items: T4–T8 and T10.
- T9 and T11 refine existing sub-points.
- 3 items are wholly new: T1–T3.
- 1 item is outside scope: T12.
- 3 portal points would be lost if the portal items were *replaced* rather than kept: specific/accurate, elevation drawings, separate drawings.

---

## 5. Findings nobody asked about

### In the workbooks

| # | Finding | Evidence |
|---|---|---|
| **F-W1** | **The "pre-2006" sheet has no pre-2006 content.** Its only pre-2006 mention is the TNK field ("Pre 2006 Tank no TNK number"). It cites no Schedule 1 cl 41–50 (existing systems: compliance plan, SWI pathway, cl 45 certificate gate). It does not cite the *Management of Pre-2006 Stationary Container Systems up to 60,000 L SWI 2017* (SWI-17). The "Reference SWI" cell names the **2018 Validity Periods SWI**, yet no item uses it (no validity item). The sibling sheet's Part B covers exactly this gap (15 items) | T025 E24, F24; sibling `CHANGE_GRAPH.md` §2 |
| **F-W2** | **The Decision row was carried over from another job**: "Refused … SAT 201 … 50_percent_Sodium_Hydroxide" on a Moxidectin process container (T025) | T025 A53 vs 19 Oct A55 |
| **F-W3** | **Independence note in the example.** H45 reads: "this mock assessment was completed as part of my engineering duties at this plant … the independent engineer referred to in the report is myself." The F45 comment relies on that "independent engineer". The sheet is a **mock assessment on a live client (Argenta)**. It must not be imported as an Argenta record, and its comments are not evidence | T025 H45, F45 |
| **F-W4** | 4 threaded comments show the example is unfinished: F30 "Need more information to finalise this" / reply "this tank has provision for heating, are we sure temp does not exceed 40"; F32 "I think it operates above ambient temp"; F35 "TBC"; F48 "Need images for this confirmation" | `xl/threadedComments/threadedComment1.xml` |
| **F-W5** | **Wrong sub-paragraph in the filled example.** F29 certifies under "17.90(2)(b)(ii)", which is a process container holding a **gas** > 250 L. A 10,000 L liquid is **17.90(2)(b)(iii)** (> 1,000 L) | regs r 17.90(2)(b) |
| **F-W6** | **Tank-only clauses on a process container.** Items 8 and 9 cite 17.91(2)(b)(iv),(v), which apply "if the system includes a stationary tank". Item 17 (17.78(2)(b)) is for pipework connected to an above-ground stationary **tank**. Item 18 (17.75) is "Valve for stationary tank". For a process-container-only system these are N/A or need a process-container basis (17.4(1)(b) pressure; 17.87 equipment) | regs r 17.91(2)(b), 17.75, 17.78 |
| **F-W7** | **Missing 17.91(2) tests.** (i)(iii) transfer-point pipework (17.74); (k) records specified in 17.80 (17.80(2) "records that describe how the system complies" is absent even from the site-plan tab); (l) repairs/alterations comply with subpart 16; 17.88 process container maintenance; 17.89 invalidity; 17.43 fire-resistant material (only for 2.1.1/3.1, so N/A for a class 6/8 title, but the title limits the sheet to 6/8 without saying so) | regs r 17.91(2); sheet rows 29–48 |
| **F-W8** | **Regulation-cell typos and odd references**: "7.99 (4)" for 17.99(4); "17.91c" for 17.91(2)(c); "17.4 (b)" (no subclause) for pressure management; "17.72c"/"17.72d" (sub-clause unclear; likely 17.72(3)(c)/(d), to confirm against the regulation text); "2.4" is fine (r 2.4) | T025 A36, A43, A45, A46 |
| **F-W9** | Text typos (instance data, not template): "Staineless", "of of", "subseequently", "hermisphere", "requiremnents", "Commments" (in the column header itself, R27 F27: template text) | T025 B17, B25, C10, F27 |
| **F-W10** | **Merged cells that carry structure**: F36:F37 and G36:G37 (one answer and one image for two items: pressure and emergency pressure management); E56:E60 / F56:G59 (scope block); G1:G24 (Evidence Portfolio header). An extractor must split F36:F37 into two findings or record item 9 as sharing item 8's answer | merges list |
| **F-W11** | The "SWI Requirements" column (E) is a template column with almost no content (3 cells). It has no equivalent in the portal schema | T025 E27 |
| **F-W12** | **Site plan regulation column cites all four Parts on every row.** "Hazardous areas" (T9) applies only to classes 2/3/4 (r 10.26(4)(b)(ii)). T11 is r 13.34(5)(b)(ii) only. T12 is r 12.36(2), not 10.26/12.8/12.34/13.34. T7 also cites 17.80, although the sheet excludes 17.80 | regs r 10.26(4)(b), 12.8(5)(b), 12.34(5)(b), 13.34(5)(b), 12.36(2) |
| **F-W13** | **r 3(3) does not prescribe PCBU name, address, date/version, north arrow or legend.** It requires a plan that is accurate and drawn to scale enough "to identify actual distances and other relevant dimensions". T1–T3, T5 and T6 are good practice cited to a clause that does not list them, so whether a "No" on them is a non-compliance is a certifier call | regs r 3(3) |
| **F-W14** | Third-party branding: "Tool by Comsol Limited … A calculation and review aid only … No liability accepted." It should not be carried into the portal or the PDF | Site plan A25:A26 |
| **F-W15** | Inconsistent location names in the same file: notes say "Chromic Acid Store", the NC register says "Location 3 Dry goods store" (the ERP file says the same). The NC register also cites "seperation", "withing" | Site plan A23 vs NCR A5 |
| **F-W16** | The ERP sheet numbers items 2–10 (no item 1), splits 5.7(4)(b) unnumbered, and has no 5.12. The portal's 12-item ERP section is already the more complete one | ERP B7–B17 |
| **F-W17** | **Client data in all three attachments.** Argenta (live client), Gallagher, NZBN, phone numbers, addresses, signature images. Precedent: "The filled-in Argenta instance was left out of the repo (client contact details)". Template extraction should keep the template only. `docs/20261117/` already holds the raw files; check whether that folder is committed or ignored before any commit | `docs/20261019/CHANGE_GRAPH.md:239` |

### In the system

| # | Finding | Evidence |
|---|---|---|
| **F-S1** | **The revision pin leaks for added items.** `resolveItemId` falls back to the current revision when the pinned revision lacks the ordinal, so a finding on a new item lands outside the pinned revision. It is then invisible in the PDF, counted on the board, and splits the inspection. Today no template has added items under a live job, so this is latent. Both options for C4 (new items or new tab) would trigger it | `apply.mjs:37-50`; `checksheet-pdf.mjs:121-131`; `app.mjs:546-555` |
| **F-S2** | **The app renders the compiled latest revision, not the job's pinned revision.** An in-progress job would show new items and new text the server and PDF do not hold for it | `bootstrap.dart:200-209`; `checksheets.g.dart` holds one `revision` per code (e.g. `kWks17General` revision 4 at line 2354) |
| **F-S3** | **class_5_1 Site Plan cites 13.34(5)(b) (class 6/8). The 5.1.1/5.1.2 site plan duty is 12.8(5)(b)** (Tatenda's sheet cites it). The same mapping should be checked on other class_5_1 overlays | `wks17-general.template.json:1187, 1211`; regs r 12.8(5)(b) |
| **F-S4** | The issuance guard's pending-item message hard-codes "**reg 13.39**" for every job kind (handler, cylinder, and any future SCS job) | `packages/db/migrations/003_guards_and_events.sql:100-103` |
| **F-S5** | `openRequirements` labels any non-general template "Class sheet", so an SCS sheet's NC lines would read "Class sheet 2.3 …" | `app.mjs:874-877` |
| **F-S6** | The schema has no place for the SCS sheet's "SWI Requirements" column, the site-plan "HSL/SCC" scope, or a container identity block other than `subjectBlock`/`unitBlock` (form kinds) | `checksheet.schema.json:85-105` |
| **F-S7** | `sheet-sets.json` "planned" points SCS at `scs-existing-tanks` only. T025 is a process container (`scs-process-containers`, 17.91(2)(e)) | `sheet-sets.json:92` |
| **F-S8** | Sibling F6 (fact, not verified here): `wilson_NewZealand/reference/worksafe-guides/Compliance-Certifier-Authorisation-Guide.md` reportedly says SCS "NOT authorised", which contradicts `authorisation.json` | sibling `CHANGE_GRAPH.md` §3 F6 |

### Tatenda's T025 vs the sibling regulation-derived sheet

| Topic | Tatenda T025 (18 + 15 site-plan) | Sibling (56) |
|---|---|---|
| 17.90 certificate required | item 1 | S-04 |
| 17.91(2)(a), 17.3/17.4 P/T/stresses/environment/materials | items 2–7 | A-01–A-03 |
| Pressure / emergency pressure | items 8–9 (tank clauses) | not separate (17.4) |
| Subpart 8: 17.43 / 17.44 / 17.45 / 17.46 | — / 10 / 11 / 13 | A-04 / A-06–A-07 / A-08 / A-09 |
| r 2.4 labelling | 12 | A-20 |
| Secondary containment 17.99–17.101 | 14 (one item) | A-16–A-19 |
| Pipework 17.72, 17.87; valves 17.75; markings 17.78 | 15–18 | A-10–A-15 |
| 17.80 plan + records, 17.81 | site-plan tab: 17.80(1)(a)–(h) only | A-24 (plan + records) |
| 17.88 / 17.89 repair, invalidity | — | A-21–A-23 |
| Hazardous area, SDS, inventory, HSL cert | — | A-25–A-27 (cross-checks) |
| Pre-2006: Sch 1 cl 41–50, SWI-17 gate and compounds | **—** | B-01–B-15 |
| Validity (SWI-18), r 17.97 content, WorkSafe notice, refusal | — | C-01–C-07 |
| Part 17 exclusions (17.1(2)), system boundary, authorisation check | — (scope of authorisation block at the foot) | S-01–S-03, S-05–S-07 |
| Format | Bryan's layout: Reg / Requirement / SWI / Comments / Evidence, tank identity block, declaration, scope, signatures | Status C/NC/N/A/NV, observations, CA register; not in Bryan's layout |

Tatenda's sheet is in Bryan's own format and his process. The sibling sheet covers more of the law, including everything that makes a system "pre-2006". Neither alone fully matches the words "pre-2006 stationary container systems".

---

## 6. The change graph

| Ask | Today | Change | Size | Waits on |
|---|---|---|---|---|
| C3 ERP | General §6, 12 items | **None** (reversed 5 Nov) | — | — |
| Prerequisite P1 (from F-S1, F-S2) | App shows compiled latest revision; server falls back to current for un-pinned ordinals/codes | Server: when the inspection has a pin for the code, reject a finding whose ordinal is not in the pinned revision (client error with reason). Payload: pinned code **and revision**. App: render only the pinned templates and revisions (keep superseded revisions in the generated Dart, or fetch by revision from `/api/templates/:code?revision=`). Tests: an added-ordinal case in `revision-pin.test.mjs`; a widget test showing an old job keeps its items | M | nothing (safe now) |
| C4/C5 Site plan | General §8, 2 items, per-class regulation | `wks17-general` **rev 5**: keep 8.1/8.2 unchanged, append T1–T11 as 8.3+ (or a replacement, per Q6). Per-class regulation through `regulationRefsByClass`. Class-specific rows answered N/A with a reason. Drop T12. Fix the class_5_1 regulation (F-S3). Regenerate; update the count tests (182 → n, 36 → n) | S–M | P1, Q6–Q10 |
| C1 SCS sheet | none; planned; peer-review tick box on location jobs | New sheet set (kind `scs`, or form-kind with containers as units). Template from T025 (18 items, 3 sections) + "SCC Site Plans" as a section (7 + 8 items). Container identity block. r 17.97 certificate. Authorisation `scs-process-containers` (and `scs-existing-tanks` if tanks join). Exclusions as `notInScope`. PDF columns per kind. Label fix (F-S5), guard message (F-S4). Possibly the sibling Part B (pre-2006) | L | P1 is not strictly needed (a new set has no live jobs), Q1–Q5 |
| Hygiene | — | `sheet-sets.json` planned entry → process containers; F-S4 message per kind | S | — |

```mermaid
graph LR
  subgraph Request
    C1[C1 pre-2006 SCS sheet]
    C3[C3 ERP - withdrawn 5 Nov]
    C4[C4 Site plan more detail]
    C5[C5 tab or incorporate]
  end
  subgraph Workbooks
    W1[T025 sheet: 18 items + SCC Site Plans 15]
    W2[Site plan sheet: 12 items]
    W3[ERP sheet: 11 rows]
  end
  C1 --> W1
  C4 --> W2
  C3 -.-> W3
  W3 -.->|nothing new| ERP[General s6 ERP - unchanged]

  W2 --> GEN[wks17-general rev 5 - s8 Site Plan]
  C5 --> GEN
  GEN --> SEED[seed-templates.sql / migrate on live Neon]
  GEN --> DART[checksheets.g.dart]
  GEN --> TS[checksheets.ts]
  SEED --> PIN[inspection_template pin]
  PIN --> PDF[checksheet-pdf]
  PIN --> BOARD[jobs board item_total]
  PIN --> RESOLVE[resolveItemId - F-S1 fallback leak]
  DART --> APP[app sheet/item screens - F-S2 latest only]
  APP --> RESOLVE
  RESOLVE --> FIND[finding]
  FIND --> NCR[NCR PDF / requirements not met]
  FIND --> ISS[issuance check]
  FIND --> ZIP[ZIP bundle / evidence names Item 8.x]
  P1[P1 pin-aware app + strict resolve] --> APP
  P1 --> RESOLVE
  P1 -->|must land first| GEN

  W1 --> SCS[new SCS sheet set + template]
  SIB[sibling scs-process-containers 56 items] -.->|compare, Q1| SCS
  AUTH[authorisation.json scs-process-containers] --> SCS
  SCS --> SETS[sheet-sets.json]
  SCS --> NEWJOB[New Job dialog: kind, container block]
  SCS --> CERT[r 17.97 certificate]
  SCS --> PDF
  SCS --> PEER[peer review flag Q5-20Oct]
  SCS --> TESTS[count tests 182/36, fixtures]
  GEN --> TESTS
  LIVE[(live jobs: Argenta, Fluidex, GSF Fresh, Poulter, Abecca)] --> PIN
```

---

## 7. Decisions (mine to make, each reversible)

| # | Decision | Why | How to reverse |
|---|---|---|---|
| **B1** | **ERP: no change.** Record the 5 Nov WhatsApp reversal; keep the ERP workbook as read-only reference | Tatenda withdrew it. Her sheet is a subset of the portal's 12 items anyway (§2.3) | If she re-asks, compare item by item; the only addition would be showing full regulation text |
| **B2** | **Site plan goes into the existing General "Site Plan" section (rev 5), not a new tab** | Site plan is a per-location duty (10.26(4)(b) / 12.8(5)(b) / 13.34(5)(b)) that already has a per-class regulation overlay there. A new tab is a new template code with the same pinning problem (F-S1) plus a new place to look. Tatenda left it to us | Move section 8 into its own template code and mark it `notInScope` in the general template for new jobs |
| **B3** | **Keep 8.1 and 8.2 at their ordinals with unchanged text, and append Tatenda's items as 8.3 onwards** (pending Q6) | Existing findings, evidence names ("Item 8.1 - …") and NCR lines stay valid. Tatenda's sheet drops three points the portal checks today (specific/accurate, elevation drawings, separate drawings) | A later revision can replace 8.1/8.2. Old jobs stay pinned |
| **B4** | **Jobs in progress stay on the revision they opened with; only new inspections get rev 5.** Before rev 5 ships, build P1 (strict pin in `resolveItemId`, app renders the pinned revision) | That is the system's own rule (`apply.mjs:23-29`), and live jobs belong to real clients. Without P1, adding items silently splits live inspections (F-S1, F-S2) | Per job, on the owner's word, a job could be re-opened on rev 5 (needs a re-pin event, not raw SQL) |
| **B5** | Class-specific rows (T9 hazardous areas → classes 2/3/4; T11 distances to other HSLs → class 6/8; controlled zones → 2/3/4/5.1) are **items the certifier marks N/A with a reason** where they do not apply. Regulation shown per class | No per-item applicability exists today (choices exclude whole sections). N/A with reason is already the model, and Tatenda's own sheet uses N/A | Add a per-class `appliesTo` on items later and auto-exclude |
| **B6** | **Drop T12 (class 5.2 separation)** | Bryan holds no class 5.2 location authorisation (`authorisation.json`). Assessing it would be outside scope (r 6.22(1)) | Add it as an item if a 5.2 authorisation appears (Q9) |
| **B7** | **Correct the class_5_1 site-plan regulation to 12.8(5)(b)** in the same rev 5, logged in `source.corrections` with the reason | It is a wrong citation on the printed sheet (F-S3). It costs nothing extra because rev 5 is being cut anyway | Revert the overlay |
| **B8** | Use **regulation citations from the regulations, not the workbook's blanket list** (e.g. T9 → 10.26(4)(b)(ii); T11 → 13.34(5)(b)(ii); T1–T6 → 3(3)), each with provenance | F-W12. Same convention as earlier extractions (corrections with provenance) | Put the verbatim cell back in `regulationRaw` (it is kept anyway) |
| **B9** | The SCS sheet becomes a **new sheet set**, extracted from Tatenda's T025 template layer only (no Argenta values, no mock comments, no signature images). The "SCC Site Plans" tab becomes a section of that template. It is **not offered to jobs until Q1–Q5 are answered** | F-W1–F-W3, F-W17. A mock with an independence note on a live client is not a record | Delete the set from `sheet-sets.json` (templates stay inert) |
| **B10** | **Typos in template text are corrected at extraction with provenance** (Commments → Comments, 7.99 → 17.99, 17.91c → 17.91(2)(c)). Instance text is not imported | Existing convention (`source.corrections`) | Revert per correction |
| **B11** | No portal page or PDF carries the "Tool by Comsol Limited" footer or the disclaimer | Third-party branding (F-W14) | — |

---

## 8. Questions only the client can answer

Plain language. Each says what the portal does today.

1. **Is the T025 sheet meant for all pre-2006 systems?** It is a process-container sheet with no pre-2006-specific checks (compliance plan, pre-2006 Safe Work Instrument). Should we add the pre-2006 checks Bryan received on 20 Oct, or use T025 as it is? (Today: no stationary container sheet in the portal.)
2. **Process containers only, or stationary tanks too?** One sheet with tank rows switched on at job start, or separate sheets? (Today: the 19 Oct SAT 201 tank sheet and this T025 sheet differ by about 13 rows.)
3. **One job per container, or one job for several containers on a site?** (Today: a job has one subject; cylinder jobs can list several batches.)
4. **Should every stationary container job need Bryan's peer reviewer before the certificate issues?** (Today: a tick box "Existing stationary container system — 17.91 report (needs peer review)" on location jobs, off by default.)
5. **What should the stationary container certificate look like?** For example container ID, capacity, substances, design code and year of manufacture (r 17.97). (Today: the portal prints only location, handler and cylinder certificates.)
6. **Site plan: add your 12 checks after the 2 we have, or replace the 2?** (Today: 2 items, 8.1 "specific and accurate" and 8.2 "sufficient detail", whose notes already list scale, north point, legend, boundary, locations, hazardous areas, distances and controlled zones.)
7. **Your sheet leaves out "elevation drawings" and "separate drawings for complex sites", both in today's 8.2. Keep them?** (Today: they are checked.)
8. **If the plan lacks the PCBU name, address, date/version, north arrow or legend, is that a non-compliance (no full certificate) or a comment only?** (Today: these are part of one item, and a "No" on that item is a non-compliance.)
9. **The class 5.2 row: Bryan is not authorised for class 5.2 locations. Shall we leave it out?** (Today: there is no 5.2 item.)
10. **Jobs already under way (Argenta, Fluidex, GSF Fresh, Poulter, Abecca): keep their current Site Plan items, or switch them to the new ones?** (Today: a job keeps the sheet version it started with. We recommend keeping that.)
11. **"Across all locations": all four location types (classes 6/8, 2/3.1, 5.1, 3.2/4)?** (Today: one Site Plan section is shared by all four.)
12. **The T025 example says the "independent engineer" is the author, and its decision refers to the sodium hydroxide tank. Please confirm it is only a template and nothing from it should be recorded against Argenta.** (Today: nothing from it is in the portal.)

---

## 9. Phases

**Phase 0: safe to build now (no answers needed; tests first; nothing deployed without the owner's word)**

- P1: the strict pin. `resolveItemId` refuses an ordinal or code outside the inspection's pin, with a clause. The job payload carries pinned code + revision. The app renders the pinned revisions. Write the red tests first:
  - `revision-pin.test.mjs`: added-ordinal case, and new-code case;
  - Flutter widget test: an old job shows its own items.
- Prove nothing else moved:
  - the full server suite and `flutter test`;
  - `npm run verify` on the checksheets;
  - item counts unchanged (182 / 36).
- Hygiene: `sheet-sets.json` planned SCS entry names process containers (`scs-process-containers`); per-kind wording of the pending-items guard message (F-S4) and of the "Class sheet" label (F-S5).
- Extract T025 + "SCC Site Plans" into a **draft** template in a scratch folder (template layer only; corrections logged). Write a side-by-side with the sibling sheet for Bryan. Not seeded, not in any set.

**Phase 1: after Q6–Q11 (and P1 merged)**

- `wks17-general` rev 5: Site Plan per B3/B5–B8 and the answers; class_5_1 citation fix; regenerate TS/Dart/SQL; update count tests and README/CHOICES.
- Prove live jobs keep rev 4: replay one with `e2e-replay.mjs` against a local PGlite seeded with the previous seed; check PDF, board and issuance.
- Deploy only on the owner's word. `migrate()` adds rev 5 to live Neon. This is additive: rev 4 is superseded and kept, and no existing row changes except its `status`/`superseded_by`.

**Phase 2: after Q1–Q5 (and Q12)**

- SCS sheet set: final template (T025 ± sibling Part B), container identity block, kind, New Job flow, r 17.97 certificate, PDF columns, peer-review default, authorisation link, `notInScope` exclusions, tests (new set opens only when authorised; exclusions never assessed; certificate fields).
- Deploy only on the owner's word.

**Live-data note.** Nothing here needs raw SQL or a write to live data. The only live effect is the additive seed on deploy (new template revision rows, old revisions marked superseded). Forward: deploy. Rollback: redeploy the previous build; the extra template rows stay inert because no inspection pins them. Blast radius: new inspections only, provided P1 is in place.
