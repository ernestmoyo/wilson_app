# Change graph: the WorkSafe register (29 Nov 2026)

**Source.** Owner's Overview answer Q3 ("WorkSafe register") and the regulation: a certificate goes into WorkSafe's register within **15 working days** of issue (reg 6.22(5), 6.24(3)); a refusal is notified to WorkSafe in the same time (IPS cl 11). REGULATORY_ALIGNMENT row 6: `certificate.worksafe_registered_at` existed, nothing set it, and the due date was approximated as 21 calendar days (`003_guards_and_events.sql:181`).

**Built (owner: "do all you can … on the side of action").**
- **Working days** (`apps/server/src/working-days.mjs`) as the Legislation Act 2019 defines them: no weekends, Waitangi, Good Friday, Easter Monday, Anzac, King's Birthday, Matariki, Labour Day, nor 25 Dec – 2 Jan; Waitangi and Anzac Mondayised. Matariki dates to 2030 (add later years from the Act's Schedule; a missing year makes a due date one day early, never late).
- **New certificates** get the real 15-working-day due date; older ones keep their 21-day approximation (not rewritten).
- **`certificate.register`** event: the day it was entered (not before issue, not in the future), and the register number if the certificate has none; recorded once; viewers cannot.
- **Job page:** "WorkSafe register due" with Record entry (a refusal: "Notify WorkSafe by", Record notice); then the date.
- **Needs attention:** a WorkSafe register group, each entry with its due date, "Overdue" past it.
- **Overview:** a fifth figure, entries open and how many are past 15 working days.

**Step back.** It records that Bryan made the entry; it writes nothing to WorkSafe. Nothing is blocked by it.

**Tests:** `apps/server/test/register.test.mjs` (8 steps: holiday arithmetic, counts, reminders, validation, refusal wording, viewer, job page), `apps/mobile/test/register_test.dart` (2). Server 27 suites green; app 256 tests green.

## Adviser round 1 (on the diff) and what was done

| # | Point | Done |
|---|---|---|
| 1 must | s 13 also excludes the Monday after a Friday 1 January, and the Monday and Tuesday after a weekend 1 January | Added; the test now expects 2027-01-19 (was pinning the wrong 18th); 2023 and 2028 cases. |
| 2 must | On deploy every live certificate (no entry recorded, 21-day estimate) would be "overdue" | **Migration 022:** `register_tracked`, false for every existing row. Untracked certificates are never overdue; their reminder reads "Record when this certificate was entered in the WorkSafe register". |
| 3 must | No correction path for a mistyped date or number | A certifier may correct it with a reason (`correction`); the event log keeps both. "Correct" on the job page. |
| 4 | No `jobId` in the payload, so the job's history and activity never show it | Sent, and checked against the certificate. |
| 5 | The refusal clause is reg 6.23(2)(c) with IPS cl 11's period | Wording kept plain; clause noted here. |
| 6 | A reviewer could set the register number | The number and corrections are certifier-only (roles.mjs); a reviewer records the plain date. Test. |
| 7 | An `issueDate` with a time fell back to 21 days | Sliced to the date first. |
| 8 | Tests that passed while broken | Reviewer case; a refused event leaves the row unregistered; untracked case. |
| 9 | Stored as UTC midnight | Stored as noon in New Zealand; returned as the NZ calendar day. |
| 10 | Picker assert on a device behind NZ | `firstDate` clamped. |
| 12 | `firstWhere` without `orElse` | Added. |
| 11 | Five tiles leave an orphan on narrow screens | Left; harmless. |

Server 28 suites green (register 10 steps); app 256 green.
