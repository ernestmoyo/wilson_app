-- Where a client's site is on the map (docs/20261129-landing, Phase 2,
-- adviser round 3). Keyed by client + address key, not by site row: every
-- job makes its own site row (F4), and purging a job must not un-place the
-- address. `site` itself is not altered.
--
-- Re-runnable on purpose: migrate() has no lock and two cold starts can race.
-- Additive only; nothing is backfilled. Placing live sites is done in the app.

CREATE TABLE IF NOT EXISTS site_place (
  client_id      bigint NOT NULL REFERENCES client(id) ON DELETE CASCADE,
  address_key    text   NOT NULL,                 -- lower(trim(site.address))
  lat            double precision NOT NULL CHECK (lat BETWEEN -53 AND -28),
  -- Mainland and offshore islands, and the Chatham Islands past 180.
  lon            double precision NOT NULL CHECK ((lon BETWEEN 165 AND 180) OR (lon BETWEEN -180 AND -175)),
  region         text,
  source         text   NOT NULL CHECK (source IN ('lookup', 'adjusted', 'hand')),
  placed_address text   NOT NULL,                 -- the address as it was when placed
  placed_at      timestamptz NOT NULL,
  placed_by      bigint REFERENCES app_user(id),
  PRIMARY KEY (client_id, address_key)
);
