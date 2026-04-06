/*
  # Create Higher Expense Trend Table

  1. New Tables
    - `higher_expense_trend`
      - `id` (uuid, primary key) - Unique identifier
      - `campaign_id_d` (text) - Campaign ID
      - `campaign` (text) - Campaign name
      - `ad_id_d` (text) - Ad ID
      - `ad_name_d` (text) - Ad name
      - `ad_group_id_d` (text) - Ad group ID
      - `ad_group_d` (text) - Ad group name
      - `cost_d` (numeric) - Cost
      - `clicks_d` (integer) - Number of clicks
      - `avg_cost_d` (numeric) - Average cost
      - `conv_value_d` (numeric) - Conversion value
      - `interactions_d` (integer) - Interactions count
      - `interaction_rate_d` (text) - Interaction rate (stored as text due to % format)
      - `engagements_d` (integer) - Engagements count
      - `engagement_rate_d` (text) - Engagement rate
      - `ctr_d` (text) - Click-through rate
      - `conversions_2_d` (numeric) - Conversions
      - `revenue_d` (numeric) - Revenue
      - `impr_d` (integer) - Impressions
      - `final_url_d` (text) - Final URL
      - `max_expenseindex` (numeric) - Maximum expense index
      - `created_at` (timestamptz) - Record creation timestamp
      
  2. Security
    - Enable RLS on `higher_expense_trend` table
    - Add policy for public read access (adjust based on your security requirements)
*/

CREATE TABLE IF NOT EXISTS higher_expense_trend (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id_d text,
  campaign text,
  ad_id_d text,
  ad_name_d text,
  ad_group_id_d text,
  ad_group_d text,
  cost_d numeric DEFAULT 0,
  clicks_d integer DEFAULT 0,
  avg_cost_d numeric DEFAULT 0,
  conv_value_d numeric DEFAULT 0,
  interactions_d integer DEFAULT 0,
  interaction_rate_d text,
  engagements_d integer,
  engagement_rate_d text,
  ctr_d text,
  conversions_2_d numeric DEFAULT 0,
  revenue_d numeric DEFAULT 0,
  impr_d integer,
  final_url_d text,
  max_expenseindex numeric,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE higher_expense_trend ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to higher expense trend data"
  ON higher_expense_trend
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to higher expense trend data"
  ON higher_expense_trend
  FOR INSERT
  TO public
  WITH CHECK (true);