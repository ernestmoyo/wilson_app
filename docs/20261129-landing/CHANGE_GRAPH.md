# Change graph — landing page as an overview dashboard (29 Nov 2026)

**Source.** Owner, 29 Nov: "it will be good on the first page to see these places by location etc, and have typical first page which is interesting to come back to and also think in the tableau / powerbi type of approach. Can you step back and work on the landing page / dashboard. Graph approach, without affecting what's live on production."

## 1. The asks

| # | Ask (owner's words, short) | Status |
|---|---|---|
| C1 | "see these places by location": sites on a map | Plan; **Q1** (how a site gets its map position) |
| C2 | "typical first page which is interesting to come back to" | Plan |
| C3 | "tableau / powerbi type of approach": KPI tiles, charts, slicers that filter everything | Plan |
| C4 | "without affecting what's live" | Constraint: own branch, local data only, no deploy, additive schema only |

## 2. Today (verified)

| Node | file:line |
|---|---|
| Route `/` is the Clients board | `apps/mobile/lib/app.dart:151` |
| Board layout: welcome + date, quick actions (New job / Continue / To review), **Needs attention** tiles, client cards (or All jobs with stage filter), Recent activity, Past/Archived footer | `apps/mobile/lib/screens/jobs_board.dart:729-1199` |
| `/api/jobs`: one row per job, with client, location name, `site.address`, stage, class, item counts, non-compliant count, certificate decision, last activity | `apps/server/src/app.mjs:567-603` |
| `/api/dashboard`: reminders (renewal ≤180 d, RFI >7 d, actions ≤14 d, stalled, no action, triage, decide, conditions) + last 30 activity events | `app.mjs:1415-1489` |
| Location data: `site.address` is **free text only**. No coordinates, region or town. The only coordinates in the schema are on evidence photos (`gps_lat/lon`) | `packages/db/migrations/002_instance_layer.sql:104-108, 304-305` |
| Roles: peer reviewers see only flagged jobs, and get an empty dashboard | `app.mjs:600, 1417` |
| Archived clients are off every list | `app.mjs:1421` etc. |
| App dependencies: no chart or map package | `apps/mobile/pubspec.yaml:44-59` |
| Live volume: about 3 clients and 5 jobs (Argenta, Fluidex), growing | memory `live-data-is-pre-launch` |

## 3. Found along the way

- **F1.** The board and the dashboard both compute "where things stand", from two endpoints with two sets of joins. A third (insights) must not drift from them. It should share the same filters: archived clients out, peer reviewer limited, refusals not counted as certificates in force.
- **F2.** A refusal is still counted wherever "certificate exists" is the test (for example, "has certificate" on the board row). Insights must count by `decision`.
- **F3.** At today's volume, most charts would show 1-5 bars. The design must read well when it is nearly empty (no "0%" doughnuts) and when it holds hundreds of jobs.

## 4. Proposed first page

One page, top to bottom (wide: grid; phone: stacked):

1. **Header.** Greeting, date, sync state. **Slicers:** class (2/3.1, 5.1, 3.2/4, 6/8, handler, cylinder, container), client, period (this year / 12 months / all). Every tile, chart and map below follows them (cross-filter, the Power BI habit). Clicking a bar or a pin filters too.
2. **KPI row (4 tiles), each with a trend sparkline:**
   - Active jobs, with how many are waiting on the client.
   - Certificates in force (granted or conditional, not expired).
   - Renewals due in 90 days.
   - Open non-compliances, with how many corrective actions are overdue.
