/*
  # Create Traffic Analytics Table

  1. New Tables
    - `traffic_analytics`
      - `id` (uuid, primary key)
      - `target` (text) - Domain name
      - `target_type` (text) - Type of target (root domain)
      - `metric` (text) - Metric type (Organic Traffic, Paid Traffic, etc.)
      - `database` (text) - Database region (us)
      - `summary` (numeric) - Total summary value
      - `month` (text) - Month in YYYY-MM format
      - `value` (numeric) - Value for that month
      - `created_at` (timestamp)
      
  2. Security
    - Enable RLS on `traffic_analytics` table
    - Add policy for authenticated users to read traffic data
*/

CREATE TABLE IF NOT EXISTS traffic_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target text NOT NULL,
  target_type text NOT NULL,
  metric text NOT NULL,
  database text NOT NULL,
  summary numeric NOT NULL DEFAULT 0,
  month text NOT NULL,
  value numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE traffic_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read traffic analytics"
  ON traffic_analytics
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Service role can insert traffic analytics"
  ON traffic_analytics
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_traffic_metric ON traffic_analytics(metric);
CREATE INDEX IF NOT EXISTS idx_traffic_month ON traffic_analytics(month);