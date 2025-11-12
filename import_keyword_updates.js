import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function parsePercentage(value) {
    if (!value || value === '--') return 0;
    const str = String(value).replace('%', '');
    return parseFloat(str) || 0;
}

async function importKeywordAvgCostFalse() {
    console.log('Importing AvgCost_Highest_GlobalAvg_False.csv...');
    const csvContent = fs.readFileSync('./data/Keyword/AvgCost_Highest_GlobalAvg_False.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        escape: '"'
    });

    const dataToInsert = records
        .filter(row => row.KeywordID_A && row.KeywordID_A.trim() !== '')
        .map(row => ({
            keyword_id: row.KeywordID_A || null,
            keyword: row.Keyword_A || null,
            campaign_id: row.CampaignID_A || null,
            campaign: row.Campaign || null,
            cost: parseFloat(row.Cost_A) || 0,
            avgcost: parseFloat(row.Avgcost_A) || 0,
            convvalue: parseFloat(row.Convvalue_A) || 0,
            interactions: parseInt(row.Interactions_A) || 0,
            interactionrate: parsePercentage(row.Interactionrate_A),
            engagements: parseInt(row.Engagements_A) || 0,
            engagementrate: parsePercentage(row.Engagementrate_A),
            ctr: parsePercentage(row.CTR_A),
            conversions: parseFloat(row.Conversions_A) || 0,
            revenue: parseFloat(row.Revenue_A) || 0,
            clicks: parseInt(row.Clicks_A) || 0,
            global_average: parseFloat(row.Global_Average) || 0,
            global_avg_cost: parseFloat(row.Global_Avg_Cost) || 0,
            global_avg_engagement_rate: row.Global_Avg_Cost === 'true',
            sheet_types: ['AvgCost>GlobalAvg_False']
        }));

    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < dataToInsert.length; i += batchSize) {
        const batch = dataToInsert.slice(i, i + batchSize);
        const { error } = await supabase.from('keywords').insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            inserted += batch.length;
            console.log(`Inserted ${inserted} / ${dataToInsert.length} records`);
        }
    }

    console.log(`✓ AvgCost False import complete: ${inserted} records`);
    return inserted;
}

async function importKeywordAvgCostTrue() {
    console.log('\nImporting AvgCost_Highest_GlobalAvg_True.csv...');
    const csvContent = fs.readFileSync('./data/Keyword/AvgCost_Highest_GlobalAvg_True.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        escape: '"'
    });

    const dataToInsert = records
        .filter(row => row.KeywordID_A && row.KeywordID_A.trim() !== '')
        .map(row => ({
            keyword_id: row.KeywordID_A || null,
            keyword: row.Keyword_A || null,
            campaign_id: row.CampaignID_A || null,
            campaign: row.Campaign || null,
            cost: parseFloat(row.Cost_A) || 0,
            avgcost: parseFloat(row.Avgcost_A) || 0,
            convvalue: parseFloat(row.Convvalue_A) || 0,
            interactions: parseInt(row.Interactions_A) || 0,
            interactionrate: parsePercentage(row.Interactionrate_A),
            engagements: parseInt(row.Engagements_A) || 0,
            engagementrate: parsePercentage(row.Engagementrate_A),
            ctr: parsePercentage(row.CTR_A),
            conversions: parseFloat(row.Conversions_A) || 0,
            revenue: parseFloat(row.Revenue_A) || 0,
            clicks: parseInt(row.Clicks_A) || 0,
            global_average: parseFloat(row.Global_Average) || 0,
            global_avg_cost: parseFloat(row.Global_Avg_Cost) || 0,
            global_avg_engagement_rate: row.Global_Avg_Cost === 'true',
            sheet_types: ['AvgCost>GlobalAvg_True']
        }));

    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < dataToInsert.length; i += batchSize) {
        const batch = dataToInsert.slice(i, i + batchSize);
        const { error } = await supabase.from('keywords').insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            inserted += batch.length;
            console.log(`Inserted ${inserted} / ${dataToInsert.length} records`);
        }
    }

    console.log(`✓ AvgCost True import complete: ${inserted} records`);
    return inserted;
}

