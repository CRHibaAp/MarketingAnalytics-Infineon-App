/*
  # Add ROAS Column to All Analytics Tables

  1. Changes
    - Add `roas` column (numeric) to `campaigns` table
    - Add `roas` column (numeric) to `locations` table
    - Add `roas` column (numeric) to `keywords` table
    - Add `roas` column (numeric) to `ads` table
  
  2. Notes
    - ROAS (Return on Ad Spend) represents revenue generated per dollar spent
    - Using NUMERIC type for precision in financial calculations
    - Default value NULL to allow gradual data population
*/

-- Add ROAS column to campaigns table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'campaigns' AND column_name = 'roas'
  ) THEN
    ALTER TABLE campaigns ADD COLUMN roas NUMERIC;
  END IF;
END $$;

-- Add ROAS column to locations table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'locations' AND column_name = 'roas'
  ) THEN
    ALTER TABLE locations ADD COLUMN roas NUMERIC;
  END IF;
END $$;

-- Add ROAS column to keywords table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'keywords' AND column_name = 'roas'
  ) THEN
    ALTER TABLE keywords ADD COLUMN roas NUMERIC;
  END IF;
END $$;

-- Add ROAS column to ads table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ads' AND column_name = 'roas'
  ) THEN
    ALTER TABLE ads ADD COLUMN roas NUMERIC;
  END IF;
END $$;