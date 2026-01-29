/*
  # Deduplicate Ads Table (Simple Approach)

  ## Problem
  ads table has 5,629 records but only 1,486 unique ad_ids (4,143 duplicates)
  
  ## Solution
  Keep one record per ad_id (the most recent one) and add unique constraint
*/

-- Create new deduplicated table
CREATE TABLE ads_new (LIKE ads INCLUDING ALL);

-- Insert deduplicated data (keeping most recent record per ad_id)
INSERT INTO ads_new
SELECT DISTINCT ON (ad_id) *
FROM ads
WHERE ad_id IS NOT NULL AND ad_id != ''
ORDER BY ad_id, created_at DESC;

-- Drop old table and rename new one
DROP TABLE ads CASCADE;
ALTER TABLE ads_new RENAME TO ads;

-- Add unique constraint
ALTER TABLE ads ADD CONSTRAINT ads_ad_id_unique UNIQUE (ad_id);

-- Recreate RLS
ALTER TABLE ads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON ads
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON ads
  FOR INSERT WITH CHECK (true);
