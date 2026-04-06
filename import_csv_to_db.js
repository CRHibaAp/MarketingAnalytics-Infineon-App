import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { config } from 'dotenv';

config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Helper function to parse CSV
function parseCSV(filePath) {
  const fileContent = readFileSync(filePath, 'utf-8');
  return parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    cast: (value, context) => {
      if (context.column === 'id') return value;
      if (value === '' || value === null) return null;
      // Try to convert to number if possible
      const num = Number(value);
      if (!isNaN(num) && value !== '') return num;
      return value;
    }
  });
}

// Helper function to batch insert with proper error handling
async function batchInsert(table, data, batchSize = 500) {
  console.log(`Importing ${data.length} records into ${table}...`);
  let successCount = 0;

  for (let i = 0; i < data.length; i += batchSize) {
    const batch = data.slice(i, i + batchSize);
    const { error } = await supabase.from(table).insert(batch);

    if (error) {
      console.error(`Error inserting batch ${i / batchSize + 1} into ${table}:`, error);
      // Continue with next batch instead of stopping
    } else {
      successCount += batch.length;
      console.log(`Progress: ${successCount}/${data.length} records inserted into ${table}`);
    }
  }

  return successCount;
}

async function importData() {
  console.log('Starting data import...\n');

  try {
    // 1. Clear existing data
    console.log('Clearing existing data...');
    await supabase.from('campaigns').delete().gte('id', 0);
    await supabase.from('keywords').delete().gte('id', 0);
    await supabase.from('ads').delete().gte('id', 0);
    await supabase.from('locations').delete().gte('id', 0);
    console.log('Existing data cleared.\n');

    // 2. Import campaigns
    console.log('=== Importing Campaigns ===');
    const campaigns = parseCSV('./data/Campaign/campaigns_extracted.csv');
    await batchInsert('campaigns', campaigns);
    console.log('');

    // 3. Import keywords
    console.log('=== Importing Keywords ===');
    const keywords = parseCSV('./data/Keyword/keywords_extracted.csv');
    await batchInsert('keywords', keywords);
    console.log('');

    // 4. Import ads
    console.log('=== Importing Ads ===');
    const ads = parseCSV('./data/Ad/ads_extracted.csv');
    await batchInsert('ads', ads);
    console.log('');

    // 5. Import locations
    console.log('=== Importing Locations ===');
    const locations = parseCSV('./data/Location/locations_extracted.csv');
    await batchInsert('locations', locations);
    console.log('');

    console.log('✓ Data import completed successfully!');
  } catch (error) {
    console.error('Error during import:', error);
    process.exit(1);
  }
}

importData();
