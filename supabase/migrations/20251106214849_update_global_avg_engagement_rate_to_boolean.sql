/*
  # Update global_avg_engagement_rate to boolean type

  1. Changes
    - Change global_avg_engagement_rate column from numeric to boolean in keywords table
    - Change global_avg_engagement_rate column from numeric to boolean in ads table
  
  2. Notes
    - This field stores True/False values from CSV files
*/

ALTER TABLE keywords 
ALTER COLUMN global_avg_engagement_rate TYPE boolean 
USING CASE 
  WHEN global_avg_engagement_rate IS NULL THEN NULL
  ELSE global_avg_engagement_rate::int::boolean 
END;

ALTER TABLE ads 
ALTER COLUMN global_avg_engagements TYPE boolean 
USING CASE 
  WHEN global_avg_engagements IS NULL THEN NULL
  ELSE global_avg_engagements::int::boolean 
END;