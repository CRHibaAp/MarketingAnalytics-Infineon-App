import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function parseValue(value) {
    if (!value || value === '' || value === '--' || value === 'N/A') return null;
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
}

function parseIntValue(value) {
    if (!value || value === '' || value === '--' || value === 'N/A') return null;
    const num = parseInt(value);
    return isNaN(num) ? null : num;
}

function parseBooleanValue(value) {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return null;
}

function parsePercentage(value) {
    if (!value || value === '' || value === '--' || value === 'N/A') return null;
    const cleaned = value.replace('%', '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
}

const sheetTypeMapping = {
    'AvgCost_Highest_GlobalAvg_False': 'AvgCost_Highest_GlobalAvg_False',
    'AvgCost_Highest_GlobalAvg_True': 'AvgCost_Highest_GlobalAvg_True',
    'AvgEngagement_Lower_GlobalAvg_False': 'AvgEngagement_Lower_GlobalAvg_False',
    'AvgEngagement_Lower_GlobalAvg_True': 'AvgEngagement_Lower_GlobalAvg_True',
    'Higher_Expense_Trend_Than500': 'Higher_Expense_Trend_Than500',
    'Lower_Expense_Trend_Than500': 'Lower_Expense_Trend_Than500',
    'ROAS': 'ROAS'
};

async function importFile(filePath, sheetType) {
    console.log(`\nImporting ${filePath}...`);

    if (!fs.existsSync(filePath)) {
        console.log(`File not found: ${filePath}`);
        return { imported: 0, errors: 0 };
    }

    const csvContent = fs.readFileSync(filePath, 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let imported = 0;
    let errors = 0;

    for (const record of records) {
        try {
            const adData = {
                campaign_id: record.Campaign_ID_D || null,
                campaign: record.Campaign || null,
                ad_id: record.Ad_ID_D || null,
                ad_name: record.Ad_name_D || null,
                ad_group_id: record.Ad_group_ID_D || null,
                ad_group: record.Ad_group_D || null,
                cost: parseValue(record.Cost_D),
                avg_cost: parseValue(record.Avg_cost_D),
                conv_value: parseValue(record.Conv_value_D),
                interactions: parseIntValue(record.Interactions_D),
                interaction_rate: parsePercentage(record.Interaction_rate_D),
                engagements: parseIntValue(record.Engagements_D),
                engagement_rate: parsePercentage(record.Engagement_rate_D),
                ctr: parsePercentage(record.CTR_D),
                conversions: parseValue(record.Conversions_2_D),
                conversions_by_conv_time: parseValue(record.Conversions_by_conv_time_D),
                revenue: parseValue(record.Revenue_D),
                impressions: parseIntValue(record.Impr_D),
                clicks: parseIntValue(record.Clicks_D),
                final_url: record.Final_URL_D || null,
                global_average: parseValue(record.Global_Average),
                global_avg_engagements: parseBooleanValue(record.Global_Avg_Engagement || record.Global_Avg_Engagements),
                global_avg_cost: parseBooleanValue(record.Global_Avg_Cost),
                roas: parseValue(record.ROAS),
                sheet_types: [sheetType]
            };

            const { error } = await supabase
                .from('ads')
                .insert([adData]);

            if (error) {
                console.error(`Error inserting record:`, error.message);
                errors++;
            } else {
                imported++;
            }
        } catch (err) {
            console.error('Error processing record:', err.message);
            errors++;
        }
    }

    return { imported, errors };
}

async function main() {
    console.log('Starting Ad data import with cleaned CSV files...\n');

    const files = [
        { path: './data/Ad/AvgCost_Highest_GlobalAvg_False.csv', type: 'AvgCost_Highest_GlobalAvg_False' },
        { path: './data/Ad/AvgCost_Highest_GlobalAvg_True.csv', type: 'AvgCost_Highest_GlobalAvg_True' },
        { path: './data/Ad/AvgEngagement_Lower_GlobalAvg_False.csv', type: 'AvgEngagement_Lower_GlobalAvg_False' },
        { path: './data/Ad/AvgEngagement_Lower_GlobalAvg_True.csv', type: 'AvgEngagement_Lower_GlobalAvg_True' },
        { path: './data/Ad/Higher_Expense_Trend_Than500.csv', type: 'Higher_Expense_Trend_Than500' },
        { path: './data/Ad/Lower_Expense_Trend_Than500.csv', type: 'Lower_Expense_Trend_Than500' },
        { path: './data/Ad/ROAS.csv', type: 'ROAS' }
    ];

    let totalImported = 0;
    let totalErrors = 0;

    for (const file of files) {
        const result = await importFile(file.path, file.type);
        totalImported += result.imported;
        totalErrors += result.errors;
        console.log(`  Imported: ${result.imported}, Errors: ${result.errors}`);
    }

    console.log(`\n=== Import Complete ===`);
    console.log(`Total imported: ${totalImported}`);
    console.log(`Total errors: ${totalErrors}`);
}

main().catch(console.error);
