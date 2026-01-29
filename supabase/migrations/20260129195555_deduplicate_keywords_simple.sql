/*
  # Deduplicate Keywords Table

  ## Problem
  keywords table has 4,713 records but only 2,863 unique keyword_ids (1,850 duplicates)
  
  ## Solution
  Keep one record per keyword_id (the most recent one) and add unique constraint
*/

-- Create new deduplicated table
CREATE TABLE keywords_new (LIKE keywords INCLUDING ALL);

-- Insert deduplicated data
INSERT INTO keywords_new
SELECT DISTINCT ON (keyword_id) *
FROM keywords
WHERE keyword_id IS NOT NULL AND keyword_id != ''
ORDER BY keyword_id, created_at DESC;

-- Drop old table and rename
DROP TABLE keywords CASCADE;
ALTER TABLE keywords_new RENAME TO keywords;

-- Add unique constraint
ALTER TABLE keywords ADD CONSTRAINT keywords_keyword_id_unique UNIQUE (keyword_id);

-- Recreate RLS
ALTER TABLE keywords ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON keywords
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON keywords
  FOR INSERT WITH CHECK (true);
