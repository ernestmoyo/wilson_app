# Change graph: live cleanup, keep the real clients (30 October 2026, revision 2)

Source: owner, 30 Oct 2026: Tatenda and Bryan have started real work on live;
keep the real clients, **delete** the demo set ("hard delete ok"), keep
everything Tatenda added. Tatenda, same day: a way to delete a job created by
mistake; the class field must be a required choice. Revision 1 (archive only)
is overruled by the owner; its B3 purge design is now the basis.

Method: graph approach, steps 1–5. **No agent has read, written or connected
to live.** The live inventory below was run read-only by the coordinator with
the owner's yes (`inventory.sql` in this folder). Everything else is from the
repo and the local PGlite suite (`npm test -w apps/server`, 17 files green, 30
Oct). Per `CLAUDE.md`: live changes go through the app or its API, never raw
SQL; `.env.local` is never loaded by an agent.

## 1. The asks

| # | Ask | Source |
|---|---|---|
| C1 | Keep the real clients: #1 Argenta Manufacturing Limited (job 1, G2 Chiller, 4 evidence), #20 "Argenta" (job 20, G2 Chiller, Matakohe), #21 Fluidex (jobs 21–25, 8 evidence) | owner, Tatenda ("Fluidex and argenta are needed") |
| C2 | **Hard delete** the demo set: clients #3–#19 ("Demo …"), 17 jobs (3–19), 3 evidence rows (jobs 10, 17, 18), 8 certificates (jobs 5, 9, 10, 11, 12, 13, 17, 18) | owner + Tatenda ("remove the demos") |
| C3 | A way to delete a location/job created by mistake: Fluidex jobs #23 and #24 "Wash plant - Ground floor", class_6_8, 30 Oct 16:26/16:30 NZ, stage site_inspection, 0 evidence; #25 is the intended class_5_1 job | Tatenda (pending her confirmation of 23 and 24) |
| C4 | The class (check sheet set) must be a required selection, not a default | Tatenda |
| C5 | Noted, **not in this change**: by-client alphabetical view with every location under one company; clearer "By client" vs "All jobs" (`jobs_board.dart:791-796`); a standards library (licensed AS/NZS copies) | Tatenda |

