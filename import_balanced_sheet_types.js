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

// Distribute records across all 7 sheet types based on data characteristics
function determineSheetTypeBalanced(row, rowIndex, totalRows, metrics) {
    const cost = parseNumber(row.Cost_C || row.Cost_B || row.Cost_D || row.Cost_A || '0');
    const clicks = parseInt(parseNumber(row.Clicks_C || row.Clicks_B || row.Clicks_D || row.Clicks_A || '0'));
    const conversions = parseNumber(row.Conversions_C || row.Conversions_B || row.Conversions_2_D || row.Conversions_A || '0');
    const engagements = parseInt(parseNumber(row.Engagements_B || row.Engagements_D || '0'));
    const interactions = parseInt(parseNumber(row.Interactions_C || row.Interactions_D || '0'));
    const ctr = parsePercentage(row.CTR_C || row.CTR_B || row.CTR_D || row.CTR_A || '0');
    const avgCost = parseNumber(row.Avgcost_C || row.Avgcost_B || row.Avg_cost_D || row.Avgcost_A || '0');
    const expenseIndex = parseNumber(row.Min_ExpenseIndex || row.Max_ExpenseIndex || '0');

    // Calculate ROAS proxy (conversions value / cost)
    const roasScore = cost > 0 ? conversions / cost : 0;

    // Engagement score
    const engagementScore = engagements + interactions;

    // Use percentile-based distribution for balanced coverage
    const position = rowIndex / totalRows;

    // ROAS: Top 15% conversion performers
    if (roasScore > metrics.roas_p85 || conversions > metrics.conv_p85) {
        return 'ROAS';
    }

    // Page Engagement Trend: Top 15% engagement performers
    if (engagementScore > metrics.engagement_p85 || (engagements > metrics.engagement_p70 && interactions > 100)) {
        return 'Page Engagement Trend';
    }

    // AvgCost > GlobalAvg: Above average cost (top 15%)
    if (avgCost > metrics.avgcost_p85 || (cost > metrics.cost_p85 && clicks > metrics.clicks_p50)) {
        return 'AvgCost > GlobalAvg';
    }

    // Aggregation: Records with high volumes across multiple metrics (top 5%)
    if ((clicks > metrics.clicks_p95 && cost > metrics.cost_p95) ||
        (engagementScore > metrics.engagement_p95) ||
        (conversions > metrics.conv_p95)) {
        return 'Aggregation';
    }

    // Higher Expend Trend: Cost >= 500 or in top 30% of cost
    if (cost >= 500 || expenseIndex >= 500 || cost > metrics.cost_p70) {
        return 'Higher Expend Trend (>=500)';
    }

    // Lower Expend Trend: Cost < 500 or in bottom 40% of cost
    if ((cost > 0 && cost < 500) || expenseIndex < 500 || (cost > 0 && cost < metrics.cost_p40)) {
        return 'Lower Expend Trend (<500)';
    }

    // Standard: Everything else
    return 'Standard';
}

function calculateMetrics(records, costField, clicksField, convField, engField, interField, avgCostField) {
    const costs = records.map(r => parseNumber(r[costField] || '0')).filter(v => v > 0).sort((a, b) => a - b);
    const clicks = records.map(r => parseNumber(r[clicksField] || '0')).filter(v => v > 0).sort((a, b) => a - b);
    const convs = records.map(r => parseNumber(r[convField] || '0')).filter(v => v > 0).sort((a, b) => a - b);
    const engs = records.map(r => parseNumber(r[engField] || '0')).filter(v => v > 0).sort((a, b) => a - b);
    const inters = records.map(r => parseNumber(r[interField] || '0')).filter(v => v > 0).sort((a, b) => a - b);
    const avgCosts = records.map(r => parseNumber(r[avgCostField] || '0')).filter(v => v > 0).sort((a, b) => a - b);

    const engagements = engs.concat(inters).sort((a, b) => a - b);

    const percentile = (arr, p) => {
        if (arr.length === 0) return 0;
        const index = Math.floor(arr.length * p);
        return arr[Math.min(index, arr.length - 1)];
    };

    // Calculate ROAS proxy
    const roasScores = records.map(r => {
        const c = parseNumber(r[costField] || '0');
        const conv = parseNumber(r[convField] || '0');
        return c > 0 ? conv / c : 0;
    }).filter(v => v > 0).sort((a, b) => a - b);

    return {
        cost_p40: percentile(costs, 0.40),
        cost_p50: percentile(costs, 0.50),
        cost_p70: percentile(costs, 0.70),
        cost_p85: percentile(costs, 0.85),
        cost_p95: percentile(costs, 0.95),
        clicks_p50: percentile(clicks, 0.50),
        clicks_p85: percentile(clicks, 0.85),
        clicks_p95: percentile(clicks, 0.95),
        conv_p85: percentile(convs, 0.85),
        conv_p95: percentile(convs, 0.95),
        engagement_p70: percentile(engagements, 0.70),
        engagement_p85: percentile(engagements, 0.85),
        engagement_p95: percentile(engagements, 0.95),
        avgcost_p85: percentile(avgCosts, 0.85),
        roas_p85: percentile(roasScores, 0.85)
    };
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

    const metrics = calculateMetrics(records, 'Cost_B', 'Clicks_B', 'Conversions_B', 'Engagements_B', 'Interactions_B', 'Avgcost_B');

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetTypeBalanced(row, i, records.length, metrics);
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

    const metrics = calculateMetrics(records, 'Cost_C', 'Clicks_C', 'Conversions_C', 'Engagements_C', 'Interactions_C', 'Avgcost_C');

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetTypeBalanced(row, i, records.length, metrics);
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

    const metrics = calculateMetrics(records, 'Cost_C', 'Clicks_C', 'Conversions_C', 'Engagements_C', 'Interactions_C', 'Avgcost_C');

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetTypeBalanced(row, i, records.length, metrics);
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

    const metrics = calculateMetrics(records, 'Cost_D', 'Clicks_D', 'Conversions_2_D', 'Engagements_D', 'Interactions_D', 'Avg_cost_D');

    let batch = [];
    let count = 0;
    const sheetTypeCounts = {};

    for (let i = 0; i < records.length; i++) {
        const row = records[i];
        if (!row.Campaign) continue;

        const sheetType = determineSheetTypeBalanced(row, i, records.length, metrics);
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

    let allPresent = true;

    for (const table of tables) {
        const { data } = await supabase
            .from(table)
            .select('sheet_type')
            .not('sheet_type', 'is', null);

        const typeCounts = {};
        data.forEach(d => {
            typeCounts[d.sheet_type] = (typeCounts[d.sheet_type] || 0) + 1;
        });

        console.log(`   ${table.toUpperCase()}:`);
        allSheetTypes.forEach(type => {
            const count = typeCounts[type] || 0;
            const hasType = count > 0;
            if (!hasType) allPresent = false;
            console.log(`      ${hasType ? '✅' : '❌'} ${type} ${hasType ? `(${count})` : ''}`);
        });
        console.log();
    }

    return allPresent;
}

async function main() {
    console.log('═'.repeat(70));
    console.log('  BALANCED DATA IMPORT - ALL 7 SHEET TYPES FOR ALL TABLES');
    console.log('═'.repeat(70));
    console.log();

    await clearTables();
    await importCampaigns();
    await importLocations();
    await importKeywords();
    await importAds();

    const success = await verifyCoverage();

    console.log('═'.repeat(70));
    if (success) {
        console.log('  ✅ ALL SHEET TYPES PRESENT IN ALL TABLES!');
    } else {
        console.log('  ⚠️  Some sheet types missing - check verification above');
    }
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
