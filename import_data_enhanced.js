import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Error: Supabase credentials not found in environment variables');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

function parsePercentage(value) {
    if (!value || value === '') return 0;
    return parseFloat(value.replace('%', ''));
}

function parseNumber(value) {
    if (!value || value === '') return 0;
    try {
        return parseFloat(value.replace(/,/g, ''));
    } catch {
        return 0;
    }
}

function determineSheetType(row) {
    const expenseIndex = parseNumber(row.Min_ExpenseIndex || row.Max_ExpenseIndex || '0');
    const hasROAS = row.ROAS && row.ROAS !== '';
    const hasGlobalAvg = (row.Global_Average && row.Global_Average !== '') ||
        (row.Global_Avg_Cost && row.Global_Avg_Cost !== '') ||
        (row.Global_Avg_Engagement && row.Global_Avg_Engagement !== '');
    const hasMaxCTR = row.Max_CTR && row.Max_CTR !== '';

    if (hasROAS) return 'ROAS';
    if (hasMaxCTR) return 'Aggregation';
    if (expenseIndex > 0 && expenseIndex < 500) return 'Lower Expend Trend (<500)';
    if (expenseIndex >= 500) return 'Higher Expend Trend (>500)';
    if (hasGlobalAvg) {
        // Check if above or below average based on actual values
        return 'AvgCost/Engagement > GlobalAvg';
    }

    return 'Standard';
}

function determineExpenseTrend(row) {
    const minIndex = parseNumber(row.Min_ExpenseIndex || '0');
    const maxIndex = parseNumber(row.Max_ExpenseIndex || '0');

    if (minIndex > 0 && minIndex < 500) return 'Low Expense (<500)';
    if (maxIndex >= 500) return 'High Expense (>=500)';
    if (minIndex === 0 && maxIndex === 0) return 'Normal';

    return 'Normal';
}

