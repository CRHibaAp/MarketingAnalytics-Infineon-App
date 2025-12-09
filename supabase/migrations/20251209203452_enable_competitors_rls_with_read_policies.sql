/*
  # Enable RLS on competitors table with proper read policies

  1. Changes
    - Enable RLS on competitors table
    - Add policy to allow all users (authenticated and anonymous) to read competitor data
    - This allows the public-facing competitive intelligence dashboard to work
*/

ALTER TABLE competitors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read all competitors" ON competitors;
DROP POLICY IF EXISTS "Allow inserts for all users" ON competitors;
DROP POLICY IF EXISTS "Allow updates for all users" ON competitors;

CREATE POLICY "Allow all users to read competitors"
  ON competitors
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert competitors"
  ON competitors
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update competitors"
  ON competitors
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);