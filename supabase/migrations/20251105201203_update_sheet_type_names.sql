/*
  # Update Sheet Type Names
  
  1. Changes
    - Update sheet_type 'B' to 'Campaign Report' in campaigns table
    - Update sheet_type 'D' to 'Ad Report' in ads table
    - Update sheet_type 'C' to 'Location Report' in locations table
    - Update sheet_type 'C' to 'Keyword Report' in keywords table
  
  2. Purpose
    - Replace cryptic letter codes with descriptive names for better understanding
*/

UPDATE campaigns SET sheet_type = 'Campaign Report' WHERE sheet_type = 'B';
UPDATE ads SET sheet_type = 'Ad Report' WHERE sheet_type = 'D';
UPDATE locations SET sheet_type = 'Location Report' WHERE sheet_type = 'C';
UPDATE keywords SET sheet_type = 'Keyword Report' WHERE sheet_type = 'C';
