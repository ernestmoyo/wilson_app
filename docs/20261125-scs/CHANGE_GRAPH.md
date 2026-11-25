# Process containers (stationary container systems) into the platform — 25 Nov 2026

Owner: "yes" (25 Nov) to building the process container job type, after Bryan's last answer ("Yes can sign").

## 1. The asks

| # | Ask (source) |
|---|---|
| C1 | A job type for one process container, checked against the **r1** sheet (Tatenda, 23 Nov: "use Ernest's more detailed r1 docs … put in all the additional information"). |
| C2 | One container per job; every job peer reviewed (Tatenda, 17 Nov: Q7, Q8). |
| C3 | Process containers only for now; existing tanks and dispensers later, each on its own sheet (Tatenda, 17 Nov: Q6). |
| C4 | Grant or refuse only: no conditional certificate (r 6.24 is for locations only). |
| C5 | The certificate shows r 17.97(1)(a)–(j). |
| C6 | Site plan: the 17.80 section (§3) applies, and the location section (§2) does not (17 Nov B4). |
| C7 | Bryan certifies on "unknown — estimated" nameplate data (25 Nov). The sheet already says so (B-15), so this needs no change. |

## 2. The system today (file:line)

- **Sets**
  - `packages/checksheets/data/sheet-sets.json` has kinds location, handler and cylinder. There is no SCS set; a `planned` entry names "existing tanks, dispensers, process containers".
  - A draft set exists: `drafts/sheet-sets.scs.json` (kind `container`, templates [scs-process-containers, site-plan], omit site-plan §2, peerReview always).
- **Template**
  - The draft `drafts/scs-process-containers.template.json` is T025-based (3 sections, 18 items). It has `sheet` meta: kind container, a 30-row subjectBlock and a declaration. `sheet.certificate` is null.
  - The r1 content is in the sibling `wilson_process_containers/packages/checksheets/generated/scs-process-containers.template.json`. It has 14 sections and 56 items (S1–S2 screening, A1–A7 all containers, B1–B3 pre-2006, C1–C2 outcome) and no `sheet` meta.
  - Its header (source.json) lists the 17.97 identity fields.
- **Authorisation:** `authorisation.json` already has `scs-process-containers` (r 17.91(2)(e)).
- **Scope** (`apps/server/src/scope.mjs`):
  - choices, omit (`not_chosen`) and notInScope;
  - `peerReviewFor` already supports `"always"`, with the flag locked;
  - a set with choices needs at least one picked.
- **Create:** `POST /api/jobs` (`app.mjs:657-690`) stores `subject` JSON (label→value) and units. `job.subject.set` (`sync/apply.mjs:489`) edits the subject later.
- **Kind switches in the app** (all fall back to location):
  - `jobs_board.dart:359-375, 400, 416, 456-462, 1241, 1287`;
  - `job_screen.dart:430, 704`;
  - `models/job.dart:94, 179-180, 228`;
  - `widgets/ui.dart:328`.
- **Kind switches on the server:** `kindFor` (`app.mjs:50`), `app.mjs:900` label, and `export/checksheet-pdf.mjs:277/285/374`.
- **Generated Dart kind type:** `generate.mjs:117` and `:325` (`isLocation`); `kSheetSets` at `:495`.
- **Outcome:**
  - `POST /api/jobs/:id/certificate` (`app.mjs:1036-1112`) accepts granted, conditional and refused for every kind.
  - `issuance-check` (`:975`) returns `canIssueConditional`.
  - The app's dropdown (`job_screen.dart:1481-1486`) offers all three, and its default (`:1436`) is conditional when it cannot grant.
- **Certificate:**
  - A non-location kind goes to `fetchFormCertificateHtml` (`app.mjs:1188`) and then `render-form-certificate.mjs`, built from `meta.sheet.certificate` of `set.templates[0]`.
  - It prints subject fields, date labels and the signature.
  - **It ignores the decision**, so a refused job would print as a certificate.
  - Expiry comes from the app (default issue + 1 year, `job_screen.dart:1440`).
- **Pending guard:** `003_guards_and_events.sql:101` says "reg 13.39: … pending" for every kind.

## 3. Found while reading

- **F1:** The form certificate ignores `refused`. A refused cylinder or handler job would also print as a certificate. This bug already exists, and SCS makes it reachable for a peer-reviewed SCS refusal.
- **F2:** The pending guard cites reg 13.39 (a class 6/8 location rule) for every kind.
- **F3:** The draft SCS template is T025-based, which Tatenda superseded with r1 on 23 Nov.
- **F4:** The r1 Part C item C-03 gives SCS validity periods: 1 year, or 5 years for some types (SWI-18 Sch Pt 2). The app's default expiry of issue + 1 year is right for some containers and wrong for others.
- **F5:** `live_server_test.dart:65` pins 6 templates against a live server. That is already stale (there are 9). It is not run in CI; noted, not touched.

## 4. Graph

