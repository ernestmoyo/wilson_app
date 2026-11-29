# Change graph — certificate expiry by kind (29 Nov 2026)

**Source.** Owner, 29 Nov: "do all the pending, as per your suggestions." The suggestion was to build the expiry fix first. The item is U1/F3 in `docs/20261125/CHANGE_GRAPH.md`, and row 4 in `docs/20261019/REGULATORY_ALIGNMENT.md`. It has been open since 19 Oct.

## 1. The ask

| # | Ask | Status |
|---|---|---|
| C1 | Default the expiry by certificate kind, per the Regulations, instead of +1 year for everything | Build. **Deploy waits on Bryan's Q2 confirmation and the owner's word.** |

What the Regulations say comes from REGULATORY_ALIGNMENT.md:26 (23 Sep reading). legislation.govt.nz refused an automated fetch on 29 Nov (403), so I could not re-read it.
- Location, classes 2-5: renew within **12 months** (reg 8.1(1)). WorkSafe may extend this to at most 36 months (reg 8.2).
- Location, classes 6/8: **36 months** (reg 13.38(2)). Bryan's own G2 Chiller certificate runs 3 years (`packages/checksheets/data/certificates/g2-chiller/certificate.json:57`).
- Location with less than 300 kg LPG: **36 months** (reg 8.1(2)).
- Certified handler: 5 years per the training guide p77, **not checked against the Regulations**.
- Stationary container system: 1, 3 or 5 years by type (SWI-18 Sch Part 2). The certifier sets it, and the dialog already shows the rule.

## 2. Today

| Node | file:line |
|---|---|
| The issue dialog defaults to +1 year for every kind | `apps/mobile/lib/screens/job_screen.dart:1451` |
| The expiry button is shown for every decision, including a refusal, and the expiry is always sent | `job_screen.dart:1538-1547`, `:1616` |
| A changed issue date does not move the expiry | `job_screen.dart:1524-1532` |
| The server stores whatever is sent (nullable). A container grant needs a real date after the issue date | `apps/server/src/app.mjs:1110`; `scope.mjs:131` |
| Dashboard renewal reminders: every certificate with an expiry date, refusals included | `app.mjs:1417-1421`, `:1480` |
| Job carries `classKey` and `kind` | `apps/mobile/lib/models/job.dart:133-134` |

## 3. Found along the way

- **F1.** A refusal is stored with an expiry date, because the app always sends one. The dashboard then says "Certificate expires …: start the renewal" for a site that was **refused**. A refusal is a notice, not a certificate (r 6.23(2)), so it has no validity period.
- **F2.** Moving the issue date leaves the expiry where it was, so a back-dated issue silently gets a longer period than the rule allows.
- **F3.** No reader stops an expiry longer than the rule. A hard cap would block two lawful cases: LPG under 300 kg on a class 2/3 job, and a WorkSafe extension under reg 8.2. The app does not capture either one.

## 4. Graph

```mermaid
graph LR
  K[job.classKey / kind] --> DEF[defaultExpiry rule<br/>new, pure Dart]
  ISS[issue date] --> DEF
  DEF --> DLG[Issue dialog expiry]
  DLG --> HINT[rule hint + over-max note]
  DLG -->|granted / conditional| CERT[certificate.expiry_date]
  DLG -.refused: none sent.-> CERT
  CERT --> PDF[certificate HTML/PDF]
  CERT --> REN[dashboard renewal reminder]
  CERT --> JOBV[job screen Expiry row]
  REN -.filter decision != refused.-> F1fix[F1]
  Q2{{Bryan Q2}} -.-> DEPLOY[deploy]
```

## 5. Decisions

- **B1. Defaults by set.** `class_6_8` gets +36 months. The other location sets (`class_2_3`, `class_5_1`, `class_3_2_4`) get +12 months. Handler, cylinder and container stay at +1 year. *Why:* the regulation for location sets. The handler period is unverified, cylinders have no source, and SWI-18's "anything else" for containers is 1 year. *If wrong:* change one map.
- **B2. Warn, don't block.** Beyond the regulation's maximum, the dialog shows a note naming the rule and the two lawful reasons (LPG under 300 kg, a WorkSafe extension under reg 8.2). It does not refuse. *Why:* the step-back in F3. *If wrong:* add a server cap once an extension field exists.
- **B3. The expiry follows the issue date** until the certifier picks one by hand (F2).
- **B4. A refusal has no expiry** (F1). The dialog hides the button and sends none. The renewal reminder skips refusals. That is a filter on a read, so it changes no live row and also hides any refusal already stored with a date. *If wrong:* drop the filter.
- **B5. No server or schema change** beyond the reminder filter. Roll back by redeploying the previous build.

## 6. Questions

- Bryan's Q2 (`docs/20261125/CHANGE_GRAPH.md:65`), narrowed: confirm 12 months for classes 2-5 and 36 months for 6/8. What period is a class 6 certified handler certificate valid for? Until he answers, handler stays at 1 year.

## 7. Phases

1. Tests first (red): the Dart unit test of the rule; widget tests (6/8 job → +36 months; class 2/3 → +12 months; refused → no expiry sent; a moved issue date moves the expiry; over-max note); the server test that the renewal reminder skips a refusal.
2. Build.
3. Prove: the full server suite, flutter analyze and test, the web build.
4. Adviser on the diff.
5. Deploy on Q2 and the owner's word.

