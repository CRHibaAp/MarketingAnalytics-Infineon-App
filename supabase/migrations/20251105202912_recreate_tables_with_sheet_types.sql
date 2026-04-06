/*
  # Recreate Campaign Analytics Tables with Sheet Types
  
  1. Changes
    - Drop and recreate all tables to support multiple sheet types per record
    - Each record can belong to multiple sheet types (stored as text array)
    - Add all necessary columns for different sheet type variations
  
  2. Tables
    - campaigns: Campaign-level metrics with 9 sheet types
    - ads: Ad-level metrics with 8 sheet types
    - locations: Location-level metrics with 6 sheet types
    - keywords: Keyword-level metrics with 8 sheet types
  
  3. Security
    - Enable RLS on all tables
    - Add policies for public read access (adjust based on requirements)
*/

-- Drop existing tables
DROP TABLE IF EXISTS campaigns CASCADE;
DROP TABLE IF EXISTS ads CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS keywords CASCADE;

-- Campaigns table (Campaign-Report with 9 sheet types)
CREATE TABLE campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id text,
  campaign text NOT NULL,
  clicks integer DEFAULT 0,
  cost numeric DEFAULT 0,
  avgcost numeric DEFAULT 0,
  convvalue numeric DEFAULT 0,
  interactions integer DEFAULT 0,
  interactionrate numeric DEFAULT 0,
  engagements integer DEFAULT 0,
  engagementrate numeric DEFAULT 0,
  ctr numeric DEFAULT 0,
  conversions numeric DEFAULT 0,
  revenue numeric DEFAULT 0,
  avgcpc numeric DEFAULT 0,
  global_average numeric,
  global_avg_engagement numeric,
  global_avg_cost numeric,
  total_cost numeric,
  total_ctr numeric,
  avg_conversions numeric,
  roas numeric,
  min_expenseindex numeric,
  max_expenseindex numeric,
  sheet_types text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Ads table (Ad-Report with 8 sheet types)
CREATE TABLE ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id text,
  campaign text NOT NULL,
  ad_id text,
  ad_name text,
  ad_group_id text,
  ad_group text,
  cost numeric DEFAULT 0,
  avg_cost numeric DEFAULT 0,
  conv_value numeric DEFAULT 0,
  interactions integer DEFAULT 0,
  interaction_rate numeric DEFAULT 0,
  engagements integer DEFAULT 0,
  engagement_rate numeric DEFAULT 0,
  ctr numeric DEFAULT 0,
  conversions numeric DEFAULT 0,
  conversions_by_conv_time numeric DEFAULT 0,
  revenue numeric DEFAULT 0,
  impressions integer DEFAULT 0,
  clicks integer DEFAULT 0,
  final_url text,
  global_average numeric,
  global_avg_engagements numeric,
  global_avg_cost numeric,
  total_cost numeric,
  total_convvalue numeric,
  total_interactions integer,
  total_conversions numeric,
  roas numeric,
  min_expenseindex numeric,
  max_expenseindex numeric,
  sheet_types text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Locations table (Location-Report with 6 sheet types)
CREATE TABLE locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location text NOT NULL,
  campaign text,
  adgroup text,
  cost numeric DEFAULT 0,
  clicks integer DEFAULT 0,
  avgcost numeric DEFAULT 0,
  convvalue numeric DEFAULT 0,
  interactions integer DEFAULT 0,
  interactionrate numeric DEFAULT 0,
  ctr numeric DEFAULT 0,
  conversions numeric DEFAULT 0,
  avgcpc numeric DEFAULT 0,
  global_average numeric,
  global_avg_cost numeric,
  total_cost numeric,
  max_ctr numeric,
  max_conversions numeric,
  roas numeric,
  min_expenseindex numeric,
  max_expenseindex numeric,
  sheet_types text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Keywords table (Keyword-Report with 8 sheet types)
CREATE TABLE keywords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword_id text,
  keyword text,
  campaign_id text,
  campaign text,
  location text,
  adgroup text,
  cost numeric DEFAULT 0,
  avgcost numeric DEFAULT 0,
  convvalue numeric DEFAULT 0,
  interactions integer DEFAULT 0,
  interactionrate numeric DEFAULT 0,
  engagements integer DEFAULT 0,
  engagementrate numeric DEFAULT 0,
  ctr numeric DEFAULT 0,
  conversions numeric DEFAULT 0,
  revenue numeric DEFAULT 0,
  clicks integer DEFAULT 0,
  global_average numeric,
  global_avg_engagement_rate numeric,
  global_avg_cost numeric,
  total_cost numeric,
  max_ctr numeric,
  max_conversions numeric,
  avgcpc numeric DEFAULT 0,
  roas numeric,
  min_expenseindex numeric,
  max_expenseindex numeric,
  sheet_types text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE keywords ENABLE ROW LEVEL SECURITY;

-- Public read policies (adjust as needed)
CREATE POLICY "Allow public read on campaigns"
  ON campaigns FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert on campaigns"
  ON campaigns FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public read on ads"
  ON ads FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert on ads"
  ON ads FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public read on locations"
  ON locations FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert on locations"
  ON locations FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public read on keywords"
  ON keywords FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert on keywords"
  ON keywords FOR INSERT
  TO public
  WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX idx_campaigns_sheet_types ON campaigns USING gin(sheet_types);
CREATE INDEX idx_ads_sheet_types ON ads USING gin(sheet_types);
CREATE INDEX idx_locations_sheet_types ON locations USING gin(sheet_types);
CREATE INDEX idx_keywords_sheet_types ON keywords USING gin(sheet_types);
