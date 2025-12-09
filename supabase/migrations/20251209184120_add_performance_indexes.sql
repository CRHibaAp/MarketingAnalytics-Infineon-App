/*
  # Add Performance Indexes

  1. Performance Improvements
    - Add index on `cost` column for all tables (used for ordering)
    - Add index on `roas` column for filtering
    - Add index on `location`, `campaign`, and other frequently searched columns
  
  2. Notes
    - These indexes will significantly improve query performance
    - Prevents timeout errors on large datasets
*/

-- Locations table indexes
CREATE INDEX IF NOT EXISTS idx_locations_cost ON locations(cost DESC);
CREATE INDEX IF NOT EXISTS idx_locations_roas ON locations(roas DESC);
CREATE INDEX IF NOT EXISTS idx_locations_location ON locations(location);

-- Campaigns table indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_cost ON campaigns(cost DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_roas ON campaigns(roas DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_campaign ON campaigns(campaign);

-- Ads table indexes
CREATE INDEX IF NOT EXISTS idx_ads_cost ON ads(cost DESC);
CREATE INDEX IF NOT EXISTS idx_ads_roas ON ads(roas DESC);
CREATE INDEX IF NOT EXISTS idx_ads_campaign ON ads(campaign);

-- Keywords table indexes
CREATE INDEX IF NOT EXISTS idx_keywords_cost ON keywords(cost DESC);
CREATE INDEX IF NOT EXISTS idx_keywords_roas ON keywords(roas DESC);
CREATE INDEX IF NOT EXISTS idx_keywords_keyword ON keywords(keyword);
