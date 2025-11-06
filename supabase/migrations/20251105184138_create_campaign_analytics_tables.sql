/*
  # Create Campaign Analytics Tables

  1. New Tables
    - `campaigns`
      - `id` (uuid, primary key)
      - `campaign_id` (text, nullable for some reports)
      - `campaign_name` (text, unique identifier)
      - `clicks` (integer)
      - `cost` (decimal)
      - `avg_cost` (decimal)
      - `engagements` (integer)
      - `ctr` (decimal)
      - `conversions` (decimal)
      - `revenue` (decimal)
      - `created_at` (timestamp)
    
    - `locations`
      - `id` (uuid, primary key)
      - `location` (text)
      - `campaign_name` (text, foreign key)
      - `adgroup` (text)
      - `cost` (decimal)
      - `clicks` (integer)
      - `avg_cost` (decimal)
      - `conv_value` (decimal)
      - `interactions` (integer)
      - `interaction_rate` (decimal)
      - `ctr` (decimal)
      - `conversions` (decimal)
      - `avg_cpc` (decimal)
      - `expense_index` (decimal)
      - `created_at` (timestamp)
    
    - `keywords`
      - `id` (uuid, primary key)
      - `keyword_id` (text)
      - `keyword` (text)
      - `campaign_name` (text, foreign key)
      - `location` (text)
      - `adgroup` (text)
      - `cost` (decimal)
      - `clicks` (integer)
      - `avg_cost` (decimal)
      - `conv_value` (decimal)
      - `interactions` (integer)
      - `interaction_rate` (decimal)
      - `engagement_rate` (decimal)
      - `ctr` (decimal)
      - `conversions` (decimal)
      - `revenue` (decimal)
      - `created_at` (timestamp)
    
    - `ads`
      - `id` (uuid, primary key)
      - `campaign_id` (text)
      - `campaign_name` (text, foreign key)
      - `ad_id` (text)
      - `ad_name` (text)
      - `ad_group_id` (text)
      - `ad_group` (text)
      - `cost` (decimal)
      - `avg_cost` (decimal)
      - `conv_value` (decimal)
      - `interactions` (integer)
      - `interaction_rate` (decimal)
      - `engagements` (integer)
      - `engagement_rate` (decimal)
      - `ctr` (decimal)
      - `conversions` (decimal)
      - `revenue` (decimal)
      - `impressions` (integer)
      - `clicks` (integer)
      - `final_url` (text)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for public read access (no auth required per user request)
*/

-- Create campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id text,
  campaign_name text NOT NULL,
  clicks integer DEFAULT 0,
  cost decimal DEFAULT 0,
  avg_cost decimal DEFAULT 0,
  engagements integer DEFAULT 0,
  ctr decimal DEFAULT 0,
  conversions decimal DEFAULT 0,
  revenue decimal DEFAULT 0,
  expense_index decimal DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create locations table
CREATE TABLE IF NOT EXISTS locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location text NOT NULL,
  campaign_name text NOT NULL,
  adgroup text DEFAULT '--',
  cost decimal DEFAULT 0,
  clicks integer DEFAULT 0,
  avg_cost decimal DEFAULT 0,
  conv_value decimal DEFAULT 0,
  interactions integer DEFAULT 0,
  interaction_rate decimal DEFAULT 0,
  ctr decimal DEFAULT 0,
  conversions decimal DEFAULT 0,
  avg_cpc decimal DEFAULT 0,
  expense_index decimal DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create keywords table
CREATE TABLE IF NOT EXISTS keywords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword_id text,
  keyword text,
  campaign_name text NOT NULL,
  location text,
  adgroup text DEFAULT '--',
  cost decimal DEFAULT 0,
  clicks integer DEFAULT 0,
  avg_cost decimal DEFAULT 0,
  conv_value decimal DEFAULT 0,
  interactions integer DEFAULT 0,
  interaction_rate decimal DEFAULT 0,
  engagement_rate decimal DEFAULT 0,
  ctr decimal DEFAULT 0,
  conversions decimal DEFAULT 0,
  revenue decimal DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create ads table
CREATE TABLE IF NOT EXISTS ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id text,
  campaign_name text NOT NULL,
  ad_id text,
  ad_name text DEFAULT '--',
  ad_group_id text,
  ad_group text,
  cost decimal DEFAULT 0,
  avg_cost decimal DEFAULT 0,
  conv_value decimal DEFAULT 0,
  interactions integer DEFAULT 0,
  interaction_rate decimal DEFAULT 0,
  engagements integer DEFAULT 0,
  engagement_rate decimal DEFAULT 0,
  ctr decimal DEFAULT 0,
  conversions decimal DEFAULT 0,
  revenue decimal DEFAULT 0,
  impressions integer DEFAULT 0,
  clicks integer DEFAULT 0,
  final_url text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE keywords ENABLE ROW LEVEL SECURITY;
ALTER TABLE ads ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (no authentication required)
CREATE POLICY "Public can view campaigns"
  ON campaigns FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can view locations"
  ON locations FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can view keywords"
  ON keywords FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Public can view ads"
  ON ads FOR SELECT
  TO anon
  USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_campaigns_name ON campaigns(campaign_name);
CREATE INDEX IF NOT EXISTS idx_locations_campaign ON locations(campaign_name);
CREATE INDEX IF NOT EXISTS idx_keywords_campaign ON keywords(campaign_name);
CREATE INDEX IF NOT EXISTS idx_ads_campaign ON ads(campaign_name);