```mermaid
graph LR
  R1[r1 template, 56 items] --> T[data/scs-process-containers rev 1<br/>+ sheet meta + certificate]
  DRAFT[draft sheet meta: subjectBlock, declaration] --> T
  T --> GEN[npm run gen: TS, Dart, seed SQL]
  SET[sheet-sets.json: scs_process_containers<br/>kind container, peerReview always,<br/>choices new / pre-2006, omit site-plan §2] --> GEN
  GEN --> SRV[server: kindFor, label, PDF columns,<br/>conditional refused for container]
  GEN --> APP[app: New job dialog, icon, labels,<br/>outcome dropdown without conditional]
  T --> CERT[render-form-certificate:<br/>17.97 fields; refusal notice]
  SRV --> CERT
  SET --> SCOPE[scope.mjs: unchanged]
  MIG[migration: guard message per kind] -.-> SRV
```

## 5. Decisions

| # | Decision | Why | If wrong |
|---|---|---|---|
| B1 | New template `scs-process-containers` rev 1 in `data/`. Sections and items are r1's 56, verbatim. `sheet` meta comes from the draft (kind container, declaration, scope, document control). The subjectBlock is the draft's PCBU rows plus r1's container rows (17.97 keys). A new `sheet.certificate` holds the 17.97 fields. | Tatenda chose r1; the draft has the platform wiring. | New revision via adopt. |
| B2 | Set `scs_process_containers` (kind `container`), templates [scs-process-containers, site-plan], omit site-plan §2, `peerReview: "always"`, authorisation `scs-process-containers`. **Choices:** "Installed from 1 July 2006" (no sections) and "Pre-2006 (existing) system" (r1 B1–B3, ordinals 10–12). | Part B is pre-2006 only. The existing choice mechanism drops the rest without new code. | Edit the set; open jobs keep their scope. |
| B3 | Keep Part C (C-01…C-07) as assessed items. | They are r1 content, and every one is answerable at issue (C-05 says "diary the date at issue"). | Mark them notInScope. |
| B4 | `planned`: the entry becomes "existing tanks and dispensers". | C3. | Text only. |
| B5 | Kind `container` everywhere the app or server switches on kind. Label "Process container"; icon a tank; visit label "Start inspection"; display name from "Container ID / Name"; a locked peer-review tick. | C1, C2. | Revert. |
| B6 | Outcome: the server rejects `conditional` for kind container (422, clause r 6.24(1)). `issuance-check` returns `canIssueConditional: false`. The app offers granted/refused only and defaults to refused when it cannot grant. | C4. | Remove the check. |
| B7 | Certificate: `sheet.certificate` prints the 17.97(1)(a)–(f) subject fields; issue and expiry dates (g, h); and certifier name and record number (i, j) from the signature. **A refused job renders a refusal notice for every form kind** (F1): reasons = open non-compliances, r 6.23(2). | C5, F1. | Revert the renderer. |
| B8 | Expiry is entered by the certifier as today. The issue dialog for a container shows C-03's validity rule as a hint. No auto-calculation, because it depends on type, size and monitoring. | F4; the certifier's judgement. | Add a calculator later. |
| B9 | F2: a new additive migration replaces the guard function so the message names the IPS requirement (IPS cl 21(1)(c)), not reg 13.39. | A wrong citation for every non-class-6/8 job. | The next migration restores it. |
| B10 | No live data change. The seed inserts the new template and the site-plan rows it already has, and nothing existing moves. | Additive. | Remove the set (the template stays, unused). |

## 6. Questions

None blocking. Every row above follows from answers already given, or from the regulations.

## 7. Phases

1. Tests first (red):
   - server: `test/scs.test.mjs`. It covers:
     - creating a job on the set (subject, peer review locked on, choice required);
     - pins and exclusions (Part B only when pre-2006; site-plan §2 omitted, §3 kept);
     - conditional refused with 422;
     - issuance-check;
     - the certificate HTML shows the 17.97 fields;
     - a refused job renders a refusal notice;
     - the pending-guard message.
   - app: widget tests for the New job dialog (kind container, locked peer review) and for the outcome dropdown without conditional.
2. Build B1–B9.
3. Prove: the full server suite, flutter analyze and test, checksheets verify, the web build, and a local browser walk.
4. Adviser on the diff.
5. Deploy on the owner's word.

## Adviser round 1 (on the plan) and what was done

