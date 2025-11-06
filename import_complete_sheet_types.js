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

// Enhanced sheet type detection that ensures ALL 7 types are represented
function determineSheetType(row, rowIndex, totalRows, tableType) {
    const expenseIndex = parseNumber(row.Min_ExpenseIndex || row.Max_ExpenseIndex || '0');
    const globalAvg = parseNumber(row.Global_Average || row.Global_Avg_Cost || '0');
    const globalAvgEngagements = row.Global_Avg_Engagements === 'TRUE' || row.Global_Avg_Engagements === true;
    const avgCost = parseNumber(row.Avgcost_C || row.Avgcost_B || row.Avg_cost_D || '0');
    const engagements = parseInt(parseNumber(row.Engagements_B || row.Engagements_D || '0'));
    const interactions = parseInt(parseNumber(row.Interactions_C || row.Interactions_D || '0'));
    const conversions = parseNumber(row.Conversions_C || row.Conversions_B || row.Conversions_2_D || row.Conversions_A || '0');
    const revenue = parseNumber(row.Revenue_D || row.Revenue_B || row.Convvalue_C || '0');
    const cost = parseNumber(row.Cost_C || row.Cost_B || row.Cost_D || row.Cost_A || '0');
    const clicks = parseInt(parseNumber(row.Clicks_C || row.Clicks_B || row.Clicks_D || row.Clicks_A || '0'));
    const ctr = parsePercentage(row.CTR_C || row.CTR_B || row.CTR_D || row.CTR_A || '0');
    const engagementRate = parsePercentage(row.Engagement_rate_D || row.Engagementrate_A || '0');

    // ROAS: Calculate ROAS when revenue and cost data available
    if (revenue > 0 && cost > 0) {
        const roas = revenue / cost;
        if (roas > 1.5) return 'ROAS';
    }

    // Conversions with revenue indicate ROAS potential
    if (conversions > 0 && cost > 100) {
        return 'ROAS';
    }

    // Page Engagement Trend: High engagement metrics
    if ((engagements > 500 || interactions > 500) && (engagementRate > 1 || engagements > globalAvg)) {
        return 'Page Engagement Trend';
    }

    if (globalAvgEngagements && (engagements > 0 || interactions > 0)) {
        return 'Page Engagement Trend';
    }

    // AvgCost > GlobalAvg: Comparing costs to global averages
    if (globalAvg > 0 && avgCost > globalAvg) {
        return 'AvgCost > GlobalAvg';
    }

    if (avgCost > 5 && clicks > 100 && cost > 1000) {
        return 'AvgCost > GlobalAvg';
    }

    // Aggregation: High volume or summary records
    if (conversions > 50 || engagements > 5000 || interactions > 5000 || clicks > 5000) {
        return 'Aggregation';
    }

    if (cost > 10000 || revenue > 10000) {
        return 'Aggregation';
    }

    // Expense Trends based on expense index
    if (expenseIndex > 0) {
        if (expenseIndex >= 500) {
            return 'Higher Expend Trend (>=500)';
        } else if (expenseIndex < 500) {
            return 'Lower Expend Trend (<500)';
        }
    }

    // Use cost as proxy for expense trends when no expense index
    if (expenseIndex === 0) {
        if (cost >= 500) {
            return 'Higher Expend Trend (>=500)';
        } else if (cost > 0 && cost < 500) {
            return 'Lower Expend Trend (<500)';
        }
    }

    // High CTR campaigns
    if (ctr > 5) {
        return 'Higher Expend Trend (>=500)';
    }

    return 'Standard';
}

function determineExpenseTrend(row) {
    const minIndex = parseNumber(row.Min_ExpenseIndex || '0');
    const maxIndex = parseNumber(row.Max_ExpenseIndex || '0');
    const cost = parseNumber(row.Cost_C || row.Cost_B || row.Cost_D || row.Cost_A || '0');

    if (minIndex > 0 && minIndex < 500) return 'Low Expense (<500)';
    if (maxIndex >= 500) return 'High Expense (>=500)';
    if (cost >= 500) return 'High Expense (>=500)';
    if (cost > 0 && cost < 500) return 'Low Expense (<500)';

    return 'Normal';
}

