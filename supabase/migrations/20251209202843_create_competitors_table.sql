/*
  # Create competitors table for competitive intelligence

  1. New Tables
    - `competitors`
      - `id` (uuid, primary key) - Unique identifier for each competitor
      - `domain` (text, unique) - Competitor domain name
      - `competitor_relevance` (decimal) - Relevance score (0-1 scale)
      - `common_keywords` (integer) - Number of common keywords with our company
      - `organic_keywords` (integer) - Total organic keywords the competitor ranks for
      - `organic_traffic` (integer) - Estimated monthly organic traffic
      - `organic_cost` (decimal) - Estimated monthly organic traffic value
      - `adwords_keywords` (integer) - Number of paid keywords
      - `created_at` (timestamptz) - Record creation timestamp

  2. Security
    - Enable RLS on `competitors` table
    - Add policy for authenticated users to read all competitor data
    - Add policy for authenticated users to insert competitor data
*/

CREATE TABLE IF NOT EXISTS competitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain text UNIQUE NOT NULL,
  competitor_relevance decimal(4,2) DEFAULT 0,
  common_keywords integer DEFAULT 0,
  organic_keywords integer DEFAULT 0,
  organic_traffic integer DEFAULT 0,
  organic_cost decimal(12,2) DEFAULT 0,
  adwords_keywords integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE competitors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read all competitors"
  ON competitors
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert competitors"
  ON competitors
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_competitors_relevance ON competitors(competitor_relevance DESC);
CREATE INDEX IF NOT EXISTS idx_competitors_organic_traffic ON competitors(organic_traffic DESC);
CREATE INDEX IF NOT EXISTS idx_competitors_organic_cost ON competitors(organic_cost DESC);