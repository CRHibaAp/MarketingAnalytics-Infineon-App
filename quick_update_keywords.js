import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function quickUpdate() {
    // Read the file with true values
    const filePath = './data/Keyword/AvgCost_Highest_GlobalAvg_True.csv';
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_quotes: true,
        escape: '\\'
    });

    console.log(`Found ${records.length} records with Global_Avg_Cost = true`);

    const keywordIds = records
        .map(row => row.KeywordID_A || row.KeywordID)
        .filter(id => id);

    console.log(`Extracted ${keywordIds.length} keyword IDs`);

    // Update in batches of 100
    const batchSize = 100;
    let successCount = 0;

    for (let i = 0; i < keywordIds.length; i += batchSize) {
        const batch = keywordIds.slice(i, i + batchSize);

        const { data, error } = await supabase
            .from('keywords')
            .update({ global_avg_cost: true })
            .in('keyword_id', batch);

        if (error) {
            console.error(`Error in batch ${i / batchSize + 1}:`, error.message);
        } else {
            successCount += batch.length;
            console.log(`Progress: ${Math.min(i + batchSize, keywordIds.length)}/${keywordIds.length}`);
        }
    }

    console.log(`\nUpdate complete! Successfully updated ${successCount} keywords to true`);
}

quickUpdate();
