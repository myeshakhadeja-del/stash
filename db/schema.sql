CREATE TABLE IF NOT EXISTS vault_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('Notes', 'Links', 'Credentials', 'Codes', 'Personal')),
  content text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Attachments. Bytes live in their own table so listing items never loads them.
CREATE TABLE IF NOT EXISTS vault_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES vault_items(id) ON DELETE CASCADE,
  name text NOT NULL,
  mime text NOT NULL,
  size integer NOT NULL,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS vault_files_item_id_idx ON vault_files (item_id);

-- Organizer: a folder per item and an optional "don't forget" date.
ALTER TABLE vault_items
  ADD COLUMN IF NOT EXISTS bucket text NOT NULL DEFAULT 'Unsorted'
    CHECK (bucket IN ('Unsorted', 'School', 'Study', 'Ideas', 'Personal')),
  ADD COLUMN IF NOT EXISTS due_on date;
