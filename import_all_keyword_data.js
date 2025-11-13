import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function parseNumeric(value) {
    if (!value || value === '' || value === '--') return '0';
    const cleaned = String(value).replace('%', '');
    return cleaned;
}

async function importKeywordROAS() {
    console.log('\nImporting Keyword ROAS data...');
    const csvContent = fs.readFileSync('./data/Keyword/ROAS.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        relax_column_count: true,
        relax_quotes: true
    });

    console.log(`Found ${records.length} records`);

    const batchSize = 100;
    let inserted = 0;

    for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);

        const keywordsToInsert = batch.map(row => ({
            keyword_id: row.KeywordID_A || '',
            keyword: row.Keyword_A || '',
            campaign_id: row.CampaignID_A || '',
            campaign: row.Campaign || '',
            cost: parseNumeric(row.Cost_A),
            avgcost: parseNumeric(row.Avgcost_A),
            convvalue: parseNumeric(row.Convvalue_A),
            interactions: parseInt(row.Interactions_A) || 0,
            interactionrate: parseNumeric(row.Interactionrate_A),
            engagements: parseInt(row.Engagements_A) || 0,
            engagementrate: parseNumeric(row.Engagementrate_A),
            ctr: parseNumeric(row.CTR_A),
            conversions: parseNumeric(row.Conversions_A),
            revenue: parseNumeric(row.Revenue_A),
            clicks: parseInt(row.Clicks_A) || 0,
            roas: parseFloat(row.ROAS) || null,
            sheet_types: ['ROAS']
        }));

        const { error } = await supabase.from('keywords').insert(keywordsToInsert);

        if (error) {
            console.error('Error:', error.message);
        } else {
            inserted += keywordsToInsert.length;
            console.log(`Inserted ${inserted} / ${records.length}`);
        }
    }

    console.log('✅ ROAS data imported');
}

async function main() {
    console.log('Starting keyword data import...');
    await importKeywordROAS();

    const { count } = await supabase
        .from('keywords')
        .select('*', { count: 'exact', head: true });

    console.log(`\n✅ Total keywords in database: ${count}`);
}

main().catch(console.error);
