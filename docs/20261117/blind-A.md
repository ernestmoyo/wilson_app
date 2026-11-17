# Blind analysis A — Tatenda's check sheets of 5 Nov 2026 (graph approach, steps 1–5)

Analyst A, 17 Nov 2026. Read-only: nothing built, nothing deployed, no git writes, live data and `.env.local` not touched.
Workbooks read with `exceljs` (repo `node_modules`), every sheet, every non-empty cell, fills, font colours, merges, notes, images, hidden rows/cols (none), data validation (none), conditional formats (none).

---

## 1. The asks

| # | Ask (client's words) | Status |
|---|---|---|
| **C1** | "I have attached a checksheet for pre-2006 stationary container systems. Could you please make provision for this within the relevant section of our portal?" | Open |
| **C2** | "I have also attached … Site Plan checksheets for use across all locations … the … Site Plan sections would benefit from more detail. I recommend updating the existing checklists with these more comprehensive versions." | Open |
| **C3** | "These could either be added as separate ERP and Site Plan tabs for each location or incorporated into the existing checksheets, depending on what works best within the portal." | Open — a choice left to us (form of C2) |
| **C4** | Same ask as C2 for the **ERP** sheet ("ERP … checksheets for use across all locations … would benefit from more detail"). | **Withdrawn.** WhatsApp, 5 Nov evening: *"Sorry, ERP does not need to be adjusted. Just the site plan only."* ERP sheet read anyway (§2.3) to confirm nothing in it is needed. |

Nothing in the request touches the jobs board, roles, evidence or certificates directly; everything is check-sheet content plus where it shows.

---

## 2. Inventory of the attachments

### 2.1 `Site plan checksheet.xlsx` (2 sheets; last saved 29 Sep 2026 by "Administrator")

It is a **filled instance** (Gallagher, 37 Subway Road Pukekohe, documentation review 24 Sep 2026), not a blank template.

**Sheet "Site plan assessment"** — 5 columns, 9 merges (A1:E1 … A5:E5, A22:E22, A23:E23, A25:E25, A26:E26).

| Row | Content |
|---|---|
| 1 | Title "Site Plan Checklist - Hazardous Substances" (white on teal FF2B7A8A) |
| 2 | "HSWHSR 2017 rr 10.26(4)(b), 12.8(5)(b), 12.34(5)(b), 13.34(5)(b) & r 17.80 \| WorkSafe PS 2021" |
| 3–5 | PCBU Name / Site Address / Date (instance data) |
| 6 | Summary: Yes 9 · No 2 · N/A 1 · "12 answered" (static strings, not formulas) |
| 8 | Column headers: **Regulation · Scope · Requirement · Compliance · Comments** |
| 9–20 | **12 items** (below) |
| 22–23 | Notes: "Stationary container system (r.17.80) items are excluded - this assessment covers the Chromic Acid Store hazardous substance location only (renewal of certificate 000303-81240a)." |
| 25–26 | "Tool by Comsol Limited" / "A calculation and review aid only … No liability accepted." |

Scope column is colour-coded: "HSL and SCC" lilac (FFF1E6F6) rows 9–14, row 15 theme fill; "HSL" peach (FFFDEBD6) rows 16–20. Compliance cells: green font (FF276738) Yes, theme-7 fill No, grey N/A.

| T# | Row | Regulation | Scope | Requirement | Gallagher answer |
|---|---|---|---|---|---|
| T1 | 9 | 3(3) | HSL and SCC | PCBU name | Yes |
| T2 | 10 | 3(3) | HSL and SCC | Site address | Yes |
| T3 | 11 | 3(3) | HSL and SCC | Date and version number | Yes |
| T4 | 12 | 3(3) | HSL and SCC | Scale | Yes |
| T5 | 13 | 3(3) | HSL and SCC | North arrow | Yes |
| T6 | 14 | 3(3) | HSL and SCC | Legend/key | Yes |
| T7 | 15 | 17.80, 10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b) | HSL and SCC | Legal boundary of the site | Yes |
| T8 | 16 | 10.26(4)(b) 12.8(5)(b) 12.34(5)(b) 13.34(5)(b) | HSL | Physical position of all hazardous substances' locations in relation to the site boundary | Yes |
| T9 | 17 | same | HSL | Hazardous areas delineated in accordance with AS/NZS 60079.10.1:2009 | Yes |
| T10 | 18 | same | HSL | Separation distances/controlled zones | No — "shows outline of controlled zones but … not the distances" |
| T11 | 19 | same | HSL | (Class 6&8) all distances from the HSL to protected places, public places, and other HSLs within the boundary of the workplace | No |
| T12 | 20 | same | HSL | The PCBU with management or control of a HSL where class 5.2 substances are manufactured or used must ensure that it is separated from any other such HSL | N/A |

**Sheet "Non compliance action register"** — headers row 6: Regulation · Corrective action · Responsible person · Target completion date · Status; 2 rows (7–8, both "PCBU", no dates, no status). Row 5 says "Hazardous Substance Location: Location 3 Dry goods store" (the note on sheet 1 says Chromic Acid Store — see F7). The row 8 corrective action works out separation distances (6.1A 550 kg → 10 m/5 m; 8.2B 1,600 kg → 5 m/3 m).

### 2.2 `Checksheet Stationary Container Systems T025 - SAT 201.xlsx` (2 sheets; created by "BWilson (Bryan)" 19 Aug 2022, last saved 28 Oct 2026 by "Anonymous")

Also a **filled instance**: Argenta Manufacturing Limited (a live client), tank T025, a **process container** holding Moxidectin Technical Concentrated Liquid.

**Sheet "AG Stationary Container T025"** — 8 columns (A–H), 70 merges, 3 images (two 4 KB signature placeholders at B50 and F56, one 99 KB photo at E47).