3. **Map of sites.** Pins coloured by state: in progress / certified / renewal due / refused or overdue. Clustered when zoomed out. A pin card shows client, location, stage and next step, and opens the job. A **By region** list beside the map gives the same counts without the map (for phone and accessibility).
4. **Pipeline.** Jobs per stage 1-8 as a horizontal funnel. Click a stage to filter.
5. **Where sites fail.** The top 10 check-sheet sections by non-compliance rate, across all inspections. This is the "interesting to come back to" view: it shows Bryan patterns across his clients (signage, bunding, ERP, …).
6. **Renewals ahead.** Certificates expiring per month for the next 12 months, stacked by class.
7. **Output.** Certificates issued per month for the trailing 12 months (granted / conditional / refused).
8. **Needs attention** (today's tiles, unchanged) and **Recent activity**.
9. The **Clients** list moves to its own tab beside **Overview**, unchanged.

## 5. Graph

```mermaid
graph LR
  subgraph Server [server, additive]
    MIG[migration 020: site.lat, site.lon, site.region, site.geocoded_at<br/>nullable] --> SITE[site]
    GEO[geocode on create / address change<br/>Q1] -.-> SITE
    INS[GET /api/insights?class&client&period<br/>read-only aggregates] --> KPI & PIPE & FAIL & REN & OUT & PINS
    SITE --> PINS[pins]
    JOB[job / stage] --> PIPE[pipeline] & KPI
    CERT[certificate<br/>by decision, F2] --> KPI & REN[renewals ahead] & OUT[issued per month]
    FIND[finding + checksheet_section] --> FAIL[where sites fail]
    CA[corrective_action] --> KPI
  end
  subgraph App [Flutter, new]
    OV[Overview tab = new home] --> SL[slicers] --> TILES & MAP & CHARTS
    INS --> OV
    DASH[/api/dashboard unchanged/] --> ATT[Needs attention, Activity]
    OV --> ATT
    CL[Clients tab = today's board, unchanged] 
  end
  ROLE[peer reviewer: no insights] -.-> INS
  ARCH[archived clients out] -.-> INS
  LIVE[(live)] -. no deploy, no write .- Server
```

## 6. Decisions (proposed)

- **B1. Build on a new branch** (`feat/overview-landing`) off `feat/graph-model`. Local PGlite with a **fictional seed** (about 25 sites across NZ, 40 jobs over 18 months) for previews and screenshots. Nothing touches live: no deploy, no live reads. *If wrong:* delete the branch.
- **B2. One new read-only endpoint, `/api/insights`.** `/api/jobs` and `/api/dashboard` stay unchanged, so the Clients tab and Needs attention cannot regress. It applies the same archived and role filters as `/api/dashboard` (F1) and counts certificates by decision (F2). *If wrong:* drop the route.
- **B3. Map position is stored on `site`:** nullable `lat`, `lon`, `region` and `geocoded_at`, in an additive migration, with no backfill in the migration itself. A backfill of live sites is its own step and its own yes, done through the app. *If wrong:* the columns stay null and the map shows "not placed yet".
- **B4. Charts are drawn in-house** (Flutter `CustomPaint`; bars, funnel, sparkline, stacked columns). This avoids a chart dependency and gives full control of look and dark mode. The map uses `flutter_map` (open-source) with OpenStreetMap-based tiles and attribution. *If wrong:* swap in `fl_chart`. The data layer is unchanged.
- **B5. Empty states are designed, not defaulted** (F3). Under 3 data points, a chart becomes a sentence ("2 certificates issued this year, both class 6/8"). A site with no position is listed under the map as "not placed yet".
- **B6. Overview becomes the first page;** Clients is one tab away. Deep links (`/jobs/:id`) are unchanged.

## 7. Questions for the owner

1. **Map position (C1).** How should a site get onto the map?
   - (a) **Automatic:** the address is looked up with a free geocoder (OpenStreetMap Nominatim) when a site is saved. The certifier can drag the pin to correct it. Client site addresses are sent to that service.
   - (b) **By hand:** the certifier drops the pin once per site. No address leaves the system.
   - (c) Both: automatic first, drag to correct. *(Recommended)*
2. **First page.** Should Overview replace the Clients board as the first page, with Clients one tab away (recommended)? Or should Overview sit above the Clients list on one long page?
3. **Anything specific Bryan watches** that should be a tile, such as revenue or invoices, hours per job, or WorkSafe register entries? None of these are in the system today. Revenue would need new data.

## 8. Phases

| Phase | What | Waits on |
|---|---|---|
| 0 | This graph, the adviser, a clickable mockup with fictional data | — |
| 1 | `/api/insights` + tests; fictional seed; Overview tab with KPI row, pipeline, where-sites-fail, renewals, output, slicers; Clients tab | owner's go (Q2) |
| 2 | Migration 020 + geocode (per Q1) + map + By region | Q1 |
| 3 | Backfill live sites' positions (preview, then per-site yes) and deploy | owner's word, separately |

## Adviser round 1 (on the plan) and what changed

| # | Point | Verified | Change |
|---|---|---|---|
| 1 must | Preview builds can leak to live: Vercel serves `apps/server/public` (git-tracked) and `vercel deploy --prod` ships the working tree | Yes (`vercel.json` outputDirectory) | **B1 amended:** web previews are built with `-o` to the scratchpad, never into `apps/server/public`. The branch never commits a bundle until deploy. |
| 2 must | Deploy = migrate: `apps/server/api/index.mjs:16-19` runs `migrate()` on every cold start | Yes | Migration 020 is **not in Phase 1**. Phase 3 states that a deploy carrying it applies it to Neon. |
| 3 must | The fictional seed needs a hard guard | — | **B7:** `scripts/seed-sample.mjs` refuses to run when `DATABASE_URL` or `POSTGRES_URL` is set. Never called from `seedDefaults`. Tested. |
| 4 must | Peer reviewers would land on an Overview they cannot use (`/api/insights` is not on their allowlist, `app.mjs:462`) | Yes | **B8:** a peer reviewer goes to Clients and has no Overview tab. Test. |
| 5 must | "Where sites fail" misleads at n≈5, mixes classes and revisions; must define what it counts | Yes (`finding.status` current; a corrective action does not change the finding) | **B9:** counts findings **found non-compliant at inspection** (the finding keeps that status after the fix), per sheet section, **within one class**, shown as "3 of 5 inspections", `not_applicable`/`pending` out of the denominator. Under 5 inspections in the filter it becomes a sentence listing the sections. |
| 6 must | Renewal windows disagree (KPI 90 days, Needs attention 180); a location renewed under a new job still counts | Yes (`app.mjs:1422`; one certificate per job, no supersede link) | **B10:** one window, **6 months**, matching the reminder. In force, renewals and pins count the **latest certificate per `hs_location`**. |
| 7 must | Pins per site vs certification per `hs_location`; handler jobs certify a person | Yes (`002:112, 137`) | **B11:** one pin per site, coloured by its worst location state, with a count when it holds several. Handler and cylinder jobs stay off the map. |
| 8 must | Geocoding has no hook: no `UPDATE site` path, and the site is created inside the `createJob` transaction | Yes (`app.mjs:618`) | **B12:** an explicit **Place on map** action records a `site.place` sync event (audited, certifier and reviewer), outside job creation. A failed lookup never blocks anything. |
| 9 must | Map tiles also disclose (the viewport around client sites) and fail offline | Agreed | Added to Q1. A site list and region counts work with no tiles. |
| 10 | Scope too big for 3 clients and 5 jobs; sparklines change retroactively after a purge or archive | Agreed | **Phase 1 slimmed.** Sparklines dropped. |
| 11 | "Funnel" is wrong: stages loop (RFI, gap closure) and include closed/referred | Yes (`002:20-29`) | Plain bars of current counts per stage. |
| 12 | Archived clients drop out of "Output" | Agreed | Archived clients are out everywhere, the same as the board. A note under Output says so. In force and renewals ignore the period slicer. |
| 13 | `/` changing meaning touches 9 tests, `boardView` and the login redirect | Yes (`app.dart:50, 126`) | **B6 amended:** Overview at `/`, board at `/clients`. "Continue" (the last job) stays on Overview, so the route to a job on site is no longer. |
| 14 | Ask what "these places" means: map pins, or grouping by town and region? | Agreed | Folded into Q1. |

## Revised phases

| Phase | What | Waits on |
|---|---|---|
| 0 | This graph, the adviser, the mockup (sample data): https://claude.ai/artifact/XK3eMnfU8GtWvYS9xtzBXB | done |
| 1 | `GET /api/insights` (read-only, B2, B9, B10) + tests; seed script (B7); Overview at `/` (KPI tiles, stage bars, renewals ahead, issued per month, where sites fail, Needs attention, activity, class slicer); Clients at `/clients`; peer reviewer routing (B8). Preview in the scratchpad only | owner's go on Q2 |
| 2 | Migration 020 (site lat/lon/region, nullable) + `site.place` event + map + By region | Q1 |
| 3 | Deploy (applies 020 to Neon), then place live sites through the app, one yes each | owner's word |

## Questions for the owner (final)

1. **"See these places by location":** pins on a map of NZ, or grouped by region and town (a list, no map)? If a map: should a site be placed (a) automatically, by looking up its address with OpenStreetMap's free service, (b) by hand, with Bryan dropping a pin once, or (c) automatically, then dragged to correct (recommended)? Note: (a) and (c) send client site addresses to that service. Map tiles also come from an outside server, and the map is blank offline. The region list works either way.
2. **First page:** Overview as the first page, with Clients one tab away (recommended)?
3. **Anything else Bryan wants to see at a glance?** For example, revenue, hours per job or WorkSafe register entries. These are not recorded today and would need new data.

## Owner's answers (29 Nov)

- **Q1: auto, then drag.** The address is looked up when a site is placed, and the pin can be dragged to correct it (B12; the lookup runs only on the Place action, and failure never blocks).
- **Q2: Overview *above* the clients, one page.** B6 is replaced: `/` stays the board, with the Overview sections on top. No route change, so the 9 route tests and `boardView` are untouched (adviser 13 falls away). Peer reviewers (B8) see the board without the Overview sections.
- **Q3: revenue/invoices, hours per job, WorkSafe register.** None is recorded today:
  - **WorkSafe register:** `certificate.worksafe_registered_at` exists but nothing sets it (REGULATORY_ALIGNMENT row 6). A `certificate.registered` event plus a tile "register entries due / overdue" is buildable from the regulation (15 working days).
  - **Hours and revenue:** need new records and Bryan's answers on what is captured (below).

## Phases (final)

| Phase | What | Waits on |
|---|---|---|
| 1 | `/api/insights` + tests; sample seed (B7); Overview sections above the board (KPI tiles, stage bars, renewals ahead, issued per month, where sites fail, class slicer); hidden for peer reviewers. Preview in the scratchpad only | building |
| 2 | Map: migration 020, `site.place` (lookup + drag), map + By region | building after 1 |
| 3 | WorkSafe register: `certificate.registered` event + tile | after 2 |
| 4 | Hours and revenue | Bryan's answers (below) |
| Deploy | All of it, applying 020 to Neon; then place live sites, one yes each | owner's word |

**Questions for Bryan (phase 4):**
1. Hours: is it enough to record time per visit (on site, and desk time) against each job, or do you need it per person?
2. Revenue: what should we record per job: the fee quoted, the invoice amount and date, and when it was paid? Do you invoice from Xero (or similar), so we could link rather than retype?

## Found while building

- **F4.** Every job creates its own `site` and `hs_location` rows (`createJob`, `app.mjs:618-621`), even a renewal at the same address. A "place" for counting is therefore client + address + location name. Typing "Rd" for "Road" makes two places; the real fix is picking an existing location on the New job form (later).

## Adviser round 2 (on the Phase 1 diff) and what was done

| # | Point | Done |
|---|---|---|
| 1 must | A refused renewal hid the earlier certificate still in force | "Latest per place" now skips refusals. Test: granted, then refused at the same place → still in force. |
| 2 must | Lapsed certificates fell off the Overview but stayed in Needs attention; a renewed place still reminded; windows differed (6 months vs 180 days) | Renewals due = latest non-refused per place, within 180 days, **lapsed included**; the tile names how many lapsed. **The dashboard reminder uses the same latest-per-place rule** (a renewed place stops reminding). Tests for both. |
| 3 must | Open non-compliances and overdue actions left out conditionally certified jobs | Counted on all open work (not closed, referred or refused). Test: conditional certificate with an overdue action. |
| 4 must | Board tests ran with the Overview hidden | The fake now serves insights by default. 16 board tests repaired: taller desk windows, scroll-into-view on iPad and phone; the board list has a key (`board-list`) to scroll. |
| 5 | Stale numbers under the wrong chip | Only the answer for the chip still chosen is shown; the old class's numbers clear on a change. |
| 6 | The panel vanished silently on an error | "The overview could not be loaded" with Retry; the board carries on. Test. |
| 7 | "Certificate issued" included refusals | Labelled "Decided (certificate or refusal)". |
| 8 | Place key fragile | Recorded as F4. |
| 9 | UTC dates | NZ dates (`Pacific/Auckland`) in the SQL; month labels from the database's NZ month. The shape test compares with it. |
| 10 | Template revisions renumbering sections would merge | **Open.** Sections are grouped by sheet + section number + title today; revisit if a revision renumbers sections. |
| 11 | Five queries per load on a pool of 4 | **Open, harmless at today's volume.** Merge into one round trip if Neon shows load. |
| 12 | Renewal colouring 7 months vs a 6-month tile | The first six months are amber. |

**Results:** 24 server suites green (insights 13 steps). 234 Flutter tests green with the Overview on every board test. Analyze: only the existing info. Local preview with sample data in the browser.

**Not verified:** the stale-chip guard has no test (it needs delayed responses); the map (Phase 2) is not built; nothing has touched live.

---

## Phase 2 in detail: the map (owner: "yes, go ahead", 29 Nov)

**Today.** `site` holds `client_id` and free-text `address` only (`002:104-108`). Every job makes its own `site` (F4), so one real address can have several `site` rows. Nothing updates a site after creation.

**Plan.**

| Node | What |
|---|---|
| Migration `020_site_place.sql` | `site` gains nullable `lat`, `lon` (checked to NZ-ish ranges), `region`, `placed_at`, `place_source` (`lookup` / `adjusted` / `hand`). Additive, no backfill. |
| `GET /api/geocode?q=` | Server looks the address up on OpenStreetMap Nominatim (`countrycodes=nz`, `addressdetails=1`, generic app User-Agent, at most one call a second). Returns up to 3 candidates `{lat, lon, region, label}`. The URL is configurable; tests use a fake. Failure returns an empty list, never an error the user is stuck on. Peer reviewers and viewers: no. |
| Event `site.place` | `{siteId, lat, lon, region, source}`. Certifier or reviewer (viewers cannot record anyway). Validates ranges and region against the 16 NZ regions. **The lookup happens before, in the dialog, so the event itself is deterministic and replays offline.** Audited in `sync_event` like every change. |
| `GET /api/places?class=` | One row per **place on the map = client + normalised address** (F4: the several `site` rows of one address share a pin). Position = the most recently placed `site` in the group. Locations under it, with the worst state: **red** refused or corrective action overdue, **amber** renewal due within 180 days or lapsed, **blue** in progress, **green** certificate in force. Handler and cylinder jobs are left out (they certify a person or a cylinder, B11). Archived clients out; peer reviewers 403. Unplaced groups are returned too, flagged, with one `siteId` to place. |
| App: **Place on map** dialog | Opens from the job page (beside the site address) and from the map's "Not placed yet" list. Looks the address up straight away (owner Q1: auto), shows the map with a fixed pin in the middle: **move the map under the pin** to correct it (works with a finger, no fiddly marker drag). A region dropdown, prefilled from the lookup, editable. Save sends `site.place`. If the lookup finds nothing, the map opens on NZ and the user places it by hand. |
| App: **Map** card in the Overview | Under the KPI tiles. Pins coloured by worst state, a count on a pin with several locations, legend, tap a pin → client, address, each location with its stage, and Open job. Follows the class chips. **By region** beside it (stacked on phone): sites per region with in progress / in force / due counts, then "Not placed yet (N)" with Place buttons. The region list works with no map tiles (offline). |
| Tiles | `flutter_map` with OpenStreetMap tiles and the attribution. Tests use no tile layer (no network). |

**Decisions.**
- **B13.** Lookup is a server route the dialog calls; the event only carries the result. *Why:* sync events must replay without the network, and the server can throttle and swap the provider. *If wrong:* change the route; the event stays.
- **B14.** Pins group by client + normalised address, not by `site.id`. *Why:* F4. *If wrong:* group by `site.id`; data unchanged.
- **B15.** Region is a picked value from the 16 NZ regions, prefilled by the lookup. *Why:* the By region list must not split "Auckland" and "Auckland Region". *If wrong:* free text later.
- **B16.** Moving a placed site is just another `site.place` (newest wins); the history is the event log.

**Step back.** What legitimate case does this block? None: placing is optional, the board and jobs never wait on it, and an unplaced site is listed, not hidden. The privacy cost (addresses to OSM, map viewport to the tile server) is the owner's Q1 choice and happens only when someone opens Place on map or the map card.

**Deploy note.** Migration 020 applies to Neon on the first cold start after a deploy (adviser round 1, point 2). Placing the live sites is then done in the app, one yes each.

## Phases 5–6: knowing what to do next, and finding more work (owner: "yes", 29 Nov)

The owner asked: "How can this system help us to know what to do next and also help us to look for more business?" Everything below uses data the system already holds; none of it sends anything to a client by itself.

**Phase 5: renewals as booked work.**
- A **Renewals** list (from the Overview's renewals tile): every place whose latest certificate expires within 6 months or has lapsed, soonest first, with the client, the site contact, expiry, class.
- Per row: **Draft renewal email** (opens the user's own mail app with a drafted message; the system sends nothing), **Start renewal job** (New job prefilled with the same client, address, location and class; this also starts fixing F4, because the new job reuses the location), and **Record outcome**: booked / declined (with a reason) / not now, via a new sync event, so the list shows what is still unanswered.
- KPI: renewals won vs lost over 12 months.

**Phase 6: where the next job is.**
- **Uncovered classes.** For each active client: hazard classes in the substances recorded at their locations (`substance.hazard_class`) that no current certificate of theirs covers (by sheet set). "Fluidex holds class 3.1 at Site B; certified only for 6/8." A list, each row with Start job.
- **Where sites fail → offers.** The top failing sections become a prompt: e.g. "ERP missing at 6 of 17 inspections" links to the training course (sibling project `wilson_training`) and a drafted offer to the clients whose inspections failed it.
- **Same industry.** Group clients by `client.industry`: which industries Bryan already serves, to aim outreach at similar businesses (the outreach itself stays outside the system).
- **Lead source and lost reason.** On a new enquiry: how they found Assure Safety (a short pick list). On a job closed without a certificate, or a declined renewal: why. A tile shows where work comes from and why it is lost.

**Waits on.** Phase 5 and 6 are planned, not built. They come after the map (2) and the WorkSafe register (3). One question for Bryan before Phase 6: **which lead sources and lost reasons should the pick lists offer?**

## Phases (updated 29 Nov)

| Phase | What | State |
|---|---|---|
| 1 | Overview: figures, pipeline, where sites fail, renewals, issued | built, tested, not deployed |
| 2 | Map and By region (above) | building |
| 3 | WorkSafe register tile | next |
| 4 | Hours and revenue | waits on Bryan |
| 5 | Renewals as booked work | planned |
| 6 | Uncovered classes, failing sections as offers, industry, lead source | planned; pick lists from Bryan |
| Deploy | All of it; applies 020 | owner's word |

## Adviser round 3 (on the map plan and Phases 5–6) and what changed

| # | Point | Verified | Change |
|---|---|---|---|
| 1 must | Position on one `site` row: purging a job deletes its site and un-places the address | Yes (`sync/purge.mjs:143-152`) | **B14 revised:** a new table `site_place` keyed by **client + address key**; `site` is not altered. A purge leaves the pin; a client purge cascades. |
| 2 must | Two cold starts can race `migrate()` (no lock); a failed boot sticks | Yes (`db.mjs:122-128`, `api/index.mjs:24`) | 020 is `CREATE TABLE IF NOT EXISTS` only (checks inline); a test applies it twice. |
| 3 must | Preview bundle in the deploy folder | **No:** `git diff --ignore-cr-at-eol` is empty; only line endings differ from live | Kept as a deploy check: rebuild the bundle at deploy. |
| 4 must | Map tiles would load on every board visit, and a map traps scrolling | Agreed | **By region shows by default; the map loads only on "Show map".** |
| 5 must | Nominatim needs an identifying User-Agent; in-memory throttle; no search-as-you-type | Agreed | Lookup **off unless `GEOCODER_USER_AGENT` is set** (owner to choose the identity and contact); one lookup per dialog, 5 s timeout, cached per address, attribution shown. With it off, placing is by hand. |
| 6 must | `GET /api/geocode?q=` is an open proxy and logs addresses in URLs | Agreed | `POST /api/geocode {siteId}`: the server reads the site's address, never sends the client name; viewers and peer reviewers 403. Tests. |
| 7 must | `site.place` validation | Yes (`apply.mjs:92`) | `siteId` in `ID_FIELDS`; unknown site, archived client, bad lat/lon/region/source are rejections with a reason. Tests per case. |
| 8 must | "Newest wins" by arrival lets an old offline event overwrite a later correction | Yes | Applied only if its `occurredAt` is not older than the stored placement; outbox target `site.place → siteId`. |
| 9 | Job page has no `siteId` | Yes (`app.mjs:741`) | Job payload carries `siteId` and the placement; fake server too. |
| 10 | Pins at identical coordinates overlap | Agreed | Fanned out slightly on the map. |
| 11 | Chatham Islands outside the 16 regions and longitude range | Agreed | Region list adds Chatham Islands; region nullable; longitude 165..180 or −180..−175. |
| 12 | Tile seam and policy | Agreed | Tile layer injectable (none in tests); app package name set; URL in one place. |
| 13 | Store the placed address | Agreed | `site_place.placed_address`. |
| 14 | Share the place logic | Partly | Same address key as insights (`lower(trim())`). |
| 15 must | Renewal reusing the location rewrites issued documents (substances read live) | Yes (`app.mjs:1166, 1220`) | Phase 5: reuse client and address, new location with substances copied. |
| 16 must | "Uncovered classes" needs thresholds and a class mapping | Agreed | Phase 6 asks Bryan; worded "worth a conversation" until then. |
| 17 must ask | Offering training on the back of own inspection findings: impartiality (IPS), and the Unsolicited Electronic Messages Act | Agreed | Question for Bryan before designing. |
| 18 | One ranked "Next" list | Agreed | Added to Phase 5. |
| 19 | No site contact; outcome must reference a certificate; renewal link | Agreed | Phase 5: `renews_certificate_id` on job; outcome by certificate. |
| 20, 21 | Lead source touches `createJob`; lost reason rides on `job.transition` reason; industry free text | Agreed | Pick lists asked of Bryan. |

**Questions for Bryan (Phases 5–6):**
1. Which hazard classes and quantities mean a site needs a location certificate, so the system can say which clients may need another one?
2. Are you comfortable with the system suggesting training or other services to clients whose inspections failed a section? (Certifier impartiality; any email would need their consent and an unsubscribe.)
3. How do new clients find you (list the options), and what reasons should we offer when work is lost?

**Question for the owner:** the address lookup must identify the app to OpenStreetMap. What name and contact email should it send (e.g. "Assure Safety Field, admin@…")? Until then, sites are placed by hand.

## Built: Phase 2 (29 Nov) and adviser round 4 (on the diff)

**Seen in the browser (local preview, invented data):** OpenStreetMap's public tile server **refuses this app** ("Access blocked", 403). The map background is therefore off unless a provider is set at build time (`--dart-define=MAP_TILE_URL=…`, `MAP_ATTRIBUTION`); without one, the map says "Map background not set up yet". The region list, the not-placed list and the pins work regardless.

| # | Point | Done |
|---|---|---|
| 1 must | Address key in JS (`trim()` strips newlines/tabs) vs SQL (`trim()` spaces only): a placement could be recorded and never show | The key is computed in SQL inside the event. Test: an address with a trailing newline. |
| 2 must | A device clock ahead could lock the pin | `placed_at = LEAST(occurredAt, now())`. Test. |
| 3 must | Offline, the dialog claimed success | If the event is still queued: "Saved on this device. It will be sent when you are back online." Test. |
| 4 must | Hand placement could save at country zoom | Save needs zoom ≥ 14 when placing by hand, with a hint. Test. |
| 5 | A refusal stayed red after a later certificate at the place | Superseded refusals are not red. Test. |
| 6 | Blank addresses grouped into one pin | Off the map; `site.place` refuses a blank address. |
| 7 | State rules under-tested | Tests: overdue red, lapsed amber, renewal under way blue, closed refusal not red, worst of two locations. |
| 8 | Lookup client untested | Unit test with a stub: only the address goes out, NZ only, regions named, cached, a 403 is a failure. |
| 9 | Provider failure read as "not found" | `failed: true`; the dialog says it could not be looked up. Test. |
| 10 | Lookup queue unbounded | At most 3 waiting, then "busy"; cache capped at 500. |
| 11 | Pins without a region | A region is required to save. |
| 12 | Two cold starts racing 020 | `migrate()` retries once on a duplicate-object error (23505, 42P07, 42710). |
| 13–16 | Empty map under a filter; fit after placing; Chathams stretch the view; Open job opened the wrong job; provenance on moving | All done. |
| 3 (round 3) | `placed: false` (a newer placement already stored) is not surfaced in the dialog | **Open, minor:** rare (two people placing one site); the map shows the newer one after reload. |

**Results:** 25 server suites green (places: 21 steps). Flutter 246 tests green. Analyze: only the existing info. The deploy bundle (`apps/server/public`) is unchanged; preview builds went to the scratchpad.

**Waiting on the owner before the map is useful live:**
1. **Map background:** OpenStreetMap's free tiles refuse the app. Options: LINZ Basemaps (NZ government, free, needs an API key from basemaps.linz.govt.nz) or a paid provider (MapTiler, Mapbox, Stadia). Recommended: LINZ.
2. **Address lookup identity:** Nominatim needs the app named with a contact, e.g. "Assure Safety Field (admin@…)", set as `GEOCODER_USER_AGENT` on Vercel. Until both are set, sites can be listed by region only once placed, and placing by hand needs a map background.

**Map background: LINZ Basemaps (29 Nov, owner: "fix LINZ basemaps").** Tiles from `https://basemaps.linz.govt.nz/v1/tiles/topo-raster/WebMercatorQuad/{z}/{x}/{y}.webp` (Topo Gridless Maps; the "Topolite" and "Topographic" styles are vector-only), attribution "© CC BY 4.0 LINZ" as on LINZ's own viewer. Checked in the browser: tiles load from the local preview with no key. LINZ's viewer says its individual keys are "for individual users" and asks shared or public apps to request a **free Developer API key** (Contact us on basemaps.linz.govt.nz). Once issued, build with `--dart-define=LINZ_API_KEY=…`; nothing else changes.

## Phase 2b: the page answers clicks (owner, 29 Nov)

**Ask.** "Are you happy with what you see if you are Bryan … fix all that. And the map to respond as you click … say you click those 7 jobs in progress, seeing corresponding sites will be great."

**Looked at as Bryan (browser, sample data):**
- G1. With the map open, the mouse wheel zooms the map instead of scrolling the page.
- G2. Grey squares where LINZ has no tiles (open sea).
- G3. The map is hidden behind "Show map", though "see these places by location" was the first ask.
- G4. Nothing cross-filters: the figures, pipeline and map ignore each other (C3, the Power BI habit).

**Plan.**
| Node | Change |
|---|---|
| `/api/places` jobs | Each job also carries `inForce`, `renewalDue`, `openNc` (the same rules as the Overview figures: open work, non-compliant finding without a verified action), so the app can filter without a second query. |
| KPI tiles | Tap to focus: Jobs in progress, Certificates in force, Renewals due, Open non-compliances. Tap again (or Clear) to drop it. The chosen tile is outlined. |
| Pipeline bars | Tap a stage to focus the map on jobs at that stage. |
| Where the work is | Shows only the sites matching the focus (map, regions and Not placed yet), fits the map to them, opens the map if it was closed, and says what it shows: "Jobs in progress: 5 sites (6 of 7 jobs; 1 is not on the map)". Handler/cylinder jobs and jobs without an address are named as not on the map, so the numbers reconcile with the tile. |
| Region rows | Tap a region to zoom the map to it; tap again to see all. |
| Map | Mouse-wheel zoom off (zoom buttons and pinch instead), so the page scrolls (G1); sea-coloured background (G2); open by default on a wide screen when tiles are set up, the list first on a phone (G3). |

**Step back.** Nothing is written; every change is a read or a view. Showing the map by default sends the viewport to LINZ (a government service the owner chose) on each board visit on a wide screen; on a phone it stays a list.

## Phase 5 built: renewals as booked work (29 Nov)

- **Start renewal** on the job page (a certificate that is not a refusal): `POST /api/jobs/:id/renew` makes the new job under the same client, address, location name, class and scope, with **its own location and the substances copied** (adviser round 3, 15: the issued certificate keeps reading its own), linked by `job.renews_certificate_id` (migration 021, additive). Once per certificate: a second press opens the renewal under way. The declared maximum quantities are confirmed again, not carried over.
- **Needs attention:** a renewal under way answers the "start the renewal" reminder.
- **Draft renewal email:** opens the user's own mail app, to the site contact, naming the certificate, place and expiry; the system sends nothing.
- Not yet: renewals won/lost and lost reasons (Bryan's pick lists, question 3 of Phases 5–6).

Tests: `apps/server/test/renew.test.mjs` (7), `apps/mobile/test/renewal_test.dart` (4).

## Phases (updated 29 Nov, evening)

| Phase | What | State |
|---|---|---|
| 1 | Overview | built |
| 2, 2b | Map, LINZ tiles, figures and stages focus the map | built |
| 3 | WorkSafe register (15 working days, record, remind, count) | built |
| 4 | Hours and revenue | waits on Bryan |
| 5 | Renewals: start, email; won/lost later | built (first part) |
| 6 | Uncovered classes, offers, lead source | waits on Bryan |
| Quantity limits | Stop over the authorisation | built; four questions for Bryan |
| Deploy | Migrations 020–022 apply on the first cold start | owner's word |

### Adviser round 5 (on the renewals diff) and what was done

| # | Point | Done |
|---|---|---|
| 1 must | A refused or issued renewal still counted as "under way" (silenced the reminder; blocked a new start) | "Under way" = linked, not closed or referred, **and no certificate of its own**, in all three places. Test. |
| 2 must | After Start renewal the screen kept the old job's state | The job screen is keyed by its id. |
| 3 must | Client purge would hit the new foreign key | `ON DELETE SET NULL` (021 not deployed yet). Test. |
| 4 must | Two quick presses could make two renewals | Locked on the certificate inside the transaction, re-checked. |
| 5 | Handler, cylinder and container jobs lost their certificate fields | Their subject and units are copied; a location's declared quantities are not. |
| 6 | Scope choices copied unchecked | Validated; if no longer offered: "start it as a new job and choose the scope again". |
| 7 | No audit record of who started it | `job.renew` in the event log. Test. |
| 8 | Three rules for "under way" (reminder, map, Overview) | Reminder and job page share one; the Overview's figure still counts the certificate as due until renewed (it is). |
| 9, 10 | Email to the first contact; empty place; no name in the sign-off | To the site manager or blank; client name fallback; signed with the user's name. |

Server 28 suites green (renew 10 steps); app 260 green.
