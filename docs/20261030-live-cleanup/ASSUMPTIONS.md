# Assumptions behind the 30 October 2026 live cleanup plan (revision 2)

Each one is checkable before Phase 3; if it fails, the decision it supports is
revisited first.

| # | Assumption | Rests on | If false |
|---|---|---|---|
| A1 | The 30 Oct inventory is current when Phase 3 runs: clients #3–#19 are the whole demo set, #1/#20/#21 are the only real ones, jobs 23 and 24 are Tatenda's two mistakes | coordinator's read-only run, owner's yes; Tatenda's confirmation pending (Q5) | `purge.mjs plan` re-reads live and refuses on any name or count mismatch |
| A2 | No schema change is needed: both purge events are DELETEs over existing tables, the F7 fix is a query change, class-required is validation | §2a FK map; `sync_event.result` exists since migration 011 | A migration would be additive and run on first boot (`db.mjs:107-125`) |
| A3 | User 1 (Bryan Wilson) is the certificate holder on live, so `client.purge` can run under that login | migration 016 sets `is_certificate_holder` when TST100250 is unique | Give user 1 `admin` through People, or relax B3 to `DECIDER` (Q2) |
| A4 | The 3 demo evidence objects (jobs 10, 17, 18) are not byte-identical to any Argenta or Fluidex object | `inventory.sql` query 5 ran on 30 Oct | The Blob rule keeps any shared key regardless; the snapshot still downloads every file |
| A5 | Neon can branch or restore the live database at a timestamp inside its history window | Neon product behaviour; **not documented in this repo** (only DO's PITR, `docs/DIGITALOCEAN.md:91`) | The JSON + files snapshot is the only rollback; the owner decides whether that is enough before 3c (Q7) |
| A6 | Tatenda's jobs 23 and 24 carry no signature, interests, peer review, certificate or accepted evidence | inventory: stage site_inspection, 0 evidence, created minutes before job 25 | `job.purge` refuses with the clause; Bryan decides what to do with the record |
| A7 | Fluidex jobs 23, 24 and 25 share one `hs_location` ("Wash plant - Ground floor") | same client, same location name; `hs_location` is `UNIQUE (site_id, name)` only if the same site row was reused — the New job dialog creates a new site and location per job (`app.mjs:557-561`), so they are probably three location rows | Either way `job.purge` removes a location only when no other job or inspection names it |
| A8 | Demo certificates are not statutory records, so IPS 21(6) retention does not bind them | a certificate over fictitious data is not one issued under reg 6.x | The owner has decided to delete regardless; the snapshot keeps a copy |
| A9 | Tatenda will keep using Bryan's login until Q6 is answered, so `job.purge` under `DECIDER` is usable by her today | F10 | If she gets a reviewer login, Bryan deletes mistakes, or B2's role is widened |
