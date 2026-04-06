/*
  # Update Global Avg Cost to Boolean for All Tables
  
  1. Changes
    - Convert `global_avg_cost` column in `campaigns`, `locations`, and `ads` tables from numeric to boolean
    - These columns indicate whether the item has a higher-than-average cost
    
  2. Notes
    - Existing numeric values (0) will be converted to false, non-zero to true
    - NULL values will remain NULL
    - This matches the data structure in the source CSV files where Global_Avg_Cost is "true" or "false"
*/

-- Convert global_avg_cost from numeric to boolean in campaigns table
ALTER TABLE campaigns 
ALTER COLUMN global_avg_cost TYPE boolean 
USING CASE 
  WHEN global_avg_cost IS NULL THEN NULL
  WHEN global_avg_cost = 0 THEN false
  ELSE true
END;

-- Convert global_avg_cost from numeric to boolean in locations table
ALTER TABLE locations 
ALTER COLUMN global_avg_cost TYPE boolean 
USING CASE 
  WHEN global_avg_cost IS NULL THEN NULL
  WHEN global_avg_cost = 0 THEN false
  ELSE true
END;

-- Convert global_avg_cost from numeric to boolean in ads table
ALTER TABLE ads 
ALTER COLUMN global_avg_cost TYPE boolean 
USING CASE 
  WHEN global_avg_cost IS NULL THEN NULL
  WHEN global_avg_cost = 0 THEN false
  ELSE true
END;
