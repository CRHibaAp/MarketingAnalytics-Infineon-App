/*
  # Allow Public Inserts for Data Import

  This migration temporarily allows public inserts to all analytics tables to enable data import.
  
  ## Changes
  - Add public insert policies to campaigns, locations, ads, and keywords tables
  
  ## Security Note
  These policies allow anyone to insert data. Consider restricting this in production.
*/

-- Drop existing insert policies
DROP POLICY IF EXISTS "Allow authenticated users to insert campaigns" ON campaigns;
DROP POLICY IF EXISTS "Allow authenticated users to insert locations" ON locations;
DROP POLICY IF EXISTS "Allow authenticated users to insert ads" ON ads;
DROP POLICY IF EXISTS "Allow authenticated users to insert keywords" ON keywords;

-- Create new public insert policies
CREATE POLICY "Allow public inserts to campaigns"
  ON campaigns FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public inserts to locations"
  ON locations FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public inserts to ads"
  ON ads FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow public inserts to keywords"
  ON keywords FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
