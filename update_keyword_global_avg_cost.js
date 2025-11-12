import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

const parseBoolean = (value) => {
    if (!value || value === '--' || value === '') return null;
    const normalized = value.toString().toLowerCase().trim();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
    return null;
};

async function updateKeywordGlobalAvgCost() {
    const keywordDataPath = './data/Keyword';
    const files = fs.readdirSync(keywordDataPath).filter(f => f.endsWith('.csv'));

    console.log(`Found ${files.length} keyword CSV files`);

    const updates = [];

    for (const file of files) {
        const filePath = path.join(keywordDataPath, file);
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
            relax_quotes: true,
            escape: '\\'
        });

        console.log(`Processing ${file}: ${records.length} records`);

        for (const row of records) {
            const keywordId = row.KeywordID_A || row.KeywordID;
            const globalAvgCost = parseBoolean(row.Global_Avg_Cost);

            if (keywordId && globalAvgCost !== null) {
                updates.push({
                    keyword_id: keywordId,
                    global_avg_cost: globalAvgCost
                });
            }
        }
    }

    console.log(`\nTotal updates to apply: ${updates.length}`);

    // Update in batches
    const batchSize = 500;
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < updates.length; i += batchSize) {
        const batch = updates.slice(i, i + batchSize);

        for (const update of batch) {
            const { error } = await supabase
                .from('keywords')
                .update({ global_avg_cost: update.global_avg_cost })
                .eq('keyword_id', update.keyword_id);

            if (error) {
                errorCount++;
                if (errorCount <= 5) {
                    console.error(`Error updating keyword ${update.keyword_id}:`, error.message);
                }
            } else {
                successCount++;
            }
        }

        console.log(`Progress: ${Math.min(i + batchSize, updates.length)}/${updates.length} (${successCount} successful, ${errorCount} errors)`);
    }

    console.log(`\nUpdate complete!`);
    console.log(`Successfully updated: ${successCount}`);
    console.log(`Errors: ${errorCount}`);
}

updateKeywordGlobalAvgCost();
