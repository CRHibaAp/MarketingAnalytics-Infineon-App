/*
  # Add Insert Policies for Data Import

  1. Policy Changes
    - Add INSERT policies for anon role to allow data import
    - Keep SELECT policies for public read access
*/

-- Add INSERT policies for campaigns
DROP POLICY IF EXISTS "Allow anon insert campaigns" ON campaigns;
CREATE POLICY "Allow anon insert campaigns"
  ON campaigns FOR INSERT
  TO anon
  WITH CHECK (true);

-- Add INSERT policies for locations
DROP POLICY IF EXISTS "Allow anon insert locations" ON locations;
CREATE POLICY "Allow anon insert locations"
  ON locations FOR INSERT
  TO anon
  WITH CHECK (true);

-- Add INSERT policies for keywords
DROP POLICY IF EXISTS "Allow anon insert keywords" ON keywords;
CREATE POLICY "Allow anon insert keywords"
  ON keywords FOR INSERT
  TO anon
  WITH CHECK (true);

-- Add INSERT policies for ads
DROP POLICY IF EXISTS "Allow anon insert ads" ON ads;
CREATE POLICY "Allow anon insert ads"
  ON ads FOR INSERT
  TO anon
  WITH CHECK (true);

-- Add DELETE policies for clearing data
DROP POLICY IF EXISTS "Allow anon delete campaigns" ON campaigns;
CREATE POLICY "Allow anon delete campaigns"
  ON campaigns FOR DELETE
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Allow anon delete locations" ON locations;
CREATE POLICY "Allow anon delete locations"
  ON locations FOR DELETE
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Allow anon delete keywords" ON keywords;
CREATE POLICY "Allow anon delete keywords"
  ON keywords FOR DELETE
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Allow anon delete ads" ON ads;
CREATE POLICY "Allow anon delete ads"
  ON ads FOR DELETE
  TO anon
  USING (true);