| Rows | Block | Columns / fields |
|---|---|---|
| 1 | Title: "Check sheet: Above Ground Stationary Container System intended to be used to contain a class 6 or 8 hazardous substances. Conditions: Process container design, construction, installation, process and pipework"; G1:G24 "Evidence Portfolio" | |
| 2–12 | Client block (yellow fill) | Legal Entity Name, Trading as, Site/Location Address, Postal Address, Business Phone, Business Email, Website, NZBN, Description of business, Manager Name, Direct dial — **same as the portal's location site block** |
| 13–25 | "Tank/s Identification" | Tank type (Process container) · Serial number · Other tank identifier (T025) · Hazardous substance and class (HSR numbers, classes) · Roof type · Designer · Company · Address · Qualifications (CPEng No / Relevant experience) · Fabricator details · TNK number ("Pre 2006 Tank no TNK number") · Other certificates · Reference regulations (HSW(HS) Regs 2017) / Reference SWI (Validity Periods SWI 2018) · System description |
| 27 | Column headers: **Reg · Regulatory Requirement (B:D merged) · SWI Requirements · Compliance Certifier Comments · (G) Evidence** | |
| 29–41 | Items, no section title (13 items) | |
| 42–43 | Section "Secondary containment" (1 item) | |
| 44–48 | Section "System's pipework" (4 items) | |
| 49 | "All non compliance are in red" | |
| 50 | Declaration (r 17.91, IPS 21(4), 21(1)(d),(e), r 6.22(2), IPS 23(1)) + signature image | |
| 52–53 | Decision: "Refused to issue certificate see attached Appendix 10_ SAT 201_Non_Compliance_Report_50_percent_Sodium_Hydroxide_Stationary_Container_System" | |
| 54–58 | Document control: Owner BW · Revision 1 · Status Current · Date of last revision 2026-10-28 | |
| 55–60 | Scope of Authorisation text (process containers 17.91(2)(e); existing tanks 17.91(2)(b)(iii) ≤ 60,000 L; excludes (b)(i),(ii)) + "I can confirm … within my scope of authorisation" signature | |
| 61 | Other references: WorkSafe URL for the pipework-markings SWI | |
| 64 | Footer "Section 1/1" | |

The 18 items:

| S# | Row | Reg (as written) | Requirement (short) | Comment colour (T025) |
|---|---|---|---|---|
| S1 | 29 | 17.90 | Does the SCS require certification under r 17.90? (state type of system) | black — "certified under 17.90(2)(b)(ii)" |
| S2 | 30 | 17.91 (2)(a)(i) | Suitable for service without leakage for all foreseeable pressures, temperatures, stresses, loadings | **empty** comment; G30 `#VALUE!` |
| S3 | 31 | 17.91 (2)(a)(ii), 17.4(2)(b) | Materials compatible | black (one red run) |
| S4 | 32 | 17.4 (1)(a) 17.4 (2)(a)(iii) 17.91(2)(a)(i) | Operating temperatures −10 °C to 50 °C | black |
| S5 | 33 | 17.4 (1)(b), 17.91(2)(a)(i) | Pressures | black "Compliant" |
| S6 | 34 | 17.4 (1)(c), 17.91(2)(a)(i) | Stresses and loadings incl. seismic and wind | black "Compliant" |
| S7 | 35 | 17.4 (1)(d), 17.4 (2)(a)(ii) | Environmental conditions | black "Compliant" |
| S8 | 36 | 17.91 (2)(b) (iv). 17.4 (b) | Pressure management | black "Compliant" |
| S9 | 37 | 17.91 (2)(b) (v) | Emergency pressure management | **no comment** (E36:E37, F36:F37 merged with S8) |
| S10 | 38 | 17.44, 17.91 (2)(e) | Liquid level indicators (full reg text) | "N/A"; G38 "Need confirmation" |
| S11 | 39 | 17.45, 17.91 (2)(e) | Filling open process container (150 mm) | N/A |
| S12 | 40 | 2.4 | Alternative labelling for stationary tanks/process containers (full reg text) | **red** "Non compliant" |
| S13 | 41 | 17.46. 17.91 (2)(e) | Overflow provision (open container > 1 m² or > 750 L) | N/A |
| S14 | 43 | 17.91c, 17.99 (1) b , 7.99 (4) | Secondary containment: pooling, 110 % (17.100), bund controls | black; relies on r 6.23(3)(a) alternative |
| S15 | 45 | 17.91(2)(i)(i), 17.72c | Pipework design, construction, installation | black (H45 note, see F3) |
| S16 | 46 | 17.91(2)(i)(ii), 17.72d, 17.87 | Pipework operation, inspection, testing, maintenance | **red** |
| S17 | 47 | 17.78(2)(b) | Markings for pipework connected to above-ground tank | N/A |
| S18 | 48 | 17.91(2)(j) | Valves (r 17.75) | **red** (valves not tagged) |

"SWI Requirements" (column E) is filled on only 3 of 18 rows (S1 "Photos", S4 "Standard of construction, temperature controls", S18 "Number of nozzles, emergency cut off valve") — none quotes the pre-2006 SWI.

**Sheet "SCC Site Plans"** — "A GUIDELINE FOR ASSESSING STATIONARY CONTAINER SYSTEM SITE PLANS"; columns **Regulation · HSL or SCC · Requirements · Yes/No · Comments**; 15 items on alternate rows (blank rows between):

| Row | Reg | Scope | Requirement | Answer (T025) |
|---|---|---|---|---|
| 8–13 | 3(3) | HSL and SCC | PCBU name · Site address · Date and version number · Scale · North arrow · Legend/key | values, not Yes/No, for the first three ("Argenta Manufacturing Limited", the address, "2026-10-28 Revision 1"); "yes" for the rest |
| 14 | 17.80, 10.26(4)(b) 12.8(5)(b) 13.34(5)(b) | HSL and SCC | Legal boundary of the site | yes |
| 16 | r.17.80 | SCC | (a) if any separation distance … extends to within 5 m of the legal boundary, the location of that legal boundary | yes |
| 18 | r.17.80 | SCC | (b) every building | yes |
| 20 | r.17.80 | SCC | (c) every other stationary tank used to store a HS | yes |
| 22 | r.17.80 | SCC | (d) every storage area for packages containing HS | yes |
| 24 | r.17.80 | SCC | (e) every storage area for gas cylinders | N/A |
| 26 | r.17.80 | SCC | (f) every secondary containment system for any stationary tank that is part of the system | yes |
| 28 | r.17.80 | SCC | (g) all fire-fighting equipment and facilities, including firewalls and vapour barriers | yes |
| 30 | r.17.80 | SCC | (h) every transfer point for a class 2.1.1 or class 3.1 substance | yes |

