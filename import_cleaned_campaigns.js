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
    'Page_Engagement_Trend': 'Page_Engagement_Trend',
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
            const campaignData = {
                campaign_id: record.CampaignID_B || null,
                campaign: record.Campaign || null,
                clicks: parseIntValue(record.Clicks_B),
                cost: parseValue(record.Cost_B),
                avgcost: parseValue(record.Avgcost_B),
                convvalue: parseValue(record.Convvalue_B),
                interactions: parseIntValue(record.Interactions_B),
                interactionrate: parsePercentage(record.Interactionrate_B),
                engagements: parseIntValue(record.Engagements_B),
                engagementrate: parsePercentage(record.Engagementrate_B),
                ctr: parsePercentage(record.CTR_B),
                conversions: parseValue(record.Conversions_B),
                revenue: parseValue(record.Revenue_B),
                avgcpc: parseValue(record.AvgCPC_B),
                global_average: parseValue(record.Global_Average),
                global_avg_engagement: parseBooleanValue(record.Global_Avg_Engagement),
                global_avg_cost: parseBooleanValue(record.Global_Avg_Cost),
                roas: parseValue(record.ROAS),
                sheet_types: [sheetType]
            };

            const { error } = await supabase
                .from('campaigns')
                .insert([campaignData]);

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
    console.log('Starting Campaign data import with cleaned CSV files...\n');

    const files = [
        { path: './data/Campaign/AvgCost_Highest_GlobalAvg_False.csv', type: 'AvgCost_Highest_GlobalAvg_False' },
        { path: './data/Campaign/AvgCost_Highest_GlobalAvg_True.csv', type: 'AvgCost_Highest_GlobalAvg_True' },
        { path: './data/Campaign/AvgEngagement_Lower_GlobalAvg_False.csv', type: 'AvgEngagement_Lower_GlobalAvg_False' },
        { path: './data/Campaign/AvgEngagement_Lower_GlobalAvg_True.csv', type: 'AvgEngagement_Lower_GlobalAvg_True' },
        { path: './data/Campaign/Higher_Expense_Trend_Than500.csv', type: 'Higher_Expense_Trend_Than500' },
        { path: './data/Campaign/Lower_Expense_Trend_Than500.csv', type: 'Lower_Expense_Trend_Than500' },
        { path: './data/Campaign/Page_Engagement_Trend.csv', type: 'Page_Engagement_Trend' },
        { path: './data/Campaign/ROAS.csv', type: 'ROAS' }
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