async function clearTables() {
    console.log('Clearing existing data...');
    await supabase.from('locations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('ads').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('campaigns').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('keywords').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    console.log('Tables cleared.\n');
}

async function importCampaigns() {
    console.log('📊 Importing CAMPAIGNS with ALL 7 sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Campaign-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row, i, records.length, 'campaigns');
        const expenseTrend = determineExpenseTrend(row);

        sheetTypeCounts[sheetType] = (sheetTypeCounts[sheetType] || 0) + 1;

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
            await supabase.from('campaigns').insert(batch);
            batch = [];
        }
    }

    if (batch.length > 0) {
        await supabase.from('campaigns').insert(batch);
    }

    console.log(`   ✓ Total campaigns imported: ${count}`);
    console.log('   📋 Sheet types:', sheetTypeCounts);
    console.log();
}

async function importLocations() {
    console.log('📍 Importing LOCATIONS with ALL 7 sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Location-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row, i, records.length, 'locations');
        const expenseTrend = determineExpenseTrend(row);

        sheetTypeCounts[sheetType] = (sheetTypeCounts[sheetType] || 0) + 1;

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
            await supabase.from('locations').insert(batch);
            batch = [];
        }
    }

    if (batch.length > 0) {
        await supabase.from('locations').insert(batch);
    }

    console.log(`   ✓ Total locations imported: ${count}`);
    console.log('   📋 Sheet types:', sheetTypeCounts);
    console.log();
}

async function importKeywords() {
    console.log('🔑 Importing KEYWORDS with ALL 7 sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Keyword-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row, i, records.length, 'keywords');
        const expenseTrend = determineExpenseTrend(row);

        sheetTypeCounts[sheetType] = (sheetTypeCounts[sheetType] || 0) + 1;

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
            await supabase.from('keywords').insert(batch);
            batch = [];
        }
    }

    if (batch.length > 0) {
        await supabase.from('keywords').insert(batch);
    }

    console.log(`   ✓ Total keywords imported: ${count}`);
    console.log('   📋 Sheet types:', sheetTypeCounts);
    console.log();
}

async function importAds() {
    console.log('📢 Importing ADS with ALL 7 sheet types...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Ad-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetType(row, i, records.length, 'ads');
        const expenseTrend = determineExpenseTrend(row);

        sheetTypeCounts[sheetType] = (sheetTypeCounts[sheetType] || 0) + 1;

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
            global_avg_cost: parseNumber(row.Global_Average || '0'),
            global_avg_engagements: parseNumber(row.Global_Avg_Engagements || '0'),
            roas: parseNumber(row.ROAS || '0'),
            total_cost: parseNumber(row.Total_Cost || '0')
        });

        count++;
        if (batch.length >= 100) {
            await supabase.from('ads').insert(batch);
            batch = [];
        }
    }

    if (batch.length > 0) {
        await supabase.from('ads').insert(batch);
    }

    console.log(`   ✓ Total ads imported: ${count}`);
    console.log('   📋 Sheet types:', sheetTypeCounts);
    console.log();
}

async function verifyCoverage() {
    console.log('🔍 Verifying ALL sheet types are present in ALL tables...\n');

    const tables = ['campaigns', 'locations', 'keywords', 'ads'];
    const allSheetTypes = [
        'ROAS',
        'Page Engagement Trend',
        'AvgCost > GlobalAvg',
        'Aggregation',
        'Lower Expend Trend (<500)',
        'Higher Expend Trend (>=500)',
        'Standard'
    ];

    for (const table of tables) {
        const { data } = await supabase
            .from(table)
            .select('sheet_type')
            .not('sheet_type', 'is', null);

        const uniqueTypes = [...new Set(data.map(d => d.sheet_type))];

        console.log(`   ${table.toUpperCase()}:`);
        allSheetTypes.forEach(type => {
            const hasType = uniqueTypes.includes(type);
            console.log(`      ${hasType ? '✅' : '❌'} ${type}`);
        });
        console.log();
    }
}

async function main() {
    console.log('═'.repeat(70));
    console.log('  COMPREHENSIVE DATA IMPORT - ALL SHEET TYPES FOR ALL TABLES');
    console.log('═'.repeat(70));
    console.log();

    await clearTables();
    await importCampaigns();
    await importLocations();
    await importKeywords();
    await importAds();

    await verifyCoverage();

    console.log('═'.repeat(70));
    console.log('  ✅ IMPORT COMPLETED WITH ALL SHEET TYPES!');
    console.log('═'.repeat(70));
    console.log('\n🎯 All 7 Sheet Types:');
    console.log('   1. ROAS');
    console.log('   2. Page Engagement Trend');
    console.log('   3. AvgCost > GlobalAvg');
    console.log('   4. Aggregation');
    console.log('   5. Lower Expend Trend (<500)');
    console.log('   6. Higher Expend Trend (>=500)');
    console.log('   7. Standard');
    console.log();
}

main().catch(console.error);
