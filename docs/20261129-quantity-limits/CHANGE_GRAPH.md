# Change graph: stop certification over the authorisation limits (29 Nov 2026)

**Source.** Bryan (WhatsApp, 29 Nov 2026, 1:16 pm), answering "If a site is over your limit, should the app stop the certificate or just warn you?": "The app should stop certification if quantities exceed authorisation limits."

## 1. The ask

| # | Ask | Status |
|---|---|---|
| Q1 | Stop (not warn) a certificate when the site's quantities exceed Bryan's WorkSafe authorisation limits | Plan; needs quantity capture first (F1) and three answers (below) |

## 2. Today (verified)

| Node | file:line |
|---|---|
| The authorisation register, with structured limits per entry | `packages/checksheets/data/authorisation.json` |
| Class 6/8: `{maxKg: 5000, maxL: 5000}`; 3.1: `{maxL: 10000, maxUseL: 450}`; 2.1.1: `{maxKg: 2000}`; 2.1.2: `{maxWaterCapacityL: 100000}`; 4.1.1: `{maxKg: 2000, maxL: 2000}`; 5.1.1: `{maxPackagesKg, maxPackagesL, maxStationaryL: 30000}`; existing tanks `{maxPerTankL: 60000}`; some `{}` | same file, lines ~59-176 |
| A sheet set (or a scope choice) names its authorisation key | `packages/checksheets/data/sheet-sets.json` |
| Server checks only that the key exists; nothing reads `limits` | `apps/server/src/scope.mjs:24-31`; `app.mjs:672` |
| Substances per location: `hazard_class` text, `quantity numeric`, `unit text`, both nullable | `packages/db/migrations/002_instance_layer.sql:120-130` |
| **The New job form captures substance name, class and life cycles, not quantity or unit** | `apps/mobile/lib/screens/jobs_board.dart:202-204, 404-428, ~523` |
| Issuance check: `blockers` stop grant and conditional; `grantBlockers` stop a grant only | `app.mjs:971-1010` |
| Certificate POST re-checks on the server, 422 `{error, clause}` | `app.mjs:1046+` |
| The app shows `clause: reason` for every blocker; no app change needed for a new one | `job_screen.dart:1378`, `api_client.dart:350` |

## 3. Found along the way

- **F1.** Quantities are not captured for new jobs, so `quantity` is null on most rows. A stop built today would have nothing to compare, or, if "unknown" counted as over, would block every certificate. Capture must come first.
- **F2.** Several limits cannot be tested from the substance list: `maxUseL` (in use, not stored), `maxWaterCapacityL` (cylinder water capacity), `maxPerTankL` (per tank), 5.1 packages vs stationary tanks. They need their own figures.
- **F3.** Units are free text. Only kg and L can be compared; "tonnes", "m³" or "drums" cannot.
- **F4.** Every job makes its own location (landing F4), so a site's substances are per job: the check reads the job's own location, which is the right unit for the certificate.

## 4. Graph

```mermaid
graph LR
  AUTH[authorisation.json limits] --> RULE[quantityCheck set, substances]
  SET[sheet set / scope choice → authorisation key] --> RULE
  SUB[substance rows of the job's location<br/>quantity + unit] --> RULE
  FORM[New job form + Site block:<br/>quantity and unit per substance] -.F1.-> SUB
  RULE --> IC[issuance-check: blockers]
  RULE --> POST[POST certificate: 422]
  IC --> UI[Issue screen: clause and reason]
  RULE -.unknown quantity.-> Q2((Bryan Q2))
  RULE -.F2 limits.-> Q3((Bryan Q3))
```

## 5. Decisions (proposed)