Document control: Owner BW, Revision 1, Current, 2026-10-28.

**So the "Site plan" sheet is one design with a Scope column**: 7 common rows (T1–T7) + 5 HSL rows (T8–T12) + 8 SCC rows (17.80(a)–(h)) = **20 rows**. Tatenda's Gallagher copy drops the SCC rows (its note says so); the SAT 201 copy drops the HSL rows.

### 2.3 `ERP Checksheet.xlsx` (2 sheets; out of scope — read to confirm)

**Sheet "ERP Checksheet"** — no merges. Header rows 1–3 (Customer Name: Gallagher Group Limited · Documents Reviewed · Date of Review 24 Sep 2026). Columns row 4: **Regulations (full regulation text) · Performance Standard based checklist · Are the Requirements Met · Notes · Evidence**. 11 rows (7–17): 5.7(2), 5.7(3)(a), 5.7(3)(b), 5.7(3)(c), 5.7(3)(d), 5.7(4)(a), 5.7(4)(b), 5.8, 5.9, 5.10, 5.11.

Column B is literally the portal's own ERP items 2–11 with their numbers ("2  5.7(2)  Verify that the ERP describes all emergencies…", "3 5.7(3)(a) …", … "10 5.10 …"); row 17 (5.11) is reworded ("Have fire and emergency reviewed the plan…"). Portal items 1 (5.6(1)) and 12 (5.12) are absent; portal item 7 is split into (a)/(b) rows 12–13. What it adds over the portal is only the full regulation text column and per-row evidence page references (which the portal already records as comment + evidence).

**Sheet "Non compliances summary"** — Regulation · Corrective action (B:I merged) · Responsible person · Target date · Status; 7 rows (5.7(4)(a), 5.7.3(b), 5.8, 5.10, 5.11, plus two with no regulation: acetylene coverage, civil-defence kit location).

**Conclusion:** nothing in the ERP workbook is needed. The withdrawal costs nothing: the portal's ERP section (`wks17-general` §6, 12 items) already holds everything in it.

---

## 3. What the system does today (both sides, with evidence)

### 3.1 How a job's sheets are chosen

- Sheet sets: `packages/checksheets/data/sheet-sets.json`. Four location sets (`class_6_8`, `class_2_3`, `class_5_1`, `class_3_2_4`), each `templates: ["wks17-general", <class sheet>]`; one handler set; two cylinder sets. `kind` ∈ location | handler | cylinder.
- **SCS is "planned", not a set**: `sheet-sets.json:87-93` — *"Stationary container systems: existing tanks, dispensers, process containers … SAT 201 received; its design, construction, fabricator and repair rows are excluded work (C8). Waiting on Q1 …"*. An earlier SAT 201 was received 19 Oct (`docs/20261019/CHANGE_GRAPH.md:76` F4, `:132` B4, `PHASE1_CONTRACT.md:63` "stretch goal"; `CHOICES.md:99` "not extracted yet").
- Server: `apps/server/src/app.mjs:47-52` (`sheetSetFor`, `kindFor`, `templatesForClass`); job creation requires `classKey` and refuses a set that is not authorised (`app.mjs:625-633`, `scope.mjs:24-29 setAuthorised`); scope choices validated (`scope.mjs:35-48`).
- App: `apps/mobile/lib/bootstrap.dart:200-209` `templatesFor(classKey)` returns the **compiled** templates of the set (`kTemplatesByCode` in `lib/generated/checksheets.g.dart`); new-job picker greys out unauthorised sets (`screens/jobs_board.dart:254-256`).
- `GET /api/sheet-sets` returns sets + `planned` (`app.mjs:1191-1200`).

### 3.2 Authorisation

`packages/checksheets/data/authorisation.json`:
- `scs-existing-tanks` (`:127`) — r 17.91(2) and 17.91(2)(b)(iii), ≤ 60,000 L per tank.
- `scs-dispensers` (`:148`) — r 17.91(2)(m).
- `scs-process-containers` (`:169`) — r 17.91(2)(e).
- All three exclude: ship-to-tank transfer lines, vapourisers, installations burning 3.1, burners, repair/alteration of tanks, separate design certification, fabricator certification, **r 17.91(2)(b)(i) and (ii)**.
- No class 5.2 authorisation (location entries: 6/8, 2.1.1, 2.1.2, 3.1, 4.1.1, 5.1.1).

T025 is a process container → `scs-process-containers` resolves → a set using it would be openable.

### 3.3 Revision pinning (how a template change meets live jobs)

