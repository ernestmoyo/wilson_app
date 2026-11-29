# Change graph — Bryan's training guide (25 Nov 2026)

**Source.** Email "Our Chemical Awareness Training Guide" from Bryan, 25 Nov 2026. The whole body was "Please see the training guide."

**Attachment.** Vertical Horizonz, *Chemical Handling and Storage*, Training Guide Issue 5, 24 Mar 2021, 88 pp. It covers unit standards 31290, 31291 and 31293. © Vertical Horizonz, all rights reserved.

**Working files.**
- `PLATFORM_COVERAGE.md` records what the system encodes today, with file:line references.
- `GUIDE_DIGEST.md` is the guide by topic, with page numbers. It is local only and git-ignored, because its sections 6 and 9 follow the guide's tables closely.
- The PDF and `training-guide.txt` are also git-ignored.

## 1. The request

Bryan made **no explicit ask**. The subject says "**Our** … Training Guide", so this may be course material he delivers or licenses, not just background reading. We don't know which until he answers Q1. Everything below is a candidate use (U1…), not a request.

Constraints on any use:
- **Copyright.** The guide's text, tables and templates do not go into the product unless Bryan confirms he holds the rights (Q1).
- **Dated, secondary source.** It is dated March 2021, and its separation tables are as at 1 Dec 2017. It cites old editions of standards; for example, it cites AS/NZS 60079.10.1:2009, while the repo moved to the 2022 edition in 3039ecf. It sometimes contradicts itself; for example, tracking for 3.1A/3.1B differs between p55 and p70. The Regulations and Performance Standards remain the primary source. `docs/20261019/REGULATORY_ALIGNMENT.md` is the repo's existing reading of them.

## 2. Today versus the guide

| # | Candidate use | Primary source | Today (verified) | Size |
|---|---|---|---|---|
| U1 | Expiry default by certificate kind. Location certificates: 12 months for classes 2-5 (reg 8.1(1)) and 36 months for 6/8 (reg 13.38(2)). LPG under 300 kg also gets 36 months (reg 8.1(2)). Handler certificates are 5 years per the guide p77, not yet checked against the Regs. Stationary container systems take the SWI-18 period of 1, 3 or 5 years (`scs-process-containers.template.json:961`). | REGULATORY_ALIGNMENT.md:26; LCC PS cl 20(2) | Every certificate defaults to +1 year (`apps/mobile/lib/screens/job_screen.dart:1440`). Open since 19 Oct. | S |
| U3 | Check substance quantities against Bryan's Appendix A limits | `authorisation.json`; IPS 8 | The limits are loaded (`apps/server/src/app.mjs:48`), but only "is the set authorised" is checked (`:671`). The New-job form captures no quantity or unit, only name, class and lifecycles (`apps/mobile/lib/screens/jobs_board.dart:468-475`). | M (quantity capture first) |
| U5 | Thresholds: put only above-threshold substances on the certificate, then derive which sections apply | LCC PS cl 17(2)-(5); Regs Schedule 9 | Not encoded (REGULATORY_ALIGNMENT.md:29) | L. Source from the Regs, not the guide. |
| U2 | Structured hazard class in place of free text | HSNO classification | `substance.hazard_class` is free text (`002_instance_layer.sql:126`) | M. Only needed by U5. |
| U6 | Fuller inventory per substance: container size, open/closed, location, SDS date | guide p25-28 (SDS "current means under 5 years" cites no clause) | `sds_expiry` exists but is never used (`002_instance_layer.sql:129`) | M. Do not encode the 5-year rule unverified. |
| U7 | Person-level training and competence records | Regs 4.5; handler certs cite 4.1, 13.9, 14.3 (`ch-class-6-handler-assessment.template.json:127`) | Only general sheet section 3 asks whether the client keeps records | M |
| U8 | Guide content inside the app as reference or help, or for delivering training | — | None | Only if Bryan owns it or licenses it (Q1) |

U4 (SDS currency) is folded into U6.

## 3. Found along the way

- **F1.** `substance.sds_expiry` is never read or written.
- **F2.** The Appendix A quantity limits are never compared with anything, and the app captures no quantity to compare them with.
- **F3.** Every certificate defaults to +1 year regardless of class or kind. This is already in the 19 Oct findings and is wrong for classes 6/8, LPG under 300 kg, handler certificates and SCS.
- **F4.** `PLATFORM_COVERAGE.md` says the SCS process-container sheet is "not wired". It is now in `packages/checksheets/data/`, with `requiresExpiry` at `sheet-sets.json:112`. That file is left as written; this graph is the correction.

## 4. Graph

