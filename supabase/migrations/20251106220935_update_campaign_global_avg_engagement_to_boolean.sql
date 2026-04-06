/*
  # Update global_avg_engagement to boolean type in campaigns

  1. Changes
    - Change global_avg_engagement column from numeric to boolean in campaigns table
  
  2. Notes
    - This field stores True/False values from CSV files
*/

ALTER TABLE campaigns 
ALTER COLUMN global_avg_engagement TYPE boolean 
USING CASE 
  WHEN global_avg_engagement IS NULL THEN NULL
  ELSE global_avg_engagement::int::boolean 
END;