- Seed is generated per template code, keyed by content hash: a changed template inserts `revision + 1` as `current` and marks the old one `superseded`; an unchanged code is a no-op (`packages/checksheets/tools/generate.mjs:650-680`). JSON `status` is ignored — the seed always inserts `'current'` (`:668-672`).
- `inspection.open` pins the inspection to the current revisions of the **codes the app sends** (`apps/server/src/sync/apply.mjs:73-96`); the app sends the codes of its compiled set (`apps/mobile/lib/sync/sync_service.dart:121`, `models/inspection.dart:270`).
- Excluded sections are resolved once, at open, against the pinned revision (`apply.mjs:98-115`); table `inspection_section_excluded` with `reason IN ('not_chosen','not_in_scope')` (`packages/db/migrations/013_scope_of_work_1019.sql:26-31`).
- A finding resolves to the pinned revision's item **if that (section, item) ordinal exists there; otherwise it falls back to the current revision's row** (`apply.mjs:37-51`: `p.inspection_id IS NOT NULL OR t.status IN ('current','draft')`, pinned first).
- "Section and item ordinals are stable across revisions" is a stated invariant (`migrations/006_repin_stray_findings.sql:9-10`); proven for the reworded-item case by `apps/server/test/revision-pin.test.mjs` (old seed from commit 8466802, finding lands on superseded rev-1 item).
- Items to answer = `inspection_item_in_scope` (pinned templates less excluded sections, `013:37-47`); `itemsInScope` sent to the app (`app.mjs:828-833`).
- Issuance guard `assert_can_issue_certificate` (`013:61-…`): unanswered items counted over **pinned** items; open non-compliances counted over **all** in-scope findings (`finding_in_scope`, no pin filter). Same for "requirements not met" (`app.mjs:848-872 openRequirements`).
- Check sheet PDF prints only pinned templates/sections/items (`apps/server/src/export/checksheet-pdf.mjs:124-160`).
- **The app does not use the pin.** It renders the compiled current templates for every job (`bootstrap.dart:200-209`); `template_codes` per inspection is returned by the server (`app.mjs:717`) but no Dart file reads it (grep: no `template_codes` in `apps/mobile/lib` outside generated). Progress uses the server count when present (`screens/job_screen.dart:383, 715`). There is no bundle-vs-server check (`/api/templates` exists, `app.mjs:483-492`, the app never calls it).

### 3.4 Site Plan today (C2)

One section, shared by all four location sets: `packages/checksheets/data/wks17-general.template.json:1167-1222`, §8 "Site Plan", **2 items** (wks17-general **rev 4**):

| P# | Regulation (per class via `regulationRefsByClass`) | Action | Records |
|---|---|---|---|
| P1 | 6/8: 13.34(5)(b) · 2/3.1: 10.26(4)(b) · **5.1: 13.34(5)(b)** · 3.2/4: 10.26(4)(b) | Verify that the site plan— (a) is of the relevant place and is specific to that place; and (b) is accurate and includes all prescribed information | (a) dimensions in relation to the site boundary (b) north point accurately orientated (c) hazardous substance locations (d) hazardous areas (e) separation distances from protected places and public places, if prescribed (f) relevant controlled zone distances |
| P2 | same | Verify that the site plan has sufficient detail to determine its purpose | (a) scale (b) where relevant, elevation drawings (c) where relevant, legend/key (d) if relevant … separate drawings |

Related: ERP item 6 "provides an inventory and compliant site plan" (`:909`); class 2/3.1 hazardous-area item mentions the site plan (`wks17-class-2-and-3-1-substances.template.json:149`); class 5.1 controlled-zone item (`wks17-class-5-1-1-and-5-1-2.template.json:194`).

### 3.5 Diff — Tatenda's Site plan rows vs the portal's Site Plan items

| Tatenda | Portal today | Difference |
|---|---|---|
| T1 PCBU name | — | **new** |
| T2 Site address | P1 action (a) "of the relevant place" (implicit) | **new as its own check** |
| T3 Date and version number | — | **new** |
| T4 Scale | P2 records (a) | split out |
| T5 North arrow | P1 records (b) | split out |
| T6 Legend/key | P2 records (c) | split out ("where relevant" dropped) |
| T7 Legal boundary of the site (+ r 17.80) | P1 records (a) "dimensions in relation to the site boundary" | split out; adds r 17.80; asks for the boundary, not dimensions |
| T8 Physical position of all HSLs relative to boundary | P1 records (c) | split out |
| T9 Hazardous areas per AS/NZS 60079.10.1:2009 | P1 records (d) | split out; **names the standard** |
| T10 Separation distances / controlled zones | P1 records (e)+(f) | split out |
| T11 (Class 6&8) distances to protected, public places **and other HSLs** | P1 records (e) | split out; **adds other HSLs**; class-conditional |
| T12 Class 5.2 separation between such HSLs | — | **new**; class 5.2 is not in Bryan's authorisation; reads as a separation duty rather than a plan content check |
| — (SCC rows of SAT 201 tab) r 17.80(a)–(h) | — | **new** (8 rows), SCS only |
| — | P1 action (a) specific to the place, (b) accurate and **all prescribed information** | **dropped** by Tatenda |
| — | P2 records (b) elevation drawings, (d) separate drawings; P2 action "sufficient detail to determine its purpose" | **dropped** by Tatenda |

Net: 2 composite items (one result each) → 12 atomic location items (20 with SCC rows), each with its own Yes/No/N/A and comment. Behavioural gain: a missing north arrow is a separate non-compliance, not a sub-clause of one item (the Gallagher NCR shows exactly this: two NCs on T10 and T11).

### 3.6 Pre-2006 SCS today (C1)

- No set, no template, no SCS job kind. Peer-review mechanics for "a reg 17.91 report on an existing stationary container system" already exist (Q5, 20 Oct): `job.peer_review_required` set at creation (`app.mjs:605-608`), reviewer access limited to flagged jobs (`app.mjs:409-432`, `peer-review.mjs`), issuance waits on peer approval (`app.mjs:943, 1001`).
- Certificate wording is location-only for `kind = location` (`app.mjs:1084, 1127`; `packages/checksheets/lib/render-certificate.mjs:248-263 locationWording`, "LOCATION COMPLIANCE CERTIFICATE", conditional under r 6.24). Form kinds use `render-form-certificate.mjs`. Nothing produces an r 17.97 SCS certificate.
- Tank identity block: the closest existing structure is `sheet.subjectBlock` + `job.subject` (handler/cylinder) and `job_unit` (cylinder batches) (`app.mjs:597-614`; PDF `checksheet-pdf.mjs:405-434`).
- Prior regulation-derived work (sibling repo `wilson_process_containers`, commit 295711e, 20 Oct): `scs-process-containers.source.json`, 56 items: Screening S-01…07, Part A (all process containers) A-01…27, Part B (pre-2006) B-01…15, Part C (outcome) C-01…07; status draft; Bryan has not reviewed it (`docs/20261020/CHANGE_GRAPH.md` §8).

**SAT 201 vs the sibling draft:**

