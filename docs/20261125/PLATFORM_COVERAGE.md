# Platform coverage: regulatory and domain knowledge already encoded (25 Nov 2026)

Read-only inventory of branch `feat/graph-model` (HEAD `0052e9e`). Nothing was run and `.env.local` was not touched. Paths are relative to the repo root. Line numbers are from the files as read today.

**Bottom line.** The platform encodes the *assessment checklists* (Performance Standard text, with regulation citations) and the *certification process* (roles, guards, certificate wording, dates). It does **not** encode regulatory *numbers or logic*: no trigger-quantity tables, no separation-distance tables, no incompatibility matrix, no inventory/GHS computation, no training or competence records. Substances are stored as free text plus a hazard-class string and a quantity, and nothing is computed from them.

---

## 1. Check sheet templates (`packages/checksheets/data/`)

All templates are JSON, versioned (`revision`), immutable once published, and generated into TS, Dart and a Postgres seed (`packages/checksheets/README.md`; `generated/`). Each item carries `regulationRefs`, `action` (the PS wording, verbatim), `records` (evidence to keep) and, for the general sheet, `regulationRefsByClass`. Items are "Verify that..." / "Determine whether..." prompts; the certifier answers compliant / non-compliant / N/A. The PS cited by all location sheets is the *Location Compliance Certification for Classes 2 to 6, and 8 Performance Standard* (2021).