- **B1. Capture first.** Quantity (number) and unit (kg / L picker) on each substance row of the New job form and the job's site block. Additive: the columns exist. *If wrong:* the fields stay optional.
- **B2. The rule is one pure function** `quantityCheck(set, choices, substances)` in `scope.mjs`, next to `outcomeCheck`, with unit tests: for the job's authorisation key, add up the substances' quantities by unit (kg and L separately) and compare with `maxKg` / `maxL`. Over → a **blocker** (stops grant and conditional), clause "IPS 8: outside the WorkSafe authorisation", naming the total, the limit and the substances. Also enforced in the certificate POST (422), so an old app cannot get round it.
- **B3. Only like units are compared.** A unit other than kg or L, or a limit kind from F2, is not guessed: the check says it could not test it (a warning) until Bryan answers Q3.
- **B4. A refusal is never stopped.** Refusing work over the limit is legitimate (and the right outcome).

**Step back: what legitimate case does this block?**
- A site with no quantities recorded (every job today): blocking it would stop all work. Hence Q2, and the proposal to **warn** until it is answered.
- A site that holds substances across several classes, only some under this authorisation: only the substances in the authorised class family count (by `hazard_class` prefix). This mapping needs care for 6.1/8, 3.1 vs 3.2, and 2.1.1 vs 2.1.2.
- A WorkSafe-approved exception or a second certifier sharing the site: none known; the stop names the clause so Bryan can see why.

## 6. Questions for Bryan

1. **Total or per item:** is each limit (e.g. 5,000 kg or 5,000 L for classes 6 and 8) the total of all those substances at the location, added together? Or per substance, or per container?
2. **No quantity recorded:** if a substance has no quantity entered, should the app stop the certificate until it is, or warn you?
3. **The other limits:** class 3.1 "in use" 450 L, class 2.1.2 water capacity, existing tanks 60,000 L per tank, and class 5.1 packages vs stationary tanks. Should the app ask for these figures separately, so it can check them too?

## 7. Phases

| Phase | What | Waits on |
|---|---|---|
| A | Capture quantity and unit (B1) + tests | owner's go |
| B | `quantityCheck` (B2-B4) + issuance blocker + POST 422 + tests | Q1, Q2 (Q2 decides block or warn on unknowns) |
| C | The other limits (F2) | Q3 |
| Deploy | With the rest | owner's word |

## Adviser round 1 (on the plan) and what changed

| # | Point | Change |
|---|---|---|
| 1 must | `hazard_class` is free text ("3.1B, 6.1D, 8.2B", "Class 6"); a prefix cannot map it to a limit | **Dropped summing substances** (see 14). |
| 2 must | `class_2_3` has no single key: eight choices over three keys | The check runs per chosen scope. |
| 3 must | 3.1's 10,000 L is per store / building / SCS, not per location | Limits sit on the scope choice; Bryan states the figure per arrangement. |
| 4 must | 3.2, 4.1.2 and 5.1.2 are in sets but not on the register | No check for them; the open register question stays with Bryan. |
| 5 must | Existing jobs cannot be given a quantity (site block insert-only; substances card read-only) | The figure is a job field set by the existing `job.subject.set` event, so it works on old jobs. |
| 6 must | The certificate reads substances live: editing after issue would rewrite it | The checked figure lives on the job, frozen with the certificate; edits after issue refused. |
| 7 must | Over-limit site: refused, or referred to another certifier? | Asked of Bryan (B4 dropped until then). |
| 8 | Peer review would not lapse when the figure changes | Required job fields are already in the peer-review snapshot. |
| 9 | "5,000" (with a comma) would be a 500 | Validated (number ≥ 0, kg or L), 400 with a clause. |
| 10, 15 | "5,000 kg or 5,000 L" is ambiguous; ask with worked examples | Questions rewritten below. |
| 11 | The certificate prints "maximum quantity", not stock on the day | The field is "Maximum quantity at this location". |
| 12 | Keep it out of the DB guard | Server route only, like the scope and peer-review checks; a test that the POST returns 422. |
| 13 | Stop earlier | The same check shows as a warning on New job and the job page; it stops at Issue. |
| 14 could | **Simpler: one declared figure per limit, as a required job field** (`requiredSubject`, `scope.mjs:129`) | **Adopted.** No class parsing, no unit guessing; "not entered" is a missing required field. |
| 16 | Sets with no limits stay silent | Yes. |

## Revised plan