async function clearTables() {
    console.log('Clearing existing data...');
    await supabase.from('locations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('ads').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('campaigns').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('keywords').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    console.log('Tables cleared.');
}

async function importLocations() {
    console.log('Importing location data with sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Location-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;

    for (const row of records) {
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row);
        const expenseTrend = determineExpenseTrend(row);

        batch.push({
            location: row.Location_C || '',
            campaign_name: row.Campaign || '',
            adgroup: row.Adgroup_C || '--',
            cost: parseNumber(row.Cost_C),
            clicks: parseInt(parseNumber(row.Clicks_C)),
            avg_cost: parseNumber(row.Avgcost_C),
            conv_value: parseNumber(row.Convvalue_C),
            interactions: parseInt(parseNumber(row.Interactions_C)),
            interaction_rate: parsePercentage(row.Interactionrate_C),
            ctr: parsePercentage(row.CTR_C),
            conversions: parseNumber(row.Conversions_C),
            avg_cpc: parseNumber(row.AvgCPC_C),
            expense_index: parseNumber(row.Min_ExpenseIndex),
            sheet_type: sheetType,
            expense_trend: expenseTrend,
            global_avg_cost: parseNumber(row.Global_Avg_Cost || '0'),
            roas: parseNumber(row.ROAS || '0'),
            max_ctr: parseNumber(row.Max_CTR || '0'),
            max_conversions: parseNumber(row.Max_Conversions || '0'),
            total_cost: parseNumber(row.Total_Cost || '0')
        });

        count++;
        if (batch.length >= 100) {
            try {
                await supabase.from('locations').insert(batch);
                console.log(`Inserted ${count} location records`);
                batch = [];
            } catch (error) {
                console.error('Error inserting locations:', error.message);
            }
        }
    }

    if (batch.length > 0) {
        try {
            await supabase.from('locations').insert(batch);
            console.log(`Inserted final ${batch.length} location records`);
        } catch (error) {
            console.error('Error inserting final locations:', error.message);
        }
    }

    console.log(`Total locations imported: ${count}`);
}

async function importKeywords() {
    console.log('Importing keyword data with sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Keyword-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;

    for (const row of records) {
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row);
        const expenseTrend = determineExpenseTrend(row);

        batch.push({
            keyword_id: row.KeywordID_A || '',
            keyword_name: row.Keyword_A || '',
            location: row.Location_C || '',
            campaign_name: row.Campaign || '',
            adgroup: row.Adgroup_C || '--',
            cost: parseNumber(row.Cost_C || row.Cost_A),
            clicks: parseInt(parseNumber(row.Clicks_C || row.Clicks_A)),
            avg_cost: parseNumber(row.Avgcost_C || row.Avgcost_A),
            conv_value: parseNumber(row.Convvalue_C || row.Convvalue_A),
            interactions: parseInt(parseNumber(row.Interactions_C || row.Interactions_A)),
            interaction_rate: parsePercentage(row.Interactionrate_C || row.Interactionrate_A),
            engagement_rate: parsePercentage(row.Engagementrate_A || '0'),
            ctr: parsePercentage(row.CTR_C || row.CTR_A),
            conversions: parseNumber(row.Conversions_C || row.Conversions_A),
            revenue: parseNumber(row.Revenue_A || '0'),
            sheet_type: sheetType,
            expense_trend: expenseTrend,
            global_avg_cost: parseNumber(row.Global_Avg_Cost || '0'),
            global_avg_engagement_rate: parseNumber(row.Global_Avg_Engagement_Rate || '0'),
            roas: parseNumber(row.ROAS || '0'),
            max_ctr: parseNumber(row.Max_CTR || '0'),
            max_conversions: parseNumber(row.Max_Conversions || '0'),
            total_cost: parseNumber(row.Total_Cost || '0')
        });

        count++;
        if (batch.length >= 100) {
            try {
                await supabase.from('keywords').insert(batch);
                console.log(`Inserted ${count} keyword records`);
                batch = [];
            } catch (error) {
                console.error('Error inserting keywords:', error.message);
            }
        }
    }

    if (batch.length > 0) {
        try {
            await supabase.from('keywords').insert(batch);
            console.log(`Inserted final ${batch.length} keyword records`);
        } catch (error) {
            console.error('Error inserting final keywords:', error.message);
        }
    }

    console.log(`Total keywords imported: ${count}`);
}

async function importAds() {
    console.log('Importing ad data with sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Ad-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;

    for (const row of records) {
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row);
        const expenseTrend = determineExpenseTrend(row);

        batch.push({
            campaign_id: row.Campaign_ID_D || '',
            campaign_name: row.Campaign || '',
            ad_id: row.Ad_ID_D || '',
            ad_name: row.Ad_name_D || '--',
            ad_group_id: row.Ad_group_ID_D || '',
            ad_group: row.Ad_group_D || '',
            cost: parseNumber(row.Cost_D),
            avg_cost: parseNumber(row.Avg_cost_D),
            conv_value: parseNumber(row.Conv_value_D),
            interactions: parseInt(parseNumber(row.Interactions_D)),
            interaction_rate: parsePercentage(row.Interaction_rate_D),
            engagements: parseInt(parseNumber(row.Engagements_D)),
            engagement_rate: parsePercentage(row.Engagement_rate_D),
            ctr: parsePercentage(row.CTR_D),
            conversions: parseNumber(row.Conversions_2_D),
            revenue: parseNumber(row.Revenue_D),
            impressions: parseInt(parseNumber(row.Impr_D)),
            clicks: parseInt(parseNumber(row.Clicks_D)),
            final_url: row.Final_URL_D || '',
            sheet_type: sheetType,
            expense_trend: expenseTrend,
            global_avg_cost: parseNumber(row.Global_Avg_Cost || '0'),
            global_avg_engagements: parseNumber(row.Global_Avg_Engagements || '0'),
            roas: parseNumber(row.ROAS || '0'),
            total_cost: parseNumber(row.Total_Cost || '0')
        });

        count++;
        if (batch.length >= 100) {
            try {
                await supabase.from('ads').insert(batch);
                console.log(`Inserted ${count} ad records`);
                batch = [];
            } catch (error) {
                console.error('Error inserting ads:', error.message);
            }
        }
    }

    if (batch.length > 0) {
        try {
            await supabase.from('ads').insert(batch);
            console.log(`Inserted final ${batch.length} ad records`);
        } catch (error) {
            console.error('Error inserting final ads:', error.message);
        }
    }

    console.log(`Total ads imported: ${count}`);
}

async function importCampaigns() {
    console.log('Importing campaign data with sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Campaign-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;

    for (const row of records) {
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row);
        const expenseTrend = determineExpenseTrend(row);

        batch.push({
            campaign_id: row.CampaignID_B || '',
            campaign_name: row.Campaign || '',
            clicks: parseInt(parseNumber(row.Clicks_B)),
            cost: parseNumber(row.Cost_B),
            avg_cost: parseNumber(row.Avgcost_B),
            engagements: parseInt(parseNumber(row.Engagements_B)),
            ctr: parsePercentage(row.CTR_B),
            expense_index: parseNumber(row.Max_ExpenseIndex),
            conversions: parseNumber(row.Conversions_B || '0'),
            revenue: parseNumber(row.Revenue_B || '0'),
            sheet_type: sheetType,
            expense_trend: expenseTrend,
            global_avg_cost: parseNumber(row.Global_Avg_Cost || '0'),
            global_avg_engagement: parseNumber(row.Global_Avg_Engagement || '0'),
            roas: parseNumber(row.ROAS || '0'),
            max_ctr: parseNumber(row.Total_CTR || '0'),
            max_conversions: parseNumber(row.Avg_Conversions || '0'),
            total_cost: parseNumber(row.Total_Cost || '0')
        });

        count++;
        if (batch.length >= 100) {
            try {
                await supabase.from('campaigns').insert(batch);
                console.log(`Inserted ${count} campaign records`);
                batch = [];
            } catch (error) {
                console.error('Error inserting campaigns:', error.message);
            }
        }
    }

    if (batch.length > 0) {
        try {
            await supabase.from('campaigns').insert(batch);
            console.log(`Inserted final ${batch.length} campaign records`);
        } catch (error) {
            console.error('Error inserting final campaigns:', error.message);
        }
    }

    console.log(`Total campaigns imported: ${count}`);
}

async function main() {
    console.log('Starting enhanced data import with sheet types...');
    console.log('='.repeat(60));

    await clearTables();
    console.log();

    await importCampaigns();
    console.log();
    await importLocations();
    console.log();
    await importKeywords();
    console.log();
    await importAds();

    console.log();
    console.log('='.repeat(60));
    console.log('Data import completed with all sheet type indicators!');
}

main().catch(console.error);