| Template (file) | Rev | Sections (ordinal, items) | Cites |
|---|---|---|---|
| `wks17-general.template.json` | 4 | 1 Determining which regulations apply (2); 2 Notification (1); 3 Information, instruction and training (4); 4 Signage (5); 5 Fire extinguishers (4); 6 Emergency response plans (12); 7 Secondary containment (6); 8 Site plan (2, omitted when the Site plan tab is on the job) | 10.34 / 10.36 / 12.17 / 12.42 / 13.38 (s1); 13.34(4) (s2); **4.5, 4.5(2), 4.5(5), 4.5(6)** (s3); 2.5(1), 2.5(2), 2.6(1), 2.6(3), 2.6(4) (s4); 5.3(1), 5.4(1), 5.5 (s5); 5.6(1), 5.7(2)-(4), 5.8-5.12 (s6); 13.30 / 10.30-10.33 / 17.102(4)-(7) (s7); site plan 13.34(5)(b), per-class view (s8) |
| `wks17-class-2-and-3-1-substances.template.json` | 4 | 23 sections: 1 secured; 2 segregated; 3 hazardous areas; 4 2.1.1 permanent gases (3); 5 2.1.1 liquefiable gas cylinders (6); 6 cylinder filling (1); 7 2.1.2 aerosols (1); 8 aerosols <= 10,000 L (2); 9 aerosols 10,000-100,000 L (4); 10 3.1 transfer points (1); 11 heading; 12 cabinet; 13 building types A-D; 14 packages <= 60 L; 15 stores in buildings (4); 16 Type D (1); 17 packages > 60 L; 18 open/used 3.1; 19 Type 1 workroom/paint mixing; 20 Type 2/3 workroom (2); 21 other building 11.37(5); 22 retail 3.1A/B/C (5); 23 indoor LPG/propane/butane (1) | 10.4(1), 10.5, **10.6(1)(a) with AS/NZS 60079.10.1:2022 and Sup 1:2022** (s3 item 1, rev 3 onward, commit 3039ecf; 2009 edition allowed under Sch 1 cl 56, commit 0052e9e), 10.26(4)(b)-(c), 11.19, 11.20, 11.22, 11.8, 11.23-11.26, 11.29-11.37, 11.42(1); **AS/NZS 3833:2007 s3.4** (s22 item 4); AS/NZS 4114 (workroom choice, in `sheet-sets.json`). Item `11.3` on s14 is a known trailing-zero typo for 11.30 (REGULATORY_ALIGNMENT row 18) |
| `wks17-class-3-2-and-4.template.json` | 1 | 1 Temperature control plans (3); 2 Controlled-zone boundary (2); 3 4.1.1/4.1.2/4.1.3 segregation and ignition (7); 4 Secured (3) | 10.22(2), 10.28, 10.5, 10.23 (UN1331, UN1343, UN1944, UN1945, UN2254), 10.24, 10.25(1), 10.4(1) with Schedule 9 table 2 |
| `wks17-class-5-1-1-and-5-1-2.template.json` | 1 | 1 Secured (1); 2 Unintended ignition (6); 3 Unintended combustion (4); 4 Fixed structures (1); 5 PPE (4); 6 Contact/accumulation (1); 7 Manufactured or used (1) | 12.18(b) with **Schedule 10 table 6**, 12.9, 12.5(5), 12.12, 12.6, 12.11, 12.19 |
| `wks17-class-6-1a-6-1b-6-1c-8-2a-8.template.json` | 1 | 1 Requirements specific (1); 2 Separation (6); 3 Segregation (2); 4 Stores (2); 5 Cabinets 6.1 (2); 6 Cabinets 8.2 (2); 7 Fixed structures (1); 8 Equipment and PPE (1); 9 Clean-up (1) | 13.9, 14.3, 14.4, 13.40-13.43, 17.28, 17.29, **13.29 with Schedule 15 (incompatibles)**, 13.35, 13.36, 13.37, 13.39(g), 13.7, 13.45 |
| `site-plan.template.json` | 3 | 1 Common (7); 2 Hazardous substance location (7); 3 Stationary container system (8, omitted on location sets) | PS cl 3(3); 17.80(1)(a)-(h); 10.26(4)(b), 12.8(5)(b), 12.34(5)(b), 13.34(5)(b) by class; AS/NZS 60079.10.1:2022 (s2 item 2) |
| `ch-class-6-handler-assessment.template.json` | 1 | Applicant block; PS clause 5 (9), 6 (12), 7 (9), 8 (10); declaration; certificate tab | Certified Handler Compliance Certification PS cl 5-8; regs 4.1, 6.23, 9.3, 13.9, 14.3; IPS 21(1)(d), 21(4), 23(1) |
| `ci-cylinder-importation-fern.template.json` | 1 | PCBU block; cylinder batch units; 6 checks | reg 15.16 |
| `ci-unrtdg-cylinder-importation.template.json` | 1 | same shape; 6 checks | reg 15.3(3); UNRTDG Model Regulations cl 6.2.2.7.1-5 |
| `packages/checksheets/drafts/scs-process-containers.template.json` | draft | 1 Process container (13); 2 Secondary containment (1); 3 Pipework (4) + container identity | 17.90(2)(b), 17.91(2)(a)-(j), 17.4, 17.44-17.46, 17.99-17.100, 17.72-17.78, 17.75, 17.87, 2.4. **Not wired** (outside `data/`; `sheet-sets.scs.json`) |

Sheet sets (`data/sheet-sets.json`): `class_6_8`, `class_2_3` (with eight scope choices: 2.1.1 gases, 2.1.2 aerosols, 3.1 cabinet, separate building, store in building, retail, workroom, use), `class_3_2_4`, `class_5_1`, `handler_6`, `cylinder_fern`, `cylinder_un`. Planned, not built: fumigant and vertebrate-toxic-agent handlers, 3.1 in stationary container systems, 3.1 use up to 450 L, SCS (existing tanks, dispensers, process containers). Why each section sits where it does: `data/CHOICES.md`. Authorisation per set: `data/authorisation.json`.

Not templated: the "ERP Checksheet.xlsx" and "Checksheet Stationary Container Systems T025 - SAT 201.xlsx" in `docs/20261117/` and `docs/20261019/` are source workbooks only.

---

## 2. Thresholds, rules and logic: what is encoded vs. only prompted

Legend: **Text** = the PS/regulation wording is in a sheet item and a human answers it. **Code** = the system computes or enforces it. Nothing below is **Code** unless stated.