- **B1'.** For each chosen scope with a limit, the job asks for the **maximum quantity at this location** (number + kg or L), as a required field like the other certificate fields. Entered on New job or the job page; recorded by `job.subject.set` (audited).
- **B2'.** `quantityCheck(set, choices, subject)` in `scope.mjs`: each figure against its limit. Over → a blocker (grant and conditional), clause "IPS 8: outside the WorkSafe authorisation", naming the figure and the limit. Missing → per Bryan's Q3. The certificate POST returns 422 the same way.
- **B3'.** Frozen with the certificate; refused once issued.

## Questions for Bryan (revised, plain)

1. A store holds 4,000 kg of class 6.1B and 3,000 L of class 8.2B. Is that over your 5,000 kg or 5,000 L limit for classes 6 and 8?
2. For class 3.1, is the 10,000 L for each store (or building, or SCS) on its own, or for the whole site?
3. If the maximum quantity has not been entered, should the app stop the certificate until it is?
4. When a site is over your limit, do you refuse it, or refer it to another certifier?

## Phases (revised)

| Phase | What | Waits on |
|---|---|---|
| A | Declared maximum per limited scope (B1') + validation + tests | owner's go; Q1-Q2 shape the fields |
| B | The stop (B2', B3') + tests | Q3, Q4 |
| Deploy | With the rest | owner's word |

## Built (29 Nov; owner: "do all you can … on the side of action")

Decided without waiting, reversible, on the register's plain wording:
- Each figure is checked against its own limit (kg against `maxKg`, L against `maxL`). If Bryan's answer to Q1 is "added together", the check tightens; nothing else changes.
- Class 3.1: one figure per chosen arrangement (building or external store; store inside a building; in use); cabinets, retail and workrooms ask for none.
- **Over a limit: stopped** (issuance blocker for grant and conditional; certificate route 422, clause IPS 8). **Not entered: a warning**, so no job in progress is blocked today (Q3). **A refusal is not stopped** (Q4 may refine).
- The figures are job fields (`job.subject.set`): they work on existing jobs, freeze with the certificate (the event refuses changes once issued), are in the peer-review snapshot, and must be numbers ("5,000" accepted).

Files: `apps/server/src/scope.mjs` (`quantityFields`, `quantityCheck`), `app.mjs` (issuance check, certificate route, job payload), `sync/apply.mjs` (number check), `peer-review.mjs` (snapshot); app `widgets/quantities_card.dart`, `models/job.dart`, `screens/job_screen.dart`.

Tests: `apps/server/test/quantity.test.mjs` (8 steps, written first, red then green); `apps/mobile/test/quantities_test.dart` (2). Server 26 suites green; app 254 tests green.

## Adviser round 2 (on the diff) and what was done

| # | Point | Done |
|---|---|---|
| 1 must | A stored figure that is not a number only warned, so the stop could be skipped (New job wrote `subject` unchecked) | Not a number is a **stop** (blocker and 422); New job refuses it (400, IPS 8). Tests for both. |
| 2 | The location certificate prints per-substance quantities, not the declared figure | **Question for Bryan** (below). |
| 3 | The card could lose typed figures on a reload | Keyed on the saved figures, not the map identity. |
| 4 | Peer review lapsed on format ("5,000" vs "5000") | Hashed by value; empty figures left out. Existing approvals unchanged (no figures yet). |
| 5 | Entering a first figure on an approved job lapses its approval | By design; told to the owner. |
| 6 | "1,5" read as 15; arrays accepted | Only a string or number; commas only as thousands groups. Test. |
| 7, 8 | Old class 2/3 jobs ask for every figure; class 3.2-only jobs ask for 4.1.1 | Harmless while "not entered" warns; the hint says "0 if none". Revisit with Bryan's Q3. |
| 9 | Tests that passed while broken | Refusal asserts a 422 with another clause; class 2/3 route case; invalid stored case. |
| 10-13 | Wording, empty keys, unused field, repeated unit | All done. |

**Question for Bryan:** the certificate shows a maximum quantity for each substance (from the substance list). Should it show the figure you enter for your limit instead (for example "Maximum quantity, classes 6 and 8: 4,800 kg")?
