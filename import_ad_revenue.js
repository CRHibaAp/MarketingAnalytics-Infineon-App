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

async function importAdData() {
    console.log('\nImporting Ad data with revenue...');

    // Delete existing data
    console.log('Clearing existing ad data...');
    await supabase.from('ads').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    const csvContent = fs.readFileSync('./data/Ad/ROAS.csv', 'utf-8');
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

        const adsToInsert = batch.map(row => ({
            campaign_id: row.Campaign_ID_D || '',
            campaign: row.Campaign || '',
            ad_id: row.Ad_ID_D || '',
            ad_name: row.Ad_name_D || '',
            ad_group_id: row.Ad_group_ID_D || '',
            ad_group: row.Ad_group_D || '',
            cost: parseNumeric(row.Cost_D),
            avg_cost: parseNumeric(row.Avg_cost_D),
            conv_value: parseNumeric(row.Conv_value_D),
            interactions: parseInt(row.Interactions_D) || 0,
            interaction_rate: parseNumeric(row.Interaction_rate_D),
            engagements: parseInt(row.Engagements_D) || 0,
            engagement_rate: parseNumeric(row.Engagement_rate_D),
            ctr: parseNumeric(row.CTR_D),
            conversions: parseNumeric(row.Conversions_2_D),
            revenue: parseNumeric(row.Revenue_D),
            impressions: parseInt(row.Impr_D) || 0,
            clicks: parseInt(row.Clicks_D) || 0,
            conversions_by_conv_time: parseNumeric(row.Conversions_by_conv_time_D),
            final_url: row.Final_URL_D || '',
            roas: parseFloat(row.ROAS) || null,
            sheet_types: ['ROAS']
        }));

        const { error } = await supabase.from('ads').insert(adsToInsert);

        if (error) {
            console.error('Error:', error.message);
        } else {
            inserted += adsToInsert.length;
            console.log(`Inserted ${inserted} / ${records.length}`);
        }
    }

    console.log('✅ Ad data with revenue imported');
}

async function main() {
    console.log('Starting ad data import...');
    await importAdData();

    const { count } = await supabase
        .from('ads')
        .select('*', { count: 'exact', head: true });

    console.log(`\n✅ Total ads in database: ${count}`);

    // Check revenue
    const { data } = await supabase
        .from('ads')
        .select('revenue')
        .neq('revenue', '0')
        .limit(5);

    console.log('Sample revenue values:', data?.map(d => d.revenue));
}

main().catch(console.error);