```mermaid
graph LR
  G[Training guide 2021<br/>secondary, ©] -.Q1 purpose + rights.-> U7 & U8
  R[Regs + LCC PS + IPS<br/>REGULATORY_ALIGNMENT.md] --> U1 & U5 & U3
  U1[Expiry by kind] --> EXP[job_screen expiry default] --> CERT[certificate.expiry_date] --> PDF[certificate PDF] & BOARD[board / dashboard expiry] & REG[WorkSafe register entry]
  QTY[quantity capture<br/>New-job form + sync event] --> U3[Over-authorisation check] -.Q3 block or warn.-> ISSUE[issuance check app.mjs:671]
  QTY --> U5[Threshold filter] --> CERTSUBS[certificate substance list]
  U2[Structured class] --> U5
  U6[Inventory fields + SDS date] --> SUB[substance table]
  U7[People training records] -.new.-> PEOPLE[person / handler records]
```

## 5. Decisions and questions

**Decisions.**
- **B1.** The guide is background, not a spec. Every rule comes from the Regulations or Performance Standards. *If wrong:* nothing has been built, so nothing needs reversing.
- **B2.** Copy no guide content into the product until Bryan confirms he has rights. *If wrong:* Bryan confirms, and we revisit U8.
- **B3.** Keep the PDF, the text extract and the close digest out of git. Enforced in `.gitignore` and checked with `git check-ignore`.
- **B4.** U1 is a regulation, not a preference. LCC PS cl 20(2) makes the certifier apply the maximum periods, so Bryan confirms the default rather than choosing it. The certifier can still shorten it.

**Questions for Bryan** (plain, copy-paste):
1. Thanks for the training guide. Is this a course you run (or hold the rights to)? What would you like from it in the app: just background for us, training records for your clients' staff, or something else?
2. At the moment every certificate is set to expire after 1 year. Per the Regulations we plan these defaults: 12 months for classes 2-5, 36 months for 6 and 8 and for LPG under 300 kg, and 5 years for handler certificates. You can still shorten any of them. Is that right?
3. Your authorisation has quantity limits (e.g. class 3.1 up to 10,000 L). We'd need to record quantities on each job to check them. If a site is over your limit, should the app stop the certificate or just warn you?

## Phases

- **Phase 0 (now):** this graph plus the coverage notes. No code.
- **Phase 1 (after Q2):** U1, the expiry default by kind. Small, the defaults only change, and it is reversible.
- **Phase 2 (after Q3):** quantity capture, then U3. U5 follows from the same quantities, sourced from Schedule 9.
- **Phase 3 (after Q1):** U6, U7 or U8, as Bryan directs.

## Adviser

The adviser (Fable) reviewed the first draft on 25 Nov. It confirmed every file:line claim. Each point and what I did:

1. **B3 was not enforced; the digest is close to the tables.** Verified: `.gitignore:18` covered `*.pdf` only. I added the text extract and the digest to `.gitignore` and confirmed with `git check-ignore`.
2. **"Our" in the subject may mean it's Bryan's course.** Accepted. Q1 now asks about rights and purpose.
3. **U1 should come from the regulation, and the LPG exception was missing.** Verified at REGULATORY_ALIGNMENT.md:26. U1 was rewritten, Q2 became a confirmation, and B4 was added.
4. **U1 missed handler and SCS periods.** Accepted. U1 is now scoped per certificate kind. The handler 5-year period is marked as not yet checked against the Regs.
5. **U3 needs quantity capture, not U2.** Verified at `jobs_board.dart:468-475`. The dependency is fixed, and Q3 now asks "stop or warn".
6. **The SDS 5-year rule has no clause.** Accepted. It is folded into U6 and not encoded.
7. **The driver for U5 is LCC PS cl 17.** Accepted and re-sourced.
8. **The coverage note is stale on SCS.** Accepted and recorded as F4.
9. **Cut to three questions; the phases contradicted each other.** Accepted. Q4 was dropped and the phases reordered.
10. **The digest disagrees with the sheets** on the 60079 edition, the handler clauses and 3.1A/B tracking. Noted. The sheets win.

**Not verified:** the repo holds no text of the Regulations. Periods and thresholds rest on REGULATORY_ALIGNMENT.md (23 Sep 2026).

## Answers (29 Nov 2026, relayed by the owner)

- **Q1: yes.** The guide is Bryan's course, and he holds the rights to it. B2 is lifted: guide content may be used, in our own words, with no copying of its dated tables (see the training site, `wilson_training`). U7/U8 are now open to plan, in that repo first.
- **Q2 and Q3: not yet answered.** Phase 1 (expiry by kind) is built behind Q2. The build is in `docs/20261129-expiry/CHANGE_GRAPH.md`, and the deploy waits on Q2 plus the owner's word. Phase 2 (quantities) waits on Q3.