| # | Point | Done |
|---|---|---|
| 1 | The live guard message is in 013, not 003 | Migration 019 copies 013's function body exactly; only the message changes (reg 13.39 → IPS 21(1)(c)). Checked with diff. |
| 2 | Blank 17.97 fields could issue | `outcome.requiredSubject` and `requiresExpiry` on the set. `outcomeCheck` (scope.mjs) returns 422 r 17.97(1) / (1)(h) on a grant. Issuance-check lists them as `grantBlockers`; a refusal is not blocked. |
| 3 | The draft meta was T025's | Columns, title, banner and scope were rewritten for r1. The subject block is built afresh (PCBU rows + r1 container rows); no "Roof Type". |
| 4 | Order and citation of the conditional block | Checked right after the peer-review gate. Grant over an open NC on a container: "refused, not granted", r 6.23(2). The location wording is unchanged. |
| 5 | Q9 logged as pending | Decided from r 6.24(1): conditional certificates are for hazardous substance locations only. |
| 6 | r 6.23(3)(a) path | No code. The certifier records the item as compliant with the reason (adverse effect avoided), as r1 C-02 says. |
| 7 | Part C §C2 cannot be answered honestly before issue | **C2 (ordinal 14) is omitted** from every job on the set. The issue dialog (expiry with the C-03 rule shown), r 17.97 enforcement and `worksafe_register_due` cover it. C1 (decision) stays. |
| 8 | Kind readers missed | `sheet_view` (container uses the location columns and keeps the subject block), `checksheet_screen` tab label, `job.dart` subject line and NC ref, `Wording` names, PDF title, `app.mjs` label. Site-plan tab renders on the location path (checked in the browser). |
| 9 | Subject seeding | New job sends the sheet's own labels: Legal Entity Name, Site / Location Address, Container ID / Name, substances, Manager Name. Issue dialog defaults read them. |
| 10 | Certifier (i), (j) and the refusal | Signature name/number from the certificate holder. Date labels are case-tolerant. **A refused form job renders a notice under r 6.23(2)**: no "certifies that", no validity dates, no conditions; requirements not met listed. This also fixes cylinder and handler refusals (F1). |
| 11 | Both choices picked | `choicesExclusive`: the server refuses two picks and the app's chips act as pick-one. The verifier allows an empty choice only on such a set. |
| 12 | Tests that break | `api.e2e` 204 → 260 items; `widget_test` 9 → 10 templates; `fake_server` gets the set. |

**Also found while building:**
- **F6:** r1 item A-25 cited AS/NZS 60079.10.1:2009 (r1 predates SL 2026/207). Corrected in rev 1, with `source.corrections`, to 2022, or 2009 where Schedule 1 cl 56 applies. The sibling repo's r1 still says 2009.
- **F7:** PGlite returns DATE as a JS Date, so form certificates printed "Wed Nov 25" locally. Live (pg) parses DATE as text. The renderer now takes either.

## Results (25 Nov)

- **Server:** 23 suites green, including the new `scs.test.mjs` (9 steps):
  - set, choices and peer review;
  - exclusions for new and pre-2006 jobs;
  - issuance-check;
  - conditional refused;
  - 17.97 fields and expiry;
  - grant certificate (a)–(j);
  - refusal notice;
  - guard citation.
- **App:** 208 tests green, including `container_job_test.dart`. Flutter analyze: the one pre-existing info only. Checksheets verify OK. Web build done.
- **Browser walk** (local, PGlite):
  - New job → Stationary container system: "Pick one" chips, pre-2006 picked, peer review shown on and locked, container ID label.
  - Created; the hub shows the r 17.97(1) grant blocker for capacity, design code and year.
  - Start site inspection opens the tabs "Process container · 51" and "Site Plan · 15", with the subject block pre-filled.
  - The r1 items are in the location columns.
  - Site plan shows §1 Common and §3 Stationary container system (§2 left out).
- **Not verified:** the certificate PDF/print in a browser (HTML checked by test); the iPad layout.

## Adviser round 2 (on the finished diff) and what was done

| # | Point | Done |
|---|---|---|
| 1 must-fix | The certificate prints from the live subject: it could be blanked after issue, or changed after peer approval | `job.subject.set` is refused once a certificate exists. For sets with `outcome.requiredSubject`, the r 17.97 fields are in the peer-review snapshot, so a change lapses the approval; other fields and other kinds are unaffected. Tested both. |
| 2 | The handler signature lost its post-nominals | The template's line is kept when it already names the holder. Tested. |
| 3 | A refused handler or cylinder still printed scope and issuer wording | Suppressed on a refusal. Tested for the handler and FERN templates. |
| 4 | A refusal with nothing to state failed at the DB check | 422, r 6.23(2): "type them". Tested. |
| 5 | The expiry check was loose | A real calendar date, after the issue date. Tested 2027-02-31 and before-issue. |
| 6 | The NCR offered a condition for every kind | The wording follows the set's decisions (HTML and PDF). Tested. |
| 7 | Two sources for r 17.97(1)(d) | The Substances card now says the certificate prints the sheet's field. The New job dialog seeds it once. |
| 8 | The hint cited omitted item C-03 | Reference dropped. "Start site inspection" is kept: IPS 15(2)(e) requires a site visit for an SCS certificate. |
| 9 | Test gaps | The issue-dialog decisions are covered at the model level plus the server 422. The import route shares `validateChoices`. |

**Re-run:**
- Server: 23 suites green (`scs.test.mjs` now 14 steps).
- App: 208 green; analyze clean except the pre-existing info.
- Checksheets verify OK; web rebuilt.

**Deploy effect on live:**
- Migration 019 replaces one function (the message only).
- The seed adds the `scs-process-containers` template.
- No existing row changes.
- The new set appears in New job.
