/*
  # Update Keyword Positions Insert Policy

  1. Changes
    - Drop the restrictive insert policy
    - Create a new insert policy that allows inserts for authenticated users
    - The WITH CHECK constraint should validate that auth.uid() exists (user is authenticated)
*/

DROP POLICY IF EXISTS "Authenticated users can insert keyword positions" ON keyword_positions;

CREATE POLICY "Authenticated users can insert keyword positions"
  ON keyword_positions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);