| Topic | Text (sheet item, file) | Code / data |
|---|---|---|
| Trigger quantities (Schedule 9 table 4 etc.) | "Determine whether signs / extinguishers / ERP / secondary containment are required... record the quantities as compared to the threshold quantities" (`wks17-general` s4.1, s5.1, s6.1, s7.1). Class 3.2/4: "present in quantities specified in Table 2 of Schedule 9" (`wks17-class-3-2-and-4` s4.1). Class 5.1: "exceeds the threshold in Table 6 of Schedule 10" (`wks17-class-5-1-1-and-5-1-2` s1.1) | **None.** No threshold table exists anywhere. A grep of `apps/server/src` and `apps/mobile/lib` for `threshold` returns only a comment (`apps/mobile/lib/models/finding.dart:24`) |
| Authorisation limits (Appendix A): 2.1.1 <= 2,000 kg; 2.1.2 <= 100,000 L water capacity; 3.1 <= 10,000 L (use <= 450 L); 4.1.1 <= 2,000; 5.1.1 <= 30,000; 6/8 <= 5,000; tanks <= 60,000 L | Scope text in `authorisation.json` | **Stored, never enforced.** `limits` objects at `packages/checksheets/data/authorisation.json` (e.g. `location-6-8`, `location-2-1-1`); no reference to `limits` or `maxKg` in `apps/server/src` or `apps/mobile/lib`. Only whether the *set* is authorised is checked: `setAuthorised` (`apps/server/src/scope.mjs`) used at `apps/server/src/app.mjs:671` |
| Separation distances | Class 2.1.1 gases 11.19(2),(3),(5); 11.20(1)-(5) (100 kg / 300 kg / 1,000 kg bands, 1 m from drains); 11.22; 3.1 protected places 11.30, 11.34, 11.35; class 6/8 13.40-13.43, 17.28, 17.29; class 5 12.9, 12.12; SCS site plan 17.80 ("within 5 m of the legal boundary") | **None.** Items ask for "a record of the basis for the verification"; no distances are held |
| Segregation / incompatibility | 10.5 (class 2/3), 13.29 with Schedule 15 (class 6/8), 12.9(1)(b) with 12.1 definition (class 5), 10.24 (4.1.2) | **None.** No incompatibility matrix |
| Signage | 2.5(1), 2.5(2), 2.6(1), 2.6(3), 2.6(4); alt labelling 2.4 (SCS draft) | None. Photographs required as evidence (`records`) |
| Secondary containment | 13.30 / 10.30-10.33 / 17.102 (s7, six items; 13.3 was corrected to 13.30 in commit 60b47ae) | None. No capacity calculation |
| Emergency response plan | 12 items: 5.6(1), 5.7(2), 5.7(3)(a)-(d), 5.7(4), 5.8-5.12 | None. An ERP is evidenced by file upload; the "ERP Checksheet.xlsx" is not imported |
| Fire extinguishers | 5.3(1), 5.4(1), 5.5 (4 items). No numbers or ratings held | None |
| Certified handler | Class 6 handler assessment sheet (clauses 5-8), certificate lists name, class, lifecycles (storage, use, transport, disposal) | `substance.lifecycles` (`packages/db/migrations/010_substance_lifecycles.sql`); handler vs location vs cylinder `kind` per set (`apps/server/src/app.mjs:50`) |
| Tracking (hazardous substance tracking records) | Only as a handler knowledge item: 7(2)(b) "Tracking requirements for the substance (through all relevant life cycle phases), including the requirement to retain records" (`ch-class-6-handler-assessment` s3.2) | None for a client's tracking records |
| Inventory | ERP item 5.7(3)(d) "provides an inventory and compliant site plan" | The per-job substance list is the nearest thing (section 3 below). No client inventory |
| SDS | Handler item 7(2)(d) labelling and SDS; job evidence hint text "Current SDS for Abamectin" (`apps/mobile/lib/screens/job_screen.dart:906`) | `substance.sds_expiry date` column exists (`packages/db/migrations/002_instance_layer.sql:129`) and is **never read or written** by the server or the app |
| Hazardous areas | 10.6(1)(a) with AS/NZS 60079.10.1:2022 (class 2/3 s3; site plan s2.2) | Template revisions pin wording per inspection (open jobs keep rev 2; `docs/20261124-tatenda-standard/CHANGE_GRAPH.md` B1, B2) |
| Information, instruction, training of workers | 4.5, 4.5(2), 4.5(5), 4.5(6) (general s3) | Sheet answers only (see section 5) |
| Peer review | Reg 17.91 SCS jobs: `job.peer_review_required`, gate before issue | `apps/server/src/peer-review.mjs:54-69`; `app.mjs:1038-1039`; `roles.mjs` (peer_reviewer role). Assure Safety's own control, not a legal requirement (REGULATORY_ALIGNMENT row 11) |

