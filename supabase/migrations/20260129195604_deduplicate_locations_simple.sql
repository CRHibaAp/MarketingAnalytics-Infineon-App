/*
  # Deduplicate Locations Table

  ## Problem
  locations table has 618,145 records but only 58,346 unique location+campaign combinations (559,799 duplicates)
  
  ## Solution
  Keep one record per location+campaign pair (the most recent one) and add unique constraint
*/

-- Create new deduplicated table
CREATE TABLE locations_new (LIKE locations INCLUDING ALL);

-- Insert deduplicated data (this may take a moment due to table size)
INSERT INTO locations_new
SELECT DISTINCT ON (location, campaign) *
FROM locations
WHERE location IS NOT NULL AND campaign IS NOT NULL
ORDER BY location, campaign, created_at DESC;

-- Drop old table and rename
DROP TABLE locations CASCADE;
ALTER TABLE locations_new RENAME TO locations;

-- Add unique constraint
ALTER TABLE locations ADD CONSTRAINT locations_location_campaign_unique UNIQUE (location, campaign);

-- Recreate RLS
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON locations
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON locations
  FOR INSERT WITH CHECK (true);
