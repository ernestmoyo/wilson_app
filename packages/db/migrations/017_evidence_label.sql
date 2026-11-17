-- Evidence names (Tatenda, 17 Nov 2026): "our pics need to be named".
-- An optional name the person attaching the file gives it. File names in the
-- check sheet PDF and the ZIP become "Item 7.1 - 1 - <label>.jpg"; without a
-- label they stay as they were. Additive: nothing existing changes.
ALTER TABLE evidence ADD COLUMN IF NOT EXISTS label text
  CHECK (label IS NULL OR (length(label) BETWEEN 1 AND 80));
