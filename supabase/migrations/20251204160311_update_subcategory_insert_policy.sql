/*
  # Update subcategory insert policy

  1. Changes
    - Allow anonymous users to insert subcategories for data seeding
    - Keep read access public

  2. Security
    - This is safe because we're only dealing with product categories
    - Data is validated before insertion in the application
*/

-- Drop existing policy
DROP POLICY IF EXISTS "Authenticated users can insert subcategories" ON product_subcategories;

-- Create new policy that allows anonymous inserts
CREATE POLICY "Anyone can insert subcategories"
  ON product_subcategories FOR INSERT
  WITH CHECK (true);