Certification-process rules that **are** enforced in code or SQL:
- No certificate without an interest declaration (IPS 23(1)); every non-compliance needs a stated reason (IPS 21(1)(f)); no unassessed items (reg 13.39): `assert_can_issue_certificate`, `packages/db/migrations/013_scope_of_work_1019.sql:61-137`.
- "Granted" needs every non-compliance verified closed (reg 13.39): `apps/server/src/app.mjs:1042-1050`.
- Conditional needs a due date, no later than 3 months after issue (reg 6.24(2)): route at `app.mjs:1056-1067` and constraint `conditions_due_within_three_months`, `packages/db/migrations/014_conditions_due.sql`.
- Certificate must carry a number, a register number or an authorisation-prefixed number (IPS 8(1)(c)): CHECK `has_a_number`, `002_instance_layer.sql`.
- Photo provenance (IPS 21(4)): `ips_21_4_provenance` on `evidence`.
- Retention clock: expiry + 5 years, refusal + 5 years (`003_guards_and_events.sql:207-217`). `issue_plus_10y` for cylinders is defined but unused.
- Register entry due: issue + 21 calendar days, an approximation of 15 working days (`003_guards_and_events.sql:181-184`).
- Role gates (certifier, reviewer, viewer, admin, peer_reviewer): `apps/server/src/roles.mjs`.

---

## 3. Hazard classification handling

- **Stored.** `substance (id, hs_location_id, name, un_number, hsno_approval, hazard_class text NOT NULL, quantity numeric, unit text, sds_expiry date)` (`packages/db/migrations/002_instance_layer.sql:120-130`) plus `lifecycles text` (`010`). Substances belong to a hazardous substance location (`hs_location`), which belongs to a site and client.
- **Entered.** At "New job", one row per substance: name, hazard class (free text), optional lifecycles (`apps/mobile/lib/screens/jobs_board.dart:194, 403, 473-474`; server inserts at `apps/server/src/app.mjs:636-641` and `716-722`). Rows without a name or class are skipped. `un_number`, `hsno_approval`, `quantity` and `unit` are accepted by the API but the app's form only captures name, class and lifecycles; quantities were seeded for the demo client (`apps/mobile/lib/bootstrap.dart:50-53`).
- **Not validated.** `hazard_class` is any string. There is no HSNO/GHS class list, no mapping between HSNO class, GHS hazard class and UN class, no check that the class matches the sheet set.
- **Computed from it: nothing.** Quantity is not compared to a threshold or an Appendix A limit, not summed per class, and does not drive which sheet or section applies. Scope is chosen by the certifier at job start (set plus choices), not derived.
- **Printed.** Location certificate lists *every* substance on the location with class and "maximum quantity" (`app.mjs:1142-1161`; `packages/checksheets/lib/render-certificate.mjs:121-124`); the check sheet PDF prints `name (class, qty unit)` (`apps/server/src/export/checksheet-pdf.mjs:386`). The LCC PS requires only substances above threshold (REGULATORY_ALIGNMENT row 7: **Partial**).

---

## 4. Certificate types and what they print

