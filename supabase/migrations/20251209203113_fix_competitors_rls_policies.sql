/*
  # Fix competitors table RLS policies for data import

  1. Changes
    - Add policy to allow anonymous inserts (for import scripts)
    - Keep existing authenticated read policy
*/

DROP POLICY IF EXISTS "Authenticated users can insert competitors" ON competitors;

CREATE POLICY "Allow inserts for all users"
  ON competitors
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow updates for all users"
  ON competitors
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);