/*
  # Create Keyword Positions Table

  1. New Tables
    - `keyword_positions`
      - `id` (uuid, primary key)
      - `keyword` (text) - The search keyword
      - `position` (integer) - Current ranking position
      - `previous_position` (integer) - Previous ranking position
      - `search_volume` (integer) - Monthly search volume
      - `keyword_difficulty` (integer) - Keyword difficulty score
      - `cpc` (numeric) - Cost per click
      - `url` (text) - The ranking URL
      - `traffic` (integer) - Estimated traffic
      - `traffic_percentage` (numeric) - Traffic as percentage
      - `traffic_cost` (numeric) - Estimated traffic cost
      - `competition` (numeric) - Competition level
      - `number_of_results` (bigint) - Total search results
      - `trends` (text) - Monthly trends data
      - `timestamp` (date) - Data collection date
      - `serp_features` (text) - SERP features present
      - `keyword_intents` (text) - Keyword intent types
      - `position_type` (text) - Type of position (Organic, AI overview, etc)
      - `created_at` (timestamptz) - Record creation timestamp

  2. Security
    - Enable RLS on `keyword_positions` table
    - Add policy for authenticated users to read keyword position data
    - Add policy for authenticated users to insert keyword position data
*/

CREATE TABLE IF NOT EXISTS keyword_positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword text NOT NULL DEFAULT '',
  position integer DEFAULT 0,
  previous_position integer DEFAULT 0,
  search_volume integer DEFAULT 0,
  keyword_difficulty integer DEFAULT 0,
  cpc numeric DEFAULT 0,
  url text DEFAULT '',
  traffic integer DEFAULT 0,
  traffic_percentage numeric DEFAULT 0,
  traffic_cost numeric DEFAULT 0,
  competition numeric DEFAULT 0,
  number_of_results bigint DEFAULT 0,
  trends text DEFAULT '',
  timestamp date DEFAULT CURRENT_DATE,
  serp_features text DEFAULT '',
  keyword_intents text DEFAULT '',
  position_type text DEFAULT 'Organic',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE keyword_positions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read keyword positions"
  ON keyword_positions
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert keyword positions"
  ON keyword_positions
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_keyword_positions_keyword ON keyword_positions(keyword);
CREATE INDEX IF NOT EXISTS idx_keyword_positions_position ON keyword_positions(position);
CREATE INDEX IF NOT EXISTS idx_keyword_positions_search_volume ON keyword_positions(search_volume DESC);
CREATE INDEX IF NOT EXISTS idx_keyword_positions_timestamp ON keyword_positions(timestamp DESC);
