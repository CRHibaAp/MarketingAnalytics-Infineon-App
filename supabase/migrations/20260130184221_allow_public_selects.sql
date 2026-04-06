/*
  # Allow Public SELECT Access
  
  This migration adds public SELECT policies to allow reading data from all analytics tables
  without authentication, enabling the dashboard to display data for all users.
  
  ## Changes
  - Add public SELECT policies to campaigns, locations, ads, and keywords tables
  
  ## Security Note
  These policies allow anyone to read all data. Consider restricting in production.
*/

-- Create public SELECT policies for campaigns
CREATE POLICY "Allow public select on campaigns"
  ON campaigns FOR SELECT
  TO anon, authenticated
  USING (true);

-- Create public SELECT policies for locations
CREATE POLICY "Allow public select on locations"
  ON locations FOR SELECT
  TO anon, authenticated
  USING (true);

-- Create public SELECT policies for ads
CREATE POLICY "Allow public select on ads"
  ON ads FOR SELECT
  TO anon, authenticated
  USING (true);

-- Create public SELECT policies for keywords
CREATE POLICY "Allow public select on keywords"
  ON keywords FOR SELECT
  TO anon, authenticated
  USING (true);