| Kind | Sets | Renderer | Prints |
|---|---|---|---|
| Location compliance certificate | `class_6_8`, `class_2_3`, `class_3_2_4`, `class_5_1` | `packages/checksheets/lib/render-certificate.mjs`; data from `app.mjs:1125-1185` | Title; certificate and register numbers; issued to; PCBU legal name, postal address, NZBN, company number; location address and site details; substances (name, class, max quantity); decision-specific "issued under" and "certifies that" lines; requirements not met; conditions with "to be met by" date; issue, in-force and expiry dates; certifier name and authorisation number; signature image; reg 6.8 statement |
| Wording per decision and class | granted: reg 6.23 + class regulation; conditional: reg 6.24 "with the exception of..."; refused: "Given under regulation 6.23(2)... has not been issued" | `locationWording`, `render-certificate.mjs:230-270`, class to regulation map 10.34 / 12.17 / 13.38 (class_3_2_4 -> 10.36, `CLASS_REGULATION` at `:233-238`) | Fixed in commit `cab4baf` (20 Oct). The old `CERTIFICATE_DEFAULTS` (13.38/13.39) remain at `:272-277` as defaults. Not printed: trading name, position within workplace |
| Certified handler certificate (class 6) | `handler_6` | `packages/checksheets/lib/render-form-certificate.mjs` from the template's `sheet.certificate` | Applicant fields, table Name / Classes / Lifecycles, scope text, dates, certifier block |
| Cylinder importation (FERN, UNRTDG) | `cylinder_fern`, `cylinder_un` | same | PCBU fields, one column per cylinder batch (FERN, country, design standard, pressures, manufacturer, etc.), dates, certifier block |
| Refusal | any | A `certificate` row with `decision='refused'` plus a refusal notice | Requirements not met (open non-compliances by item and regulation). Open gap: IPS cl 11 (2023) 13-field notice, 15-working-day tracking (REGULATORY_ALIGNMENT row 3) |
| Stationary container system (reg 17.91) certificate | Not built. Draft sheet only; peer-review gate exists; scope and certificate content awaiting Tatenda (C5, 17 Nov) |
| Non-compliance report (NCR) PDF and ZIP bundle | all | `apps/server/src/export/ncr-pdf.mjs`, `bundle.mjs` | Items named by section and item |

Still open from REGULATORY_ALIGNMENT (19 Oct): expiry rule by class (12/36 months, reg 8.1/8.2) not enforced (app defaults +1 year, `job_screen.dart:1440`); authorisation limits not enforced; register entry event not built (`worksafe_registered_at` never set); no 6.23(3)(a) decision type or risk-assessment record; co-signature by the inspector not required (IPS 21(5)); no WorkSafe notification or competence record for relied-upon inspectors. Fixed since: certificate wording per decision and class, conditions due date (3-month rule), conditions-outstanding dashboard signal, 13.3 to 13.30 on class 6/8, AS/NZS 60079.10.1:2022 wording.

---

## 5. Training, worker competence, certified handlers

**Encoded:**
- General sheet section 3, "Information, instruction, and training" (reg 4.5, 4.5(2), 4.5(5), 4.5(6)): verify a process exists, information is provided, training records are kept and available, and equivalent experience is demonstrable. Answered per job; the "records" column asks for sample training records as evidence files. No training data is stored in tables.
- **Certified handler assessment** (`ch-class-6-handler-assessment`): the applicant block (name, DOB, application type: New / Renewal / Change of scope, scope of certification), PS clause 5 (identity, qualifications, practical knowledge, third-party assessment), clause 6 (classification numbering, UN Model Regulations, HSNO controls, poisoning symptoms, handling and disposal), clause 7 (controlled substance licence, **tracking**, labelling and **SDS**, PPE, **segregation**, exposure standards, packaging), clause 8 (precautions, emergency procedures, **ERP**, first aid). The subject data lives in `job.subject` jsonb and `job_unit` (`packages/db/migrations/009_subjects_units.sql`); the handler's classes and lifecycles are `substance` rows.
- Handler authorisations in `authorisation.json`: class 6 (excl. agrichemicals), fumigants, vertebrate toxic agents (regs 4.1, 13.9, 14.3), lifecycles disposal / storage / transport / use. Only class 6 has a sheet.
- Certifier's own authorisation: TST100250, expiry 2027-05-09, with the two conditions of authorisation (`authorisation.json`); `app_user.authorisation_number`.
- Roles and sign-off of the *inspector*: `inspection.conducted_by_id`, `supervised` (`apps/server/src/sync/apply.mjs:75-80`).