| SAT 201 row | Sibling item |
|---|---|
| S1 17.90 | S-04 |
| S2 17.91(2)(a)(i) | A-01, C-01 |
| S3 materials | A-03 |
| S4 temperature, S7 environment | A-02 |
| S5 pressure, S6 stresses | A-01 |
| S8/S9 17.91(2)(b)(iv),(v) pressure / emergency pressure | — (tank paragraphs) |
| S10 17.44 | A-06, A-07 |
| S11 17.45 | A-08 |
| S12 2.4 labelling | A-20 |
| S13 17.46 | A-09 |
| S14 secondary containment | A-16, A-17, A-19 |
| S15 pipework design | A-11 |
| S16 pipework operation/maintenance, 17.87 | A-12, A-15 |
| S17 17.78(2)(b) markings | — |
| S18 17.75 valves | — (only listed in B-08) |

In the sibling draft but **not in SAT 201**: Part 17 applicability/exclusions (S-01–03, 17.1(2)), authorisation and conflict (S-05), other system elements (S-06), routing (S-07), fire-resistant material 17.43 (A-04), certificate content 17.97 (A-05, C-04), transfer lines (A-13/14), below-ground containment (A-18), repair/alteration/invalidity 17.88/17.89 (A-21–23), r 17.80/17.81 records (A-24; partly covered by the SCC Site Plans tab), hazardous area (A-25), SDS/inventory/ERP cross-checks (A-26/27), **the whole pre-2006 Part B** (Sch 1 cl 41–50: compliance plan / full Part 17 / SWI pathway, cl 45 certificate gate, legacy certificates, existing bunds; SWI-17 scope gate), and outcome C-02/03/05–07 (refusal, SWI-18 validity, WorkSafe copy in 15 working days).

### 3.7 Every reader of what would change

| Reader | Where | Reads |
|---|---|---|
| Canonical data | `packages/checksheets/data/*.template.json`, `sheet-sets.json`, `authorisation.json`, `CHOICES.md` | source |
| Generator | `packages/checksheets/tools/generate.mjs` → `generated/seed-templates.sql`, `generated/checksheets.ts`, `generated/checksheets.g.dart`; copy in `apps/mobile/lib/generated/checksheets.g.dart` | all templates in `data/` (every `.template.json` is seeded as `current`) |
| Generated check | `packages/checksheets/tools/verify-generated.mjs` | drift |
| Schema | `packages/checksheets/schema/checksheet.schema.json` | item/section shape (see F11) |
| Migrate | `apps/server/src/db.mjs:40, 98-` | seed + migrations |
| Set selection / authorisation | `app.mjs:47-52, 625-633, 1191-1200`; `scope.mjs`; app `bootstrap.dart:200-209`, `jobs_board.dart:185, 254-256`, `job_screen.dart` (`kSheetSetsByKey`) | sets, kinds, choices |
| Pin and findings | `apply.mjs:37-51, 73-117, 120-` | template codes, ordinals |
| Job payload | `app.mjs:700-835` (findings, excludedSections, itemsInScope, kind) | |
| Issuance check | `013_scope_of_work_1019.sql:37-…` (`inspection_item_in_scope`, `finding_in_scope`, `assert_can_issue_certificate`); dry-run in `app.mjs` | |
| Requirements not met / NCR | `app.mjs:848-872`; `apps/server/src/export/ncr-pdf.mjs`; `packages/checksheets/lib/render-report.mjs` | open NCs (not pin-filtered) |
| Certificate | `app.mjs:1080-1160`; `render-certificate.mjs:248`, `render-form-certificate.mjs` | kind, classKey |
| Check sheet PDF | `export/checksheet-pdf.mjs:82-170` (data), `:274-300` (columns: Item/Regulation/Action/Records/Comments/Evidence), `:450-520` (rows; `not_chosen` omitted, `not_in_scope` banded) | pinned templates |
| ZIP | `export/bundle.mjs`, `export/naming.mjs` (evidence names include section/item) | |
| App screens | `screens/checksheet_screen.dart`, `screens/sheet_view.dart:167-180, 468-480, 569-570` (grid by `kind`), `screens/item_screen.dart`, `models/inspection.dart:44-46, 235` (excluded) | compiled templates |
| Tests with counts | `apps/server/test/api.e2e.test.mjs:65` (`templateItems === 182`), `packages/db/test/reseed.test.mjs:86`, `apps/mobile/test/widget_test.dart:30-33, 40` (general = 36 items), `apps/mobile/test/forms_test.dart:54-56`, `apps/mobile/test/fake_server.dart`, `apps/server/test/revision-pin.test.mjs`, `scope.test.mjs`, `snags-1117.test.mjs` | |

---

## 4. Findings nobody asked about