Live on 30 Oct: 20 clients (no #2), 24 jobs, 15 evidence rows, 8 certificates,
1060 sync events, 5 users. Every Fluidex event is under user 1 "Bryan Wilson":
Tatenda works on Bryan's login (F10).

## 2. The system today (file:line)

### 2a. What hangs off a client and a job

`client` (`packages/db/migrations/002_instance_layer.sql:80-92`): no
`created_by`; `archived_at`, `archived_by` from `012:9-10`.

| Table | FK | On delete of parent | Where |
|---|---|---|---|
| `contact` | `client_id` | CASCADE | `002:94-96` |
| `site` | `client_id` | CASCADE | `002:104-106` |
| `hs_location` | `site_id` | CASCADE | `002:112-114` |
| `substance` | `hs_location_id` | CASCADE | `002:120-122` |
| `job` | `client_id`, `hs_location_id` | **none** | `002:134-137` |
| `job_stage_transition` | `job_id`; `actor_id` | CASCADE | `002:150-155` |
| `communication` | `job_id`; `recorded_by` | CASCADE | `002:164-173` |
| `interest_declaration` | `job_id`; `certifier_id` | CASCADE | `002:181-184` |
| `inspection` | `job_id` CASCADE; `hs_location_id` **none**; signers | | `002:197-205`, `005:19-22` |
| `inspection_template`, `inspection_section_excluded` | `inspection_id` | CASCADE | `002:226-228`, `013:26-28` |
| `finding` | `inspection_id`; `decided_by` | CASCADE | `002:233-243` |
| `corrective_action` | `finding_id` | CASCADE | `002:263-271` |
| `evidence` | `job_id` CASCADE; `inspection_id`/`finding_id` SET NULL; `supersedes_id` self, **none**; `uploaded_by`, `reviewed_by` | | `002:282-286`, `015:14-32` |
| `evidence.storage_key` | Vercel Blob `evidence/<sha256>.<ext>` | **no FK; content-addressed; one object per distinct bytes, shared across rows and clients** | `apps/server/src/app.mjs:1581`, `:270` |
| `certificate` | `job_id` UNIQUE, `inspection_id`, `certifier_id`, `issued_by` | **none** | `002:342-354`, `016:46` |
| `certificate_condition` | `certificate_id` | **none** | `016:75-82` |
| `retention_clock` | `job_id` CASCADE; `certificate_id` **none** | | `002:390-393` |
| `job_unit` | `job_id` | CASCADE | `009:13-15` |
| `peer_review`, `peer_review_comment` | `job_id`, `finding_id` | **none** | `016:51-68` |
| `sync_event` | **no FK**: `payload` jsonb carries `jobId` / `inspectionId` / `clientId`; `user_id → app_user`; `result` jsonb | | `004:22-35`, `008:9`, `011:11` |
| `event` (hash-chained, append-only) | | UPDATE/DELETE refused by trigger `003:317-328` | never written by the server (only `packages/db/test`) |

### 2b. Mutations today

| Mutation | Where | Role |
|---|---|---|
| `client.archive {clientId, archived}` | `apps/server/src/sync/apply.mjs:445-457` | certifier/admin (`roles.mjs:24-32`) |
| Archive UI | `apps/mobile/lib/screens/jobs_board.dart:505-556`, `:916-920` | |
| Delete of any client / job / evidence / certificate | **none**. Only `DELETE FROM job_unit` (`apply.mjs:424`) and a Blob object removed on a hash mismatch before it is on record (`app.mjs:1621-1633`); backend `remove(key)` exists for disk (`app.mjs:226`) and Blob (`:270`, `del`) | |
| People | deactivate only (`app.mjs:1232-1265`); every audit column references `app_user`, so no person can ever be deleted | |

### 2c. Readers

| Reader | Behaviour | Where |
|---|---|---|
| Board `GET /api/jobs` (+ `?archived=1`) | one row per job, joined to client | `app.mjs:506-540` |
| Dashboard reminders (8) + Recent activity | skip archived clients; activity LEFT JOINs job/client from the payload | `app.mjs:1283-1352` |
| Job hub, issuance check, certificate.html, NC report, PDF, ZIP, send | by job id, unfiltered | `app.mjs:667`, `:894`, `:1139`, `:1402`, `:1419`, `:1475-1481` |
| Evidence bytes | served while **any** `evidence` row names the key | `app.mjs:1645-1652`, `:1672` |
| New job class | Flutter default `var classKey = 'class_6_8'` (`jobs_board.dart:198`), dropdown `initialValue: classKey` (`:240`), posted at `:446`; server default `b.classKey ?? 'class_6_8'` (`app.mjs:603`) and on import (`:1519`) | |

## 3. Found while reading

- **F1.** No `created_by` on `client` / `job`; `POST /api/jobs` is a REST write, not an event (`app.mjs:598-627`), so creation leaves no audit row.
- **F2.** Every web install shares device id `web-demo-001` (`app.dart:33`): only `sync_event.user_id` separates people.
- **F3.** Demo names that can reach live from this repo: "Demo Limited", "Demo Multi-User Limited" (DEMO loader and 11–13 Sept runs), "Example Training/Importer Limited" (`live_forms_test.dart:70`, `:175`). Names are a hint; the delete list is by id (§7).
- **F4.** The DEMO button (`bootstrap.dart:145-159`) creates "Argenta Manufacturing Limited / G2 Chiller / 2 Sterling Avenue" from Bryan's real workbook; live #1 is that or the owner's replay. Kept either way.
- **F5.** Argenta is two client rows (#1 and #20 "Argenta", 1d Matakohe, Assure's own address). Tatenda wants both; whether #20 is a second site or the same company is open (Q3). A merge is an `UPDATE job SET client_id` with no event type: a separate change.
- **F6.** Placeholder logins id 2 "Document reviewer" and id 3 "Viewer" exist on live (`008_roles_audit.sql:21-24`); sign-in only if their env passcodes are set (`auth.mjs:39-55`).
- **F7. Recent activity would resurrect purged jobs.** `app.mjs:1320-1333` filters `cl.archived_at IS NULL` through LEFT JOINs; an event whose job is gone yields `cl` NULL, `NULL IS NULL` is true, and the orphan lists with no client. Fixed in B5.
- **F8.** Archive does not block writes (`apply.mjs` never checks `archived_at`). Stays open; the demo set is being deleted instead.
- **F9. Blob objects are shared by content.** Query 5 of `inventory.sql` lists keys used by more than one client; a purge keyed by job or client must leave any key another surviving row names. Also: a DB restore cannot bring a Blob object back, so Blob removal is the one truly irreversible step (B8).
- **F10. Tatenda uses Bryan's login.** All Fluidex events are `user_id = 1`. The audit trail (IPS 21(5), 22) then names the wrong person, and `evidence.captured_by_name` prints "Bryan Wilson" on her photos (IPS 21(4)). She has (or should get) her own person on the People screen; not part of this change but should be fixed before more real work (Q6).
- **F11.** Job created with the wrong class cannot be corrected: `class_key` has no event; `inspection.open` pins the templates (`apply.mjs:71-117`). Hence C3 (delete) and C4 (require the choice).

## 4. The graph

```mermaid
graph TD
  C[client] --> CT[contact]
  C --> S[site] --> L[hs_location] --> SB[substance]
  C -->|no cascade| J[job]
  L -->|no cascade| J
  L -->|no cascade| I
  J --> T[job_stage_transition] & CM[communication] & ID[interest_declaration] & JU[job_unit]
  J --> I[inspection] --> IT[inspection_template] & IX[inspection_section_excluded]
  I --> F[finding] --> CA[corrective_action]
  J --> E[evidence rows] -.sha256 key, shared.-> B[(Blob object)]
  J -->|no cascade| CE[certificate] --> CC[certificate_condition]
  CE --> RC[retention_clock]
  J -->|no cascade| PR[peer_review] & PC[peer_review_comment]
  SE[sync_event: payload ids, user_id, result] -.no FK.-> J & C

  JP([job.purge: certifier/admin, refused if certificate / signature / interests / peer decision]) ==> J
  JP -.removes if unused.-> L & S
  JP -.only if no surviving row names the key.-> B
  CP([client.purge: admin or certificate holder, refused unless archived]) ==> C
  CP ==> CE
  CP -.same Blob rule.-> B
  JP & CP ==> SE
  SE --> ACT[/Recent activity: F7 fix, purge rows shown from result/]
  NJ[New job: class required, no default] --> J
  SCRIPT[scripts/purge.mjs: snapshot, dry-run, --ids + --expect, POST /api/sync] ==> CP & JP
```

## 5. Design

### 5a. `job.purge {jobId}` (Tatenda's "created by mistake")

**Who:** `certifier` or `admin` (`DECIDER` in `roles.mjs:22`); add
`'job.purge': () => true` to `CERTIFIER_ONLY` (`roles.mjs:25-33`) and a
`describe` line. Why: deleting a job is a decision about the record, and
Tatenda's practice today is Bryan's login (F10); a reviewer-level delete would
let a mistake erase work. If wrong: widen to `reviewer`.

**Refused (clause, 422) when any of these exist on the job:**
- a `certificate` row (IPS 8: an issued certificate is a record for its retention period, `retention_clock`);
- an `inspection` with `declaration_signed_at` or `scope_confirmed_at` set (IPS 21(5): a signed declaration is an attestation by a person);
- an `interest_declaration` (IPS 23: the register of interests is a statutory register);
- a `peer_review` row (reg 17.91: a recorded decision by another person).

Not a blocker: findings, communications, corrective actions, stage transitions,
**unreviewed or submitted evidence**. Why: these are working notes until someone
signs or decides; a job created by mistake filed them under the wrong
location, and the choice to delete is the certifier's. Evidence with
`review_state = 'accepted'` **is** a blocker (IPS 21(1)(e): a reviewer decided
it shows compliance). The refusal names what blocks it, e.g. "job 10 has a
certificate (IPS 8): a job with a certificate cannot be deleted; close it
instead".

**Deletes, in this order, inside the event's savepoint:**
1. `peer_review_comment`, `peer_review` (none by then, but by id, not by assumption);
2. `evidence` for the job, collecting `storage_key`s (all versions go together: `supersedes_id` chains stay whole);
3. `job` — cascades `job_stage_transition`, `communication`, `interest_declaration`, `inspection` → templates, excluded sections, `finding` → `corrective_action`, `job_unit`, `retention_clock`;
4. the job's `hs_location` if no other `job.hs_location_id` or `inspection.hs_location_id` names it (cascades `substance`); then its `site` if it has no other `hs_location`; `contact` rows stay with the client;
5. after commit of the sync batch: for each collected key, if `SELECT 1 FROM evidence WHERE storage_key IN (key, full)` finds nothing, `evidenceBackend.remove(key)` (F9). A Blob failure is logged, never a rollback: the record is gone, a stray object is a cost, not a defect.

**Result** (stored in `sync_event.result`, `011`): `{ jobId, clientId,
legalName, location, counts: { findings, evidence, communications, …,
locationRemoved, siteRemoved, blobsRemoved, blobsKept } }`. The activity line
reads "deleted job 23 (Fluidex, Wash plant - Ground floor): 12 findings, 0
evidence".

**UI:** Job hub (`apps/mobile/lib/screens/job_screen.dart`), app bar overflow
menu (`PopupMenuButton`, next to Refresh, `:243-247`), item "Delete this job…",
shown only when `CurrentUser.canDecide` and the job has no certificate.
Confirm dialog (same `AlertDialog` pattern as `:1675-1695`):

> **Delete job 23?**
> Fluidex · Wash plant - Ground floor · Classes 6 or 8 · site inspection
> This removes the job, its 12 findings and 0 evidence files. It cannot be undone from the app.
> If this job has a signed declaration, interests, a peer review or a certificate, it will be refused.
> [Keep it]  [Delete job]

On success: SnackBar "Job 23 deleted", `context.go('/')`. On a 422: the
server's clause and reason in the SnackBar.

### 5b. `client.purge {clientId}` (the demo set)

**Who:** role `admin`, or a `certifier` with `is_certificate_holder` (Bryan,
`016:31-44`: column, one-holder index, set when TST100250 is unique). Why: this deletes certificates in the holder's name; only the
holder or an administrator may destroy them. `can_administer` alone is a
people-management flag (`roles.mjs:16-17`), not a records power. If wrong:
`DECIDER` as for `job.purge`.

**Refused unless `archived_at IS NOT NULL`** (`client X is not archived:
archive it first`). Why: two deliberate steps by a person, and archive already
removed it from every screen, so a purge never surprises anyone.

**Deletes, per job of the client, in order:** `peer_review_comment`,
`peer_review`, `certificate_condition`, `retention_clock`, `certificate`,
`evidence` (collect keys), `job` (cascades the rest); then `hs_location`,
`site`, `contact`, `client`. One client is one event; the sync batch may carry
several; each is its own savepoint (`apply.mjs:620-639`), so one rejection
leaves the others applied. Blob rule as 5a, after commit, per key.

**Result:** `{ clientId, legalName, jobs: [ids], counts: {…}, blobsRemoved,
blobsKept }`.

**UI:** none for now. The archived-clients view could carry "Delete
permanently…" later; the demo set goes by script (§6).

### 5c. F7 fix: activity ignores events of jobs that no longer exist

`app.mjs:1320-1333`: replace `AND cl.archived_at IS NULL` with
`AND (j.id IS NOT NULL OR ac.id IS NOT NULL OR e.type IN ('job.purge','client.purge'))
AND COALESCE(cl.archived_at, ac.archived_at) IS NULL`, and select
`COALESCE(cl.legal_name, ac.legal_name, e.result->>'legalName') AS client`,
`COALESCE(l.name, e.result->>'location') AS location`. The purge rows stay
visible with the name from their result; every other orphan disappears.
`models/dashboard.dart:64` gets the two new verbs.

### 5d. Class required at job creation

- Flutter `jobs_board.dart:198` `var classKey = 'class_6_8'` → `String? classKey` (null); dropdown `:240` `initialValue: null`, `hint: Text('Choose the check sheets')`; `missing()` (`:215`) also true when `classKey == null`, and `need`-style error text "Choose which check sheets this job uses"; `:446` posts `classKey` only when chosen. `kindOf`/`choicesOf` take `classKey ?? sets.first.key` only for rendering.
- Server `app.mjs:603`: `if (!b.classKey) return 400 { error: 'classKey is required: which check sheets does this job use?' }`; the `?? 'class_6_8'` goes. Import `:1519` keeps its default (a workbook import names its sheet set in `tools/import-job.mjs`; the replay passes it).
- Tests in `apps/server/test` that post without `classKey` get it added; `fake_server.dart` refuses a missing one the same way.

## 6. Execution on live: two options

**(A) UI.** After deploy, Tatenda (or Bryan) deletes jobs 23 and 24 from the
job hub; the owner archives then purges 17 demo clients by hand. Fine for the
two jobs — it exercises the product feature she asked for. Not for 17 clients:
17 × (archive + purge) by hand, no snapshot, counts checked by eye.

**(B) Script `apps/server/scripts/purge.mjs`.** Runs on the owner's machine,
through the live **API** (never the DB for writes):

```
node scripts/purge.mjs snapshot --api https://… --token … --clients 3,4,…,19 --jobs 23,24 --out purge-20261030/
node scripts/purge.mjs plan     --api … --token … --clients … --expect 3="Demo Limited" --expect 4="Demo Multi-User Limited" …   (default: dry run)
node scripts/purge.mjs execute  --api … --token … --clients … --expect … --jobs 23,24 --expect-job 23="Fluidex|Wash plant - Ground floor|class_6_8" …
node scripts/purge.mjs verify   --api … --token … --out purge-20261030/
```

- `snapshot`: `GET /api/jobs?archived=1`, `GET /api/jobs/:id` for every job (the full read model: findings, evidence, certificate, transitions, communications, units), and `GET /api/evidence/:key` for every evidence row, written as JSON + files to the out folder. Nothing is sent until this exists.
- `plan` (default): for every id, `GET /api/clients/:id/purge-preview` (new read-only route: counts, blockers, archived state) and `GET /api/jobs/:id/purge-preview`; refuses to continue if any `--expect` name does not match the live name exactly, any client is not archived, any job has a blocker, or any id is missing from the list. Prints the table.
- `execute`: requires `--execute` and `PURGE_CONFIRM=<today's date>` in the environment; sends **one `POST /api/sync` per client** (one transaction each) and one per job, as the signed-in holder/admin; stops at the first rejection.
- `verify`: previews must now 404; `GET /api/jobs` and `?archived=1` contain none of the ids; counts in the server's results equal the snapshot's.

**Recommendation: (B) for the 17 demo clients, (A) for jobs 23 and 24.** The
script is the only way to get a snapshot, exact-id matching and a count check
for 17 clients; the UI is the right test of Tatenda's feature on her two jobs,
with the certifier present.

## 7. Decisions

- **B1. Hard delete, by the owner's word, through two new sync events.** Why: the owner decided; every mutation is an event with the person (IPS 21(5)), replay-safe by UUID, in Recent activity. If wrong: restore from the snapshot (B8).
- **B2. `job.purge` blockers: certificate, signature, interests, peer review, accepted evidence** (5a). If wrong: a blocker is one line in the handler.
- **B3. `client.purge` needs archive first and admin / certificate holder** (5b). If wrong: relax to `DECIDER`.
- **B4. `sync_event` rows are never deleted.** The audit trail is the database (`003`, IPS 22); purge events sit beside the events they erase, with the counts in `result`. If wrong: nothing to undo; no code depends on it.
- **B5. F7 fix ships with the purge** (5c). If wrong: revert one query.
- **B6. Blob objects are removed only when no surviving `evidence` row names the key, after commit, never rolling back** (F9). If wrong: a stray object; `vercel blob del` by hand.
- **B7. Class required on both sides** (5d). If wrong: put the default back on the server only.
- **B8. Rollback for a hard delete = the JSON + files snapshot, plus a Neon branch.** Neon point-in-time restore is **not mentioned anywhere in this repo** (only DigitalOcean's daily backups, `docs/DIGITALOCEAN.md:13`, `:91-93`). Neon keeps a history window from which a branch can be created at a timestamp; before Phase 3 the owner creates a branch of the live database (Neon console, "Restore" / branch from time) and keeps it until Phase 4 verifies. A DB restore does not restore Blob objects: the snapshot's downloaded files are the only copy of deleted evidence. Restoring rows is a separate, owner-run step (`scripts/restore-snapshot.mjs`, raw inserts with the original ids, needs its own yes) and is the one place raw SQL would be used.
- **B9. People untouched** (deactivate only; Q4, Q6).
- **B10. Argenta #1 / #20 not merged; both kept** (Q3).

## 8. Tests first (PGlite, `apps/server/test/purge.test.mjs`, `scope.test.mjs`)

1. Two clients share one Blob key; purge one (archived, as admin): the other's rows, its evidence and the object remain; the purged client's rows are gone from every table in §2a; `sync_event` count unchanged except +1; result counts match.
2. `job.purge` on a job with a certificate → 422 with "IPS 8"; with a signed declaration → 422 "IPS 21(5)"; with interests → "IPS 23"; with a peer review → "reg 17.91"; with accepted evidence → "IPS 21(1)(e)".
3. `job.purge` as reviewer → "Role: deleting a job needs a compliance certifier"; as viewer → refused; as peer reviewer → refused.
4. `client.purge` on an unarchived client → 422 "archive it first"; as a certifier who is not the holder → Role; as admin → applied.
5. `job.purge` removes an `hs_location` and `site` nobody else uses, keeps one another job uses, keeps `contact`.
6. After a purge, `GET /api/dashboard` activity holds the purge line (with the name from `result`) and none of the purged job's earlier events (F7).
7. `POST /api/jobs` without `classKey` → 400; with one → 201. Flutter: Create with no class shows "Choose which check sheets this job uses" and sends nothing (`clients_board_test.dart`).
8. Replay of a purge event id → `duplicate`, nothing deleted twice.
9. `scripts/purge.mjs plan` against a local server: refuses a wrong `--expect` name, an unarchived client, a job with a certificate; `execute` on PGlite ends with the verify step green.

## 9. Phases

Each phase is its own operation with its own yes.

| Phase | Forward | Rollback | Blast radius |
|---|---|---|---|
| **0 Inventory** (done 30 Oct) | `inventory.sql`, read-only | none | none |
| **1 Build + prove, local** | handlers, roles, preview routes, F7 fix, class required, UI, script, tests; suite green; browser walk of Delete this job | git | none (no deploy) |
| **2 Deploy** (owner's word) | `npx vercel deploy --prod`; no migration needed (no schema change) | redeploy previous build | the running app; nothing deleted yet |
| **3a Snapshot + plan** | `purge.mjs snapshot`, `plan` with the approved ids: clients 3–19 with their exact names; jobs 23, 24 (after Tatenda confirms); owner creates the Neon branch | none | none |
| **3b Archive the 17** | 17 `client.archive` events (one batch, as certifier) | `archived:false` | 17 client rows |
| **3c Purge the 17** | `purge.mjs execute`, one transaction per client, as admin / holder | snapshot restore (B8) + Neon branch; Blob objects from the snapshot files | 17 clients, 17 jobs, 8 certificates, 3 evidence rows and their objects if unshared, all cascades; `sync_event` +17 |
| **3d Jobs 23, 24** | Tatenda or Bryan: job hub → Delete this job (A) | snapshot restore | 2 jobs, their findings; their `hs_location` stays (job 25 uses it) |
| **4 Verify, read-only** | `purge.mjs verify`; rerun `inventory.sql` 0 and 1: 3 clients (#1, #20, #21), 5 jobs (1, 20, 21, 22, 25), 12 evidence rows, 0 certificates, sync events 1060 + 17 + 17 + 2; board shows Argenta ×2 and Fluidex; Tatenda confirms | none | none |

## 10. Questions for the owner (short)

- **Q1.** Confirm the delete list is exactly clients **3–19** and that **none** of them is one you want as a replay example (the G2 Chiller replay copies, if any, are among them).
- **Q2.** Who runs `purge.mjs execute`: you, signed in as Bryan (the certificate holder), or should user 1 be given `admin`? Is Bryan's `is_certificate_holder` set on live (migration 016 sets it only if TST100250 is unique)?
- **Q3.** Argenta #1 and #20: same company, second site, or keep both as they are for now (the plan keeps both)?
- **Q4.** Deactivate the placeholder logins id 2 and id 3 (and any test person)? Deactivate only.
- **Q5.** Tatenda: confirm jobs **23 and 24** are the two to delete, and that 25 is right.
- **Q6.** Tatenda gets her own person (People screen) before more real work, so the audit trail and photo captions name her (F10)?
- **Q7.** Neon: which plan / history window is live on, so the branch in B8 can be made before 3c?

## 11. Built and proved (30 October 2026, branch `feat/live-cleanup-purge`, local only)

Nothing committed, pushed or deployed; live, `.env.local`, Neon, Vercel and
Blob untouched. Specs were written first and seen red (2 of 18 passing), then
built, then green.

| Piece | Where |
|---|---|
| `job.purge`, `client.purge` sync events; blockers; ordered deletes; the Blob rule (`blobsToRemove` listed in the transaction, removed after commit, counts written back to `sync_event.result`) | `apps/server/src/sync/purge.mjs` (new), `apply.mjs` handlers, `app.mjs` `removePurgedObjects` in `POST /api/sync` |
| Role rules and wording | `apps/server/src/roles.mjs` (`CERTIFIER_ONLY` + `describe`); holder/admin check inside the `client.purge` handler |
| Read-only previews | `GET /api/jobs/:id/purge-preview`, `GET /api/clients/:id/purge-preview` (`app.mjs`) |
| F7: activity ignores events of deleted jobs; purge lines named from `result`; `evidence.review` and `condition.verify` rows still attributed | `app.mjs` dashboard activity query |
| Class required | `app.mjs` `POST /api/jobs` (400 `classKey is required…`); `jobs_board.dart` `String? classKey`, hint "Choose the check sheets", error "Choose which check sheets this job uses", `nj-class` key |
| Delete this job (UI) | `job_screen.dart`: app-bar menu `job-menu` → "Delete this job…" (certifier/admin, no certificate) → confirm dialog (Keep it / Delete job) → one `job.purge` through `api.sync`, clause shown on refusal, back to Clients on success |
| Activity verbs | `models/dashboard.dart`: "deleted a job", "deleted a client permanently" |
| Script | `apps/server/scripts/purge.mjs`: `snapshot`, `archive`, `plan` (default), `execute` (needs `--execute`), `verify`; non-localhost needs `PURGE_CONFIRM=<today>`; `--expect id="exact name"` for every client, `--expect-job id="client|location|classKey"` for every job; one `POST /api/sync` per client and per job |
| Specs | `apps/server/test/purge.test.mjs` (18 steps; in `npm test`), `apps/mobile/test/job_screen_test.dart` (+4), `clients_board_test.dart` (+1, 3 updated), `fake_server.dart` |

**Results**

- Server: `npm test -w apps/server` → 18 files, exit 0, 0 failed (188 steps counted from the per-file summaries plus purge's 18). One existing test (`peer-review.test.mjs:212`) posted a job without a class and was given one.
- Flutter: `flutter analyze` → 1 pre-existing info (`sync_service.dart:51`), nothing new; `flutter test` → 191 passed, 2 skipped (live), 0 failed. Five existing New-job tests relied on the old default class and now choose one.
- Web build: `flutter build web --release --no-wasm-dry-run -o apps/server/public` → built (44.8 s).
- Local server (PGlite, `AUTH_REQUIRED=1`, disk evidence), driven end to end: `POST /api/jobs` without `classKey` → 400; two demo clients and one real client sharing one evidence object, plus a "mistake" job under the real client; `job.purge` of the mistake job applied (1 finding, 3 transitions, its location and site removed), job then 404; `client.purge` as a certifier who is not the holder → `Role`; of an unarchived client, as admin → "archive it first"; script `snapshot` (2 evidence files saved), `plan` with a wrong `--expect` name → refused (exit 3), with an unarchived client → refused (exit 3), `execute` without `--execute` → refused (exit 2), `execute --execute` → both clients deleted (objects removed 0/kept 1 for the shared one; removed 1/kept 0 for the other), `verify` → PASS; `archive` dry-run / `--execute` / wrong name → refused (exit 2). Afterwards: the shared object still on disk, the other removed; board shows only the real client; archived list empty; Recent activity has exactly the three purge lines, named, by person, and none of the deleted jobs' earlier events; the real job intact with its evidence.
- Guard: `plan --api https://assure-safety-platform.vercel.app` without `PURGE_CONFIRM` (and with a wrong date) → refused, exit 2, nothing contacted.

**Found on the way**

- F12. On a fresh database nobody is the certificate holder: migration 016 runs before `seedDefaults()` inserts Bryan. Live Bryan was flagged on 20 Oct (A3), but check before Phase 3c: in People, Bryan carries the "Certificate holder" badge, or sign in as an `admin`. The local proof used an admin added through `/api/users`.
- F13. `process.exit()` straight after a `fetch` trips a libuv assertion on Windows/Node 24 (exit 127); the script sets `process.exitCode` instead.

**Not verified:** Vercel Blob `del` on live (the disk backend's `remove` was exercised; the Blob backend's `remove` is the existing `del` call, untested against a real store); a real iPad; the browser walk of "Delete this job" (covered by widget tests only).

## 12. The live phases: exact commands (owner runs them; each needs its own yes)

PowerShell, from `apps/server`, after Phase 2 (deploy) and with Tatenda's confirmation of jobs 23 and 24.

```powershell
# Phase 2 — deploy (repo root, owner's word)
npx vercel deploy --prod

# Common to every live step: today's date gates the script; Bryan's passcode signs the events
$env:PURGE_CONFIRM = (Get-Date -Format 'yyyy-MM-dd')
$env:PURGE_PASSCODE = '<Bryan passcode>'
$API = 'https://assure-safety-platform.vercel.app'
$ME  = 'compliancecertifier@assuresafety.co.nz'
$OUT = 'purge-20261030'
$DEMO = '3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19'
# One --expect per id, the exact legal_name from inventory.sql query 1 (fill in from the inventory):
$EXPECT = @('--expect','3=Demo … Limited', '--expect','4=…', '--expect','5=…', '--expect','6=…', '--expect','7=…', '--expect','8=…', '--expect','9=…', '--expect','10=…', '--expect','11=…', '--expect','12=…', '--expect','13=…', '--expect','14=…', '--expect','15=…', '--expect','16=…', '--expect','17=…', '--expect','18=…', '--expect','19=…')

# Phase 3a — snapshot (read-only) and the Neon branch (console, before anything below)
node scripts/purge.mjs snapshot --api $API --email $ME --out $OUT --clients $DEMO --jobs 23,24

# Phase 3b — archive the 17 (one batch; dry run first, then --execute)
node scripts/purge.mjs archive --api $API --email $ME --clients $DEMO @EXPECT
node scripts/purge.mjs archive --api $API --email $ME --clients $DEMO @EXPECT --execute

# Phase 3c — plan (refuses on any name/archive/blocker mismatch), then execute
node scripts/purge.mjs plan    --api $API --email $ME --out $OUT --clients $DEMO @EXPECT
node scripts/purge.mjs execute --api $API --email $ME --out $OUT --clients $DEMO @EXPECT --execute

# Phase 3d — jobs 23 and 24: Tatenda or Bryan, in the app (job hub → ⋮ → Delete this job…), or:
node scripts/purge.mjs execute --api $API --email $ME --out $OUT --jobs 23,24 --expect-job '23=Fluidex|Wash plant - Ground floor|class_6_8' --expect-job '24=Fluidex|Wash plant - Ground floor|class_6_8' --execute

# Phase 4 — verify (read-only), then rerun inventory.sql queries 0 and 1
node scripts/purge.mjs verify --api $API --email $ME --out $OUT
```

Rollback: `$OUT/snapshot.json` + `$OUT/evidence/` (the only copy of deleted evidence bytes) and the Neon branch from before 3c; restoring rows is a separate owner-run step with its own yes.

## 13. Not in this change

C5 (board view, wording, standards library); F8 (archive should refuse writes); the Argenta merge (F5); a "Delete permanently" button in the archived view.

## 13. Owner decision — Fluidex duplicates (30 Oct 2026)

Owner confirmed (from Tatenda's list): **delete jobs #23 and #24** ("Wash plant - Ground floor", class 6/8, created 16:26 and 16:30 NZ); **keep job #25** (same location, class 5.1, 18:21 NZ). Executed only after the purge build is deployed — by Tatenda's "Delete this job…" button or `purge.mjs execute --jobs 23,24` with `--expect-job` pairs.

## 14. Run on live — 30 Oct 2026 (done)

Run from the owner's signed-in browser session (Bryan, certificate holder) on the owner's "go ahead"; no passcode handled.

1. Snapshot (read-only transaction + Blob reads): `apps/server/purge-20261030/snapshot-db.json` — 17 clients, 19 jobs, 450 findings, 8 certificates, 127 sync events, every dependent table; evidence bytes in `evidence/` (all 3 rows are the same 70-byte test PNG). Kept out of git (`.git/info/exclude`). Neon point-in-time restore is the database rollback.
2. `client.archive` × 17 — 17 applied, 0 rejected (each name checked against §12 first).
3. `client.purge` × 17 — all applied; Blob object kept (still referenced by Argenta/Fluidex rows with the same key).
4. `job.purge` 23, 24 (Fluidex / Wash plant - Ground floor / class_6_8, 0 findings) — applied; each had its own location row, removed. Job 25 and its location untouched.
5. Verify (read-only inventory): clients 3 (#1 Argenta Manufacturing, #20 Argenta, #21 Fluidex), jobs 5 (1, 20, 21, 22, 25), evidence 12, certificates 0. Board shows 3 active clients, 5 active jobs.

`run-cleanup.ps1` was not needed and was removed.