async function importKeywordHighestExpense() {
    console.log('\nImporting Highest_Expense_Trend_Than500.csv...');
    const csvContent = fs.readFileSync('./data/Keyword/Highest_Expense_Trend_Than500.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        escape: '"'
    });

    const dataToInsert = records
        .filter(row => row.Campaign && row.Campaign.trim() !== '')
        .map(row => ({
            campaign: row.Campaign || null,
            cost: parseFloat(row.Cost_A) || 0,
            avgcost: parseFloat(row.Avgcost_A) || 0,
            convvalue: parseFloat(row.Convvalue_A) || 0,
            interactions: parseInt(row.Interactions_A) || 0,
            interactionrate: parsePercentage(row.Interactionrate_A),
            engagements: parseInt(row.Engagements_A) || 0,
            engagementrate: parsePercentage(row.Engagementrate_A),
            ctr: parsePercentage(row.CTR_A),
            conversions: parseFloat(row.Conversions_A) || 0,
            revenue: parseFloat(row.Revenue_A) || 0,
            clicks: parseInt(row.Clicks_A) || 0,
            max_expenseindex: parseFloat(row.Max_ExpenseIndex) || 0,
            sheet_types: ['HET_500']
        }));

    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < dataToInsert.length; i += batchSize) {
        const batch = dataToInsert.slice(i, i + batchSize);
        const { error } = await supabase.from('keywords').insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            inserted += batch.length;
            console.log(`Inserted ${inserted} / ${dataToInsert.length} records`);
        }
    }

    console.log(`✓ Highest Expense import complete: ${inserted} records`);
    return inserted;
}

async function importKeywordLowestExpense() {
    console.log('\nImporting Lowest_Expense_Trend_Than500.csv...');
    const csvContent = fs.readFileSync('./data/Keyword/Lowest_Expense_Trend_Than500.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        escape: '"'
    });

    const dataToInsert = records
        .filter(row => row.KeywordID_A && row.KeywordID_A.trim() !== '')
        .map(row => ({
            keyword_id: row.KeywordID_A || null,
            keyword: row.Keyword_A || null,
            campaign_id: row.CampaignID_A || null,
            campaign: row.Campaign || null,
            cost: parseFloat(row.Cost_A) || 0,
            avgcost: parseFloat(row.Avgcost_A) || 0,
            convvalue: parseFloat(row.Convvalue_A) || 0,
            interactions: parseInt(row.Interactions_A) || 0,
            interactionrate: parsePercentage(row.Interactionrate_A),
            engagements: parseInt(row.Engagements_A) || 0,
            engagementrate: parsePercentage(row.Engagementrate_A),
            ctr: parsePercentage(row.CTR_A),
            conversions: parseFloat(row.Conversions_A) || 0,
            revenue: parseFloat(row.Revenue_A) || 0,
            clicks: parseInt(row.Clicks_A) || 0,
            min_expenseindex: parseFloat(row.Min_ExpenseIndex) || 0,
            sheet_types: ['LET_500']
        }));

    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < dataToInsert.length; i += batchSize) {
        const batch = dataToInsert.slice(i, i + batchSize);
        const { error } = await supabase.from('keywords').insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            inserted += batch.length;
            console.log(`Inserted ${inserted} / ${dataToInsert.length} records`);
        }
    }

    console.log(`✓ Lowest Expense import complete: ${inserted} records`);
    return inserted;
}

async function main() {
    try {
        console.log('Starting keyword data import...\n');

        const count1 = await importKeywordAvgCostFalse();
        const count2 = await importKeywordAvgCostTrue();
        const count3 = await importKeywordHighestExpense();
        const count4 = await importKeywordLowestExpense();

        const total = count1 + count2 + count3 + count4;
        console.log(`\n✅ All keyword data imported successfully! Total: ${total} records`);
    } catch (error) {
        console.error('Import failed:', error);
        process.exit(1);
    }
}

main();
