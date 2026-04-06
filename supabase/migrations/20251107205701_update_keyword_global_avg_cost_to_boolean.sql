/*
  # Update Keywords Global Avg Cost to Boolean
  
  1. Changes
    - Convert `global_avg_cost` column in `keywords` table from numeric to boolean
    - This column indicates whether the keyword has a higher-than-average cost
    
  2. Notes
    - Existing numeric values (0) will be converted to false
    - NULL values will remain NULL
    - This matches the data structure in the source CSV files where Global_Avg_Cost is "true" or "false"
*/

-- Convert global_avg_cost from numeric to boolean
ALTER TABLE keywords 
ALTER COLUMN global_avg_cost TYPE boolean 
USING CASE 
  WHEN global_avg_cost IS NULL THEN NULL
  WHEN global_avg_cost = 0 THEN false
  ELSE true
END;