## Adviser round 1 (on the plan) and what was done

| # | Point | Done |
|---|---|---|
| 1 must | B4 was enforced only in the client. A cached old build keeps sending an expiry on a refusal | **Server:** a refusal stores no expiry (`app.mjs`, certificate insert). B5 amended. Tested. |
| 2 must | The job screen shows In force and Expiry for a refusal | Hidden for a refusal, as both certificate renderers already do. Widget test. |
| 3 must | `DateTime(y, m+12, d)` from 29 Feb is 1 Mar, past the period | `addMonths` clamps to the month's end; the anniversary date is kept (G2: 2026-07-04 to 2029-07-04). The conditions-due date (`latestDue`) uses it too. Unit-tested. |
| 4 must | Regulation numbers in the UI nobody has re-read (the 29 Nov fetch failed) | **Accepted.** The hint and the note are worded by period ("classes 2 to 5: up to 12 months …"), with no clause numbers. Clause numbers go to Bryan in Q2. |
| 5 | A silent 1-year default for handler looks authoritative; the fixtures issue 5 years | Handler and cylinder show "The app does not set this period: confirm the expiry before issuing." |
| 6 | A blank expiry on a location grant is still accepted | **Deferred.** The app always sends one; a new server refusal on live waits on Q2. |
| 7 | Hand-picked expiry, then the issue date moved past it: the DB rejects only after the dialog closes | The dialog says "The expiry must be after the issue date" and disables Issue. The note is recomputed on every change. |
| 8 | Conditional: the certificate lapses on the conditions date if unmet (reg 6.24(4)); the long expiry sits beside it | **Out of scope, stated here.** The default is not an endorsement for conditional certificates; the renewal reminder still reads the long date. |
| 9 | LPG under 300 kg: 36 months on class 2/3 must still issue | Nothing blocks on the maximum; the note is informational (unit test asserts note only). |
| 10 | Retention reads the expiry (expiry + 5 years, `003:214-216`) | Recorded as a reader: class 6/8 evidence is now kept 2 years longer. That is correct. |
| 11 | Fake server defaults to class 6/8; `_issue` uses `now()` | Tests set the class key and assert relative to the sent issue date. |

## Results (29 Nov)

- **Server:** 23 suites green. `conditions.test.mjs` adds a step (8): a refusal stores no expiry; a refusal stored with one by an older build is not reminded; a real certificate expiring in 30 days is.
- **App:** 220 tests green (12 new: `certificate_expiry_test.dart` 6, `expiry_dialog_test.dart` 6). Analyze: only the existing info.
- **Web build** done; the bundle carries the new hint.
- **Not verified:** a browser walk of the dialog (covered by widget tests only); the iPad layout; the regulation clause numbers (legislation.govt.nz refused the fetch).

**Deploy effect on live:** no migration, no data change. New issues get the new defaults. The dashboard stops reminding refusals for renewal, and the job screen hides their dates. Roll back by redeploying the previous build.

## Adviser round 2 (on the diff) and what was done

| # | Point | Done |
|---|---|---|
| 1 must | The LPG sentence showed on class 5.1 and 3.2/4 jobs (LPG is class 2.1.1) | LPG named on `class_2_3` only; the others say "or longer with a WorkSafe extension". Unit test per key. |
| 2 must | The rebuilt bundle in the tree would ship on any deploy before Q2 | **The web bundle is not committed.** `apps/server/public` is back at HEAD (byte-identical to live). The deploy step rebuilds it. |
| 3 | A refused job in monitoring was told "Renewal reminder 3 to 6 months before expiry" | Its own next step: no certificate to renew, close once the notice is sent. Unit test. |
| 4 | The handler test did not confirm | It now confirms and asserts 12 months sent. |
| 5 | No widget test for the over-max note, the before-issue block or `expiryPicked` | **Open.** Covered by unit tests and code reading only. |
| 6 | Client clamps the 3-month conditions date; the server (`app.mjs:1078`) overflows (30 Nov → 2 Mar) | **Known gap, recorded.** The client is stricter, so nothing is rejected. |
| 7 | Unverified clause numbers in test names | Dropped. |

**Re-run:** 23 server suites green; 222 Flutter tests green; analyze shows only the existing info.

**To deploy (after Q2 and the owner's word):** `flutter build web` into `apps/server/public`, commit the bundle, then `npx vercel deploy --prod`.

## Bryan's answers (WhatsApp, 29 Nov 2026, 1:16 pm)

1. "Let us have a default expiry date of 12 months on all." → Classes 6 and 8 now default to **12 months** (was 36); up to 36 months stays allowed without a warning, longer is flagged.
2. "CHCs have a validity of 5yrs." → Certified handler certificates default to **60 months**; longer is flagged.
3. "The app should stop certification if quantities exceed authorisation limits." → A blocking check; planned in its own change graph (`docs/20261129-quantity-limits/`) before it is built.

Tests: `certificate_expiry_test.dart`, `expiry_dialog_test.dart` changed first (red), then the rule (green).