**Not encoded:** any record of a client's workers' training, of a handler's competence expiry or certificate validity period, of a unit standard (31290, 31291, 31293), of a training course, or a "competent person of 12 months or more" for reliance (REGULATORY_ALIGNMENT row 10, Unknown/Gap). No training content, no assessment quiz, no learning module.

---

## 6. Existing docs referencing training material or a "training guide"

- `docs/20261125/Training Guide Chemical Handling and Storage in NZ.pdf` and its text extraction `docs/20261125/training-guide.txt` (381 KB; untracked in git). Vertical Horizonz Group Limited, Issue 5, 24 March 2021, 88 pages, copyright reserved. It covers NZ unit standards **31290** (safe management and adverse effects), **31291** (hazardous substances relevant to Certified Handlers) and **31293** (safe handling, storage and disposal). Table of contents: Legislation (HSNO, HSWA); Classification (UN, GHS, HSNO decoding); Adverse effects; Control measures; **Inventory (template)**; **Safety Data Sheets (sections)**; **Information, instruction, supervision and training**; Labelling; Storage facilities; Hazardous areas; Signage; **Incompatibles requiring segregation**; Secondary containment; **Separation distances**; Transport; Application controls; PPE; **Tracking (tracking sheet and application record template)**; Disposal; Emergency management (HAZCHEM, equipment, ERP, spill response, decontamination); **Triggers for technical controls**; Compliance certificates.
- **No code, template or other doc in the repo references it.** A search for "training guide", "training-guide" and "Vertical Horizonz" outside that folder returned nothing. Its content is the natural source for the numbers the platform lacks (threshold triggers, segregation matrix, separation distances, inventory and tracking templates), but it is copyright-reserved third-party material.
- `docs/20261020/Recording (386) (1).txt`: a transcribed call about the process container check sheet (and unrelated trailing speech). No training content.
- "training" elsewhere in docs: only demo names in `docs/20261030-live-cleanup/CHANGE_GRAPH.md:84` ("Example Training/Importer Limited").
- Other docs consulted: `docs/GRAPH.md` (domain model; handler `kind`), `docs/PLAN-2026-09-10-bryan-call.md`, `docs/20261019/CHANGE_GRAPH.md` (C9: handlers class 6, fumigants, VTA), `docs/20261019/REGULATORY_ALIGNMENT.md` (the 18-row gap table above), `docs/20261019/E2E_REPLAY.md` (three replayed jobs, 0 server errors), `docs/20261124-tatenda-standard/CHANGE_GRAPH.md` (60079 edition). Memory note `open-findings-1019.md` points to the same two reports; several of its items are now fixed (see end of section 4).

---

## 7. Gaps worth knowing before building a training or knowledge layer

1. No machine-readable regulatory data: thresholds, separation distances and incompatibility pairs are absent; `limits` in `authorisation.json` is data without a consumer.
2. `hazard_class` is free text; no HSNO/GHS vocabulary, so nothing can be matched, summed or validated.
3. `sds_expiry` is a dead column; no SDS, inventory or tracking record model for clients.
4. Training is a checklist question about the client, not a record about people; no worker or handler competence tables.
5. The training guide is in the repo folder but wired to nothing.
6. Known wrong or stale references still open: `11.3` (should be 11.30) on class 2/3.1 s14; class 5.1 site-plan and secondary-containment refs (12.8(5)(b), 12.13-12.16); `13.34(5)(b)` appears on the general site-plan items for all classes (per-class view exists in `regulationRefsByClass`; confirm class 5.1 resolves to 12.8(5)(b)).
