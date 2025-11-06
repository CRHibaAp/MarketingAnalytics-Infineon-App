/*
  # Add Sheet Type and Analysis Columns

  1. Updates to Tables
    - Add `sheet_type` column to track analysis category
    - Add `global_average` columns where applicable
    - Add `roas` column for ROAS calculations
    - Add `keyword_id` and `keyword` to keywords table
    - Add expense trend indicators
  
  2. Sheet Types
    - Lower Expend Trend (< 500)
    - Higher Expend Trend (> 500)
    - AvgCost > GlobalAvg (True/False)
    - AvgEngagement > GlobalAvg (True/False)
    - Aggregation
    - ROAS
    - Page Engagement Trend
*/

-- Add sheet_type column to all tables
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS sheet_type text;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS sheet_type text;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS sheet_type text;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS sheet_type text;

-- Add global average columns
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS global_avg_cost decimal DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS global_avg_engagement decimal DEFAULT 0;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS global_avg_cost decimal DEFAULT 0;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS global_avg_cost decimal DEFAULT 0;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS global_avg_engagement_rate decimal DEFAULT 0;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS global_avg_cost decimal DEFAULT 0;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS global_avg_engagements decimal DEFAULT 0;

-- Add ROAS columns
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS roas decimal DEFAULT 0;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS roas decimal DEFAULT 0;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS roas decimal DEFAULT 0;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS roas decimal DEFAULT 0;

-- Add keyword specific columns
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS keyword_id text;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS keyword_name text;

-- Add expense trend type
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS expense_trend text;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS expense_trend text;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS expense_trend text;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS expense_trend text;

-- Add aggregation flag
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS is_aggregation boolean DEFAULT false;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS is_aggregation boolean DEFAULT false;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS is_aggregation boolean DEFAULT false;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS is_aggregation boolean DEFAULT false;

-- Add max CTR and conversions for aggregations
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS max_ctr decimal DEFAULT 0;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS max_conversions decimal DEFAULT 0;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS max_ctr decimal DEFAULT 0;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS max_conversions decimal DEFAULT 0;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS max_ctr decimal DEFAULT 0;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS max_conversions decimal DEFAULT 0;

-- Add total cost for aggregations
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS total_cost decimal DEFAULT 0;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS total_cost decimal DEFAULT 0;
ALTER TABLE keywords ADD COLUMN IF NOT EXISTS total_cost decimal DEFAULT 0;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS total_cost decimal DEFAULT 0;

-- Create indexes for new columns
CREATE INDEX IF NOT EXISTS idx_campaigns_sheet_type ON campaigns(sheet_type);
CREATE INDEX IF NOT EXISTS idx_locations_sheet_type ON locations(sheet_type);
CREATE INDEX IF NOT EXISTS idx_keywords_sheet_type ON keywords(sheet_type);
CREATE INDEX IF NOT EXISTS idx_ads_sheet_type ON ads(sheet_type);

CREATE INDEX IF NOT EXISTS idx_campaigns_expense_trend ON campaigns(expense_trend);
CREATE INDEX IF NOT EXISTS idx_locations_expense_trend ON locations(expense_trend);
CREATE INDEX IF NOT EXISTS idx_keywords_expense_trend ON keywords(expense_trend);
CREATE INDEX IF NOT EXISTS idx_ads_expense_trend ON ads(expense_trend);
