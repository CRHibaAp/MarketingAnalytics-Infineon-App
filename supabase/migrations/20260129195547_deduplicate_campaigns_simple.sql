/*
  # Deduplicate Campaigns Table

  ## Problem
  campaigns table has 2,179 records but only 274 unique campaign_ids (1,905 duplicates)
  
  ## Solution
  Keep one record per campaign_id (the most recent one) and add unique constraint
*/

-- Create new deduplicated table
CREATE TABLE campaigns_new (LIKE campaigns INCLUDING ALL);

-- Insert deduplicated data
INSERT INTO campaigns_new
SELECT DISTINCT ON (campaign_id) *
FROM campaigns
WHERE campaign_id IS NOT NULL AND campaign_id != ''
ORDER BY campaign_id, created_at DESC;

-- Drop old table and rename
DROP TABLE campaigns CASCADE;
ALTER TABLE campaigns_new RENAME TO campaigns;

-- Add unique constraint
ALTER TABLE campaigns ADD CONSTRAINT campaigns_campaign_id_unique UNIQUE (campaign_id);

-- Recreate RLS
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON campaigns
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON campaigns
  FOR INSERT WITH CHECK (true);