| # | Finding | Evidence | Consequence |
|---|---|---|---|
| **F1** | **The app ignores the revision pin.** It renders the compiled current templates for every job; the server pins each inspection to the revisions current when it opened. Any change to `wks17-general` (or adding a template code to a set) reaches in-progress jobs on screen but not on the server. | `bootstrap.dart:200-209`; `sync_service.dart:121`; `app.mjs:717` (`template_codes` returned, unused) | An item that exists only in the new revision is answered on screen, the finding falls through to the **current** revision's row (`apply.mjs:43-47`), is **not printed** on the check sheet PDF (pinned only, `checksheet-pdf.mjs:128-135`), not counted as answered, but **is** counted as an open non-compliance and listed in "requirements not met" (`013` `finding_in_scope`, `app.mjs:848-857`). Reworded items at the same ordinal show new wording over an answer given to the old wording. This is the blocking risk for C2 against live jobs (Argenta, Fluidex, GSF Fresh, Poulter, Abecca). |
| **F2** | Reusing an ordinal for a different requirement would silently re-label existing answers (e.g. if new Site Plan item 1 became "PCBU name", every live P1 answer "site plan accurate" would display against "PCBU name"). | `006_repin_stray_findings.sql:9-10` invariant | Never renumber §8; new content goes in a new code or appended ordinals. |
| **F3** | **SAT 201 is a mock assessment, not a certification record.** H45: *"this mock assessment was completed as part of my engineering duties at this plant … the independent engineer referred to in the report is myself."* The declaration (row 50) nevertheless affirms no conflict of interest. Decision (A53) points at a *50 % Sodium Hydroxide* NCR, not Moxidectin/T025. | SAT 201 H45, A50, A53 | Use it as a **template source only**; never import as an Argenta job (Argenta is a live client). |
| **F4** | SAT 201 has **no pre-2006 content** beyond "Pre 2006 Tank no TNK number" (C22). No Schedule 1 cl 42/45 pathway (WorkSafe compliance plan / full Part 17 / SWI), no SWI clause, no cl 50 existing-bund exemption. The SWI it cites (F24) is the *Validity Periods* SWI 2018; row 61 links the *pipework markings* SWI. | SAT 201 C22, E-column, F24, B61 | Under Sch 1 cl 45 a certificate for an existing system issues only with a plan or SWI compliance (sibling F1–F3). The sheet as sent cannot evidence that gate. Question. |
| **F5** | SAT 201 title "Above Ground … class 6 or 8" and conditions "Process container design, construction, installation" — but design/construction certification (r 17.91(2)(b)(i),(ii)) is excluded from Bryan's authorisation, and S8/S9 cite 17.91(2)(b)(iv),(v), which are stationary-**tank** paragraphs, for a process container (17.91(2)(e)). T025 holds 6.1C/6.3A/6.4A/**9.1A**, not 8. | SAT 201 A1, A36, A37, E15; `authorisation.json:127-190` | Designer/fabricator/TNK rows (17–22) should be identity fields, not assessed items. Scope of the sheet (tanks too? classes?) is a question. |
| **F6** | SAT 201 defects: G30, G32, G34, G36, G40, G48 = `#VALUE!`; S2 (F30) has no comment; S9 (17.91(2)(b)(v)) has no comment; A43 "7.99 (4)" (→ 17.99(4)); A36 "17.4 (b)" (incomplete); "Staineless" (B17, E21) vs "Stainless" (B18); "hermisphere", "requiremnents", "subseequently", "of of"; refs written with mixed punctuation ("17.46. 17.91", "17.91c", "17.72c/d"). SCC tab: answer column holds data (name, address, date) for rows 8–10; alternating blank rows. | cells listed | Record each fix as a `source.corrections` entry, the existing practice (`wks17-general.template.json` `corrections`). |
| **F7** | Site plan sheet: location contradiction — note says "Chromic Acid Store … renewal of certificate 000303-81240a", NC register says "Location 3 Dry goods store". | Site plan A23 vs NCR A5 | Instance data only; does not affect the template, but confirms it is a filled copy. |
| **F8** | Site plan regulation column: "3(3)" for six rows — not obviously a site-plan provision of the HSW(HS) Regs (r 3 is Interpretation). Header cites "WorkSafe PS 2021" (the Certified Handler PS is 2021; the location PS is WKS-17/LCC PS). | Site plan A2, A9–A14 | Needs Tatenda's source before we print it as a regulation. |
| **F9** | Site plan includes **12.34(5)(b)** and a **class 5.2** row (T12); Bryan has no 5.2 authorisation. | Site plan A2, A15–A20, C20; `authorisation.json` | Item harmless as N/A; question whether to keep. |
| **F10** | **Third-party branding**: "Tool by Comsol Limited … A calculation and review aid only … No liability accepted." The workbook author is "Administrator", created 2015. | Site plan A25–A26 | Reuse rights / whether to drop the footer: question. |
| **F11** | Schema drift: `checksheet.schema.json` items are `additionalProperties: false` with no `regulationRefsByClass`; `sheet` has no `kind`, `subjectBlock`, `sheetByClass`, `certificate`. The data already uses them. | schema; `wks17-general.template.json:1185-1215` | A new template validated against the schema will fail unless the schema is brought up to the data. |
| **F12** | Open since 19 Oct: class 5.1 site plan still cites **13.34(5)(b)**; should be **12.8(5)(b)** (Tatenda's sheet lists 12.8(5)(b) too). | `wks17-general.template.json:1187, 1211`; `docs/20261019/REGULATORY_ALIGNMENT.md:40, 46` | Fix inside the new site plan template rather than by a general rev 5 (F1). |
| **F13** | Stale reference: `reference/worksafe-guides/Compliance-Certifier-Authorisation-Guide.md:37` says "Stationary Container Systems — NOT authorised", contradicting `authorisation.json` (3 SCS entries). (Also sibling F6.) | file | Correct the guide when C1 is built. |
| **F14** | Conditional certificates (r 6.24) exist for hazardous substance locations only; for an SCS a non-compliance means refuse (r 6.23(2)) unless r 6.23(3)(a) applies. Portal offers grant/conditional/refuse with location wording for every location-kind job. SAT 201 S14 itself leans on r 6.23(3)(a). | `render-certificate.mjs:248-263`; sibling F4 | SCS decision options and certificate (r 17.97) need their own wording. |
| **F15** | The attachments carry real client data (Gallagher; Argenta incl. NZBN, phone, process details, an employee's self-description). | all three files | Extract requirements only; no instance text into `packages/checksheets/data`, tests or commits. |
| **F16** | ERP workbook: 5.7(3) regulation text cut off after "(v) … and"; item numbering starts at 2 (portal item 1, 5.6(1), and 12, 5.12, absent). | ERP A8, B7 | Irrelevant now (C4 withdrawn); confirms her ERP sheet is derived from the portal, not a new standard. |
| **F17** | The seed takes every `data/*.template.json` as `current`, regardless of its `status` field. A "draft" template placed in `data/` goes live on the next deploy and changes `/api/health templateItems` (182) and `/api/templates`. | `generate.mjs:30-35, 668-672`; `api.e2e.test.mjs:65` | Draft extractions must live outside `data/` (e.g. `data/drafts/`) until answers arrive. |

---

## 5. The change graph

| Ask | Today | Change | Size |
|---|---|---|---|
| C1 pre-2006 SCS sheet | Planned only (`sheet-sets.json:92`); authorisation present (`scs-process-containers`); peer review exists; no SCS kind, identity block, or r 17.97 certificate | New template from SAT 201 sheet 1 (18 items, 3 sections, tank identity block) + SCS set + kind/identity + decision/certificate wording + SCC site plan rows; possibly sibling Part B | **L** (template S; kind, certificate, decision rules M–L) |
| C2 site plan detail | §8 of `wks17-general` rev 4, 2 composite items, shared by 4 location sets | New `site-plan` template (common 7 + HSL 5 [+ SCC 8]), added to location sets; §8 omitted for new jobs only; class refs via `regulationRefsByClass` (fixes F12) | **M** |
| C3 tab vs merge | n/a | Decide: separate tab (B3) | S (decision) |
| C4 ERP | §6, 12 items | **None** (withdrawn) | — |
| Prerequisite (F1) | App renders current templates for all jobs | App renders only the inspection's pinned template codes; server already returns them | **S–M** (+ tests) |

```mermaid
graph TD
  subgraph Request
    C1[C1 pre-2006 SCS sheet]
    C2[C2 Site plan more detail]
    C3[C3 separate tab or merge]
    C4[C4 ERP - WITHDRAWN 5 Nov WhatsApp]
  end
  subgraph Attachments
    SAT[SAT 201 sheet 1: 18 items + tank identity]
    SCC[SAT 201 'SCC Site Plans': 7 common + 8 r17.80]
    SP[Site plan sheet: 7 common + 5 HSL]
    ERPx[ERP sheet = portal ERP items 2-11]
  end
  C4 -.no change.-> ERPx
  C2 --> SP
  C2 --> SCC
  C3 --> DEC{B3: separate tab}
  C1 --> SAT
  C1 --> SCC
  SIB[sibling draft: 56 items, Part B pre-2006] -.cross-check / gaps F4.-> SAT

  SP --> SPT[new template site-plan<br/>sections: common / HSL / SCC]
  SCC --> SPT
  DEC --> SPT
  SAT --> SCST[new template scs-process-container]

  SPT --> SETS[sheet-sets.json: 4 location sets + SCS set]
  SCST --> SETS
  AUTH[authorisation.json scs-process-containers] --> SETS
  SETS --> OMIT[omit wks17-general section 8 for NEW jobs]
  SETS --> GEN[generate.mjs]
  GEN --> SEED[seed-templates.sql: new codes only, no supersede]
  GEN --> DART[checksheets.g.dart]
  SEED --> PIN[inspection.open pin apply.mjs]
  DART --> APP[app: checksheet_screen / sheet_view]
  PIN --> PRE[F1 prerequisite: app shows pinned codes only]
  PRE --> APP
  PIN --> ISS[issuance check 013]
  PIN --> PDF[check sheet PDF]
  PIN --> NCR[NCR / requirements not met]
  PIN --> ZIP[ZIP bundle]
  SCST --> KIND[SCS kind + identity block]
  KIND --> CERT[r 17.97 certificate / refusal wording]
  KIND --> PEER[peer review Q5 flag]
  SETS --> TESTS[count tests: api.e2e 182, reseed 131+52, widget_test 36]
```

---

## 6. Decisions and questions

### Decisions (each: decision · why · how to reverse)

| # | Decision | Why | Reverse |
|---|---|---|---|
| **B1** | Record the ERP reversal; **no change** to ERP (`wks17-general` §6 stays rev 4). | WhatsApp 5 Nov; and the ERP sheet adds nothing the portal lacks (§2.3). | Re-open as a new ask if Tatenda asks again. |
| **B2** | Treat all three workbooks as **filled instances**: extract requirement/regulation/scope text only, record every typo fix as a `corrections` entry, carry no client data. SAT 201 is never imported as an Argenta job. | F3, F6, F15. | n/a (nothing imported). |
| **B3** | Site plan becomes a **separate template code** (`site-plan`, rev 1), i.e. Tatenda's "separate Site Plan tab for each location" — not a revision of `wks17-general`. | Changing §8 in place creates `wks17-general` rev 5, which F1 pushes onto every in-progress live job on screen; a new code changes nothing that is pinned today. Also keeps one site-plan tab shared by location and SCS sets (the Scope column). | Remove `site-plan` from the sets: new jobs revert to §8; jobs already pinned to it keep it. |
| **B4** | **Prerequisite, built first:** the app shows, for a job with an open inspection, only the templates that inspection is pinned to (`template_codes` already in `GET /api/jobs/:id`); a job with no inspection uses the current set. Tests first: a job opened before `site-plan` existed never shows it; a finding cannot be posted to an unpinned template (server rejects with a clause instead of falling back, `apply.mjs:43-47`). | F1. Without it B3 still leaks the new tab into live jobs. | Revert the app filter; server rejection can be relaxed to the old fallback. |
| **B5** | `site-plan` has three sections: **1 Common** (T1–T7), **2 Hazardous substance location** (T8–T12), **3 Stationary container system** (r 17.80(a)–(h)). Location sets omit §3; the SCS set omits §2 — using the existing exclusion mechanism with reason `not_chosen` (already omitted from PDF and counts) so no migration is needed. | Mirrors Tatenda's Scope column; reuses `excludedSections` (`scope.mjs:54-77`). | Change the set config; pinned inspections keep their exclusions. |
| **B6** | For new jobs, `wks17-general` §8 is omitted the same way (set-level, `not_chosen`), so the plan is not assessed twice. Jobs already open keep §8. | Avoids duplicate checks without touching rev 4. Depends on Q2. | Drop the omission: §8 reappears for new jobs. |
| **B7** | Regulation per class via `regulationRefsByClass` in the new template: 6/8 → 13.34(5)(b), 2/3.1 and 3.2/4 → 10.26(4)(b), **5.1 → 12.8(5)(b)** (fixes F12 for new jobs); r 17.80 on common rows only where Tatenda puts it (T7) and on §3. "3(3)" and "PS 2021" not printed until Q6/Q7 answered. | Existing mechanism (`checksheet-pdf.mjs:47-50`); F8, F12. | Edit the data, regenerate (new revision of `site-plan` only). |
| **B8** | Tatenda's Yes / No / N/A map to compliant / non_compliant / na; comments keep the portal's colours. PCBU name, address and date-and-version are checks with a comment (not data fields). | Same answer model as every sheet; the SAT 201 tab's habit of writing the value in the Yes/No cell is presentation. | n/a |
| **B9** | C1's template is **Bryan's SAT 201** (his document: owner BW, rev 1, 28 Oct), not the sibling draft; the sibling's 56 items are a gap checklist (§3.6) offered back to the client, not merged unasked. Rows 17–22 (designer, company, qualifications, fabricator, TNK, other certificates) become identity fields, not assessed items (17.91(2)(b)(i),(ii) excluded). | Project convention (templates extracted from Bryan's workbooks); C8/B4 of 19 Oct. | Merge sibling items as a new revision on the client's word (Q11). |
| **B10** | Draft extractions stay **outside `data/`** until answers arrive; nothing is seeded or deployed. Any deploy only on the owner's word. | F17; live-data rules. | n/a |
| **B11** | Fix the stale authorisation guide (F13) and the schema (F11) as part of C1/C2, separately committed. | Prevents a validator failure and a wrong statement in the reference. | Revert the commits. |

### Questions only the client can answer

1. **Site plan form:** we propose a separate "Site plan" tab on every location job (your first option) rather than rewriting the current Site Plan section. OK? *(Today: each location sheet ends with a 2-item Site Plan section.)*
2. **Old site plan items:** the current section also checks that the plan is accurate and complete, and asks for elevation drawings and separate drawings "where relevant" — your sheet drops these. Keep them on the new tab, or drop them? *(Today: those are the only site plan checks.)*
3. **Jobs already open** (Argenta, Fluidex, GSF Fresh, Poulter, Abecca): keep the site plan section they started with (our default), or move them to the new tab? *(Today: a job keeps the sheet version it was opened on.)*
4. **r 17.80 rows:** should a location job show the stationary-container rows (17.80(a)–(h)) when the location has a tank or process container, or do those belong only on the SCS sheet? *(Today: no portal sheet has them.)*
5. **Class-specific rows:** "(Class 6&8) distances…" — only on class 6/8 jobs? And the class 5.2 row — keep it (Bryan is not authorised for 5.2) or remove it? *(Today: Site Plan has no class-specific rows.)*
6. **"3(3)":** which regulation or clause is this? *(Today: the portal prints only regulations it can name.)*
7. **"WorkSafe PS 2021":** which Performance Standard? *(Today: the portal cites the LCC Performance Standard.)*
8. **Comsol Limited:** the sheet says "Tool by Comsol Limited … no liability accepted". Is it Assure Safety's to reuse, and should that line appear? *(Today: portal sheets carry Assure Safety branding only.)*
9. **Where SCS sits:** a new choice "Stationary container system — process container (pre-2006)" in the new-job list — is that the "relevant section"? *(Today: SCS shows as planned and cannot be opened.)*
10. **What the SCS sheet covers:** process containers only, or also existing tanks and dispensers? Classes 6 and 8 only, as the title says? *(Today: Bryan is authorised for existing tanks ≤ 60,000 L, dispensers and process containers.)*
11. **Pre-2006 rules:** your sheet has no rows for the pre-2006 pathway (WorkSafe-approved compliance plan, the pre-2006 Safe Work Instrument, or full Part 17). Add them (from the 20 Oct process-container draft), or keep your sheet as is? *(Today: none in the portal.)*
12. **Design and fabricator rows:** record them as tank details only, not assessed, since design and fabricator certification are outside Bryan's authorisation? *(Today: excluded work shows "Not in scope".)*
13. **SCS outcome:** grant or refuse only (no conditional certificate, which is for locations), with an r 17.97 certificate? *(Today: every job offers grant / conditional / refuse with location wording.)*
14. **Peer review:** should every pre-2006 SCS job need the peer reviewer's approval automatically? *(Today: it is a flag set when the job is created.)*
15. **One tank per job, or several?** *(Today: one job is one location; only cylinder jobs list several units.)*
16. **SAT 201 file:** it reads as a mock assessment (the assessor is also the "independent engineer"; the decision names a sodium hydroxide report). Confirm it is a template example only and nothing from it is an Argenta record. *(Today: nothing from it is in the portal.)*
17. **ERP:** confirm nothing from the ERP sheet is wanted — not even the full regulation text column. *(Today: ERP unchanged.)*

### Phases

**Phase A — safe to build now (no answers needed; nothing deployed):**
- B4: app shows only pinned template codes; server rejects findings on unpinned templates with a clause. Tests first (new test alongside `revision-pin.test.mjs`; Flutter test with `fake_server.dart`).
- A growth-safe test proving that adding a new template code to a set changes nothing for an inspection opened before (pins, itemsInScope, PDF rows, issuance count).
- Extract drafts **outside `data/`**: `site-plan` (sections Common / HSL / SCC, 20 items) and `scs-process-container` (18 items + identity block) with `corrections` (F6) and no client data.
- Record B1 (ERP withdrawn) in `CHOICES.md`/change log.
- F11 schema update; F13 guide correction.

**Phase B — waits on Q1–Q8 (site plan):** wire `site-plan` into the four location sets, omit `wks17-general` §8 for new jobs (B6), class refs (B7), regenerate, update count tests (`api.e2e` 182, `reseed` 131+52, `widget_test` 36), check PDF/ZIP/NCR on a PGlite job, adviser review, owner's word to deploy.

**Phase C — waits on Q9–Q16 (SCS):** SCS set with `scs-process-containers` (and others per Q10), job kind and identity block, SCS §3 site-plan rows, decision options and r 17.97 certificate/refusal wording (F14), peer-review default (Q14), unit-per-tank (Q15), optional Part B (Q11), `planned` entry removed.
