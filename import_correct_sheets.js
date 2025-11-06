import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

const BATCH_SIZE = 100;

function determineLocationSheetTypes(record) {
    const sheetTypes = [];
    const avgCost = parseFloat(record.Avgcost_C);
    const globalAvgCost = 0.5;

    if (avgCost > globalAvgCost) {
        sheetTypes.push('AvgCost>GlobalAvg_True');
    } else {
        sheetTypes.push('AvgCost>GlobalAvg_False');
    }

    if (record.Campaign.includes('aggreg') || record.Location_C.toLowerCase().includes('total')) {
        sheetTypes.push('Aggregation');
    }

    const convValue = parseFloat(record.Convvalue_C || 0);
    const cost = parseFloat(record.Cost_C);
    if (cost > 0 && convValue > 0) {
        const roas = convValue / cost;
        if (roas > 1) {
            sheetTypes.push('ROAS');
        }
    }

    return sheetTypes;
}

function determineKeywordSheetTypes(record) {
    const sheetTypes = [];
    const avgCost = parseFloat(record.Avgcost_C);
    const interactionRate = parseFloat(record.Interactionrate_C?.replace('%', '') || 0);

    const globalAvgCost = 0.5;
    const globalAvgEngagement = 5;

    if (avgCost > globalAvgCost) {
        sheetTypes.push('AvgCost>GlobalAvg_True');
    } else {
        sheetTypes.push('AvgCost>GlobalAvg_False');
    }

    if (record.Campaign.includes('aggreg') || record.Location_C.toLowerCase().includes('total')) {
        sheetTypes.push('Aggregations');
    }

    const convValue = parseFloat(record.Convvalue_C || 0);
    const cost = parseFloat(record.Cost_C);
    if (cost > 0 && convValue > 0) {
        const roas = convValue / cost;
        if (roas > 1) {
            sheetTypes.push('ROAS');
        }
    }

    if (interactionRate > globalAvgEngagement) {
        sheetTypes.push('AvgEngagement>GlobalAvg_True');
    } else {
        sheetTypes.push('AvgEngagement>GlobalAvg_False');
    }

    return sheetTypes;
}

function determineAdSheetTypes(record) {
    const sheetTypes = [];
    const avgCost = parseFloat(record.Avg_cost_D);
    const globalAvg = parseFloat(record.Global_Average);
    const globalAvgEngagements = parseFloat(record.Global_Avg_Engagements);

    if (globalAvgEngagements > 50) {
        sheetTypes.push('AvgEngagement>Global_Avg_True');
    } else {
        sheetTypes.push('AvgEngagement>Global_Avg_False');
    }

    if (globalAvg > 10) {
        sheetTypes.push('AvgCost>GlobalAvg_True');
    } else {
        sheetTypes.push('AvgCost>GlobalAvg_False');
    }

    if (record.Campaign.includes('aggreg') || record.Ad_name_D.toLowerCase().includes('total')) {
        sheetTypes.push('Aggregation');
    }

    const convValue = parseFloat(record.Conv_value_D || 0);
    const cost = parseFloat(record.Cost_D);
    if (cost > 0 && convValue > 0) {
        const roas = convValue / cost;
        if (roas > 1) {
            sheetTypes.push('ROAS');
        }
    }

    return sheetTypes;
}

function determineCampaignSheetTypes(record) {
    const sheetTypes = [];
    const avgCost = parseFloat(record.Avgcost_B);
    const engagements = parseFloat(record.Engagements_B);

    const globalAvgCost = 0.5;
    const globalAvgEngagement = 10000;

    if (engagements > globalAvgEngagement) {
        sheetTypes.push('AvgEngagement>GlobalAvg_True');
    } else {
        sheetTypes.push('AvgEngagement>GlobalAvg_False');
    }

    if (avgCost > globalAvgCost) {
        sheetTypes.push('AvgCost>GlobalAvg_True');
    } else {
        sheetTypes.push('AvgCost>GlobalAvg_False');
    }

    if (record.Campaign.includes('aggreg') || !record.CampaignID_B) {
        sheetTypes.push('Aggregations');
    }

    const ctr = parseFloat(record.CTR_B?.replace('%', '') || 0);
    if (ctr > 5) {
        sheetTypes.push('Page_Engagement_Trend');
    }

    const cost = parseFloat(record.Cost_B || 0);
    if (cost > 0) {
        sheetTypes.push('ROAS');
    }

    return sheetTypes;
}

function getExpenseTrend(minExpenseIndex) {
    const index = parseFloat(minExpenseIndex);
    return index < 500 ? 'Lower Expend Trend than 500' : 'Higher Expend Trend than 500';
}

async function clearTables() {
    console.log('Clearing existing data...');
    await supabase.from('locations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('keywords').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('ads').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('campaigns').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    console.log('Tables cleared');
}

async function importLocationData() {
    console.log('Importing Location-Report data...');
    const csvContent = readFileSync('./data/Location-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const batch = [];
    for (const record of records) {
        const sheetTypes = determineLocationSheetTypes(record);
        const expenseTrend = getExpenseTrend(record.Min_ExpenseIndex);

        batch.push({
            location: record.Location_C,
            campaign: record.Campaign,
            adgroup: record.Adgroup_C,
            cost: parseFloat(record.Cost_C),
            clicks: parseInt(record.Clicks_C),
            avgcost: parseFloat(record.Avgcost_C),
            convvalue: record.Convvalue_C ? parseFloat(record.Convvalue_C) : null,
            interactions: parseInt(record.Interactions_C),
            interactionrate: parseFloat(record.Interactionrate_C?.replace('%', '') || 0),
            ctr: parseFloat(record.CTR_C?.replace('%', '') || 0),
            conversions: record.Conversions_C ? parseFloat(record.Conversions_C) : null,
            avgcpc: parseFloat(record.AvgCPC_C),
            min_expenseindex: parseFloat(record.Min_ExpenseIndex),
            sheet_types: sheetTypes
        });

        if (batch.length >= BATCH_SIZE) {
            const { error } = await supabase.from('locations').insert(batch);
            if (error) {
                console.error('Error inserting location batch:', error);
            } else {
                console.log(`Inserted ${batch.length} location records`);
            }
            batch.length = 0;
        }
    }

    if (batch.length > 0) {
        const { error } = await supabase.from('locations').insert(batch);
        if (error) {
            console.error('Error inserting final location batch:', error);
        } else {
            console.log(`Inserted ${batch.length} location records`);
        }
    }

    console.log('Location-Report import completed');
}

async function importKeywordData() {
    console.log('Importing Keyword-Report data...');
    const csvContent = readFileSync('./data/Keyword-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const batch = [];
    for (const record of records) {
        const sheetTypes = determineKeywordSheetTypes(record);
        const expenseTrend = getExpenseTrend(record.Min_ExpenseIndex);

        batch.push({
            location: record.Location_C,
            campaign: record.Campaign,
            adgroup: record.Adgroup_C,
            cost: parseFloat(record.Cost_C),
            clicks: parseInt(record.Clicks_C),
            avgcost: parseFloat(record.Avgcost_C),
            convvalue: record.Convvalue_C ? parseFloat(record.Convvalue_C) : null,
            interactions: parseInt(record.Interactions_C),
            interactionrate: parseFloat(record.Interactionrate_C?.replace('%', '') || 0),
            ctr: parseFloat(record.CTR_C?.replace('%', '') || 0),
            conversions: record.Conversions_C ? parseFloat(record.Conversions_C) : null,
            avgcpc: parseFloat(record.AvgCPC_C),
            min_expenseindex: parseFloat(record.Min_ExpenseIndex),
            sheet_types: sheetTypes
        });

        if (batch.length >= BATCH_SIZE) {
            const { error } = await supabase.from('keywords').insert(batch);
            if (error) {
                console.error('Error inserting keyword batch:', error);
            } else {
                console.log(`Inserted ${batch.length} keyword records`);
            }
            batch.length = 0;
        }
    }

    if (batch.length > 0) {
        const { error } = await supabase.from('keywords').insert(batch);
        if (error) {
            console.error('Error inserting final keyword batch:', error);
        } else {
            console.log(`Inserted ${batch.length} keyword records`);
        }
    }

    console.log('Keyword-Report import completed');
}

async function importAdData() {
    console.log('Importing Ad-Report data...');
    const csvContent = readFileSync('./data/Ad-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const batch = [];
    for (const record of records) {
        const sheetTypes = determineAdSheetTypes(record);

        batch.push({
            campaign_id: record.Campaign_ID_D,
            campaign: record.Campaign,
            ad_id: record.Ad_ID_D,
            ad_name: record.Ad_name_D,
            ad_group_id: record.Ad_group_ID_D,
            ad_group: record.Ad_group_D,
            cost: parseFloat(record.Cost_D),
            avg_cost: parseFloat(record.Avg_cost_D),
            conv_value: record.Conv_value_D ? parseFloat(record.Conv_value_D) : null,
            interactions: parseInt(record.Interactions_D),
            interaction_rate: parseFloat(record.Interaction_rate_D?.replace('%', '') || 0),
            engagements: parseInt(record.Engagements_D),
            engagement_rate: parseFloat(record.Engagement_rate_D?.replace('%', '') || 0),
            ctr: parseFloat(record.CTR_D?.replace('%', '') || 0),
            conversions: record.Conversions_2_D ? parseFloat(record.Conversions_2_D) : null,
            revenue: record.Revenue_D ? parseFloat(record.Revenue_D) : null,
            impressions: parseInt(record.Impr_D),
            clicks: parseInt(record.Clicks_D),
            conversions_by_conv_time: record.Conversions_by_conv_time_D ? parseFloat(record.Conversions_by_conv_time_D) : null,
            final_url: record.Final_URL_D,
            global_average: parseFloat(record.Global_Average),
            global_avg_engagements: parseFloat(record.Global_Avg_Engagements),
            sheet_types: sheetTypes
        });

        if (batch.length >= BATCH_SIZE) {
            const { error } = await supabase.from('ads').insert(batch);
            if (error) {
                console.error('Error inserting ad batch:', error);
            } else {
                console.log(`Inserted ${batch.length} ad records`);
            }
            batch.length = 0;
        }
    }

    if (batch.length > 0) {
        const { error } = await supabase.from('ads').insert(batch);
        if (error) {
            console.error('Error inserting final ad batch:', error);
        } else {
            console.log(`Inserted ${batch.length} ad records`);
        }
    }

    console.log('Ad-Report import completed');
}

async function importCampaignData() {
    console.log('Importing Campaign-Report data...');
    const csvContent = readFileSync('./data/Campaign-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const batch = [];
    for (const record of records) {
        const sheetTypes = determineCampaignSheetTypes(record);
        const expenseTrend = getExpenseTrend(record.Max_ExpenseIndex);

        batch.push({
            campaign_id: record.CampaignID_B || null,
            campaign: record.Campaign,
            clicks: record.Clicks_B ? parseInt(record.Clicks_B) : null,
            cost: record.Cost_B ? parseFloat(record.Cost_B) : null,
            avgcost: record.Avgcost_B ? parseFloat(record.Avgcost_B) : null,
            engagements: record.Engagements_B ? parseInt(record.Engagements_B) : null,
            ctr: parseFloat(record.CTR_B?.replace('%', '') || 0),
            max_expenseindex: record.Max_ExpenseIndex ? parseFloat(record.Max_ExpenseIndex) : null,
            sheet_types: sheetTypes
        });

        if (batch.length >= BATCH_SIZE) {
            const { error } = await supabase.from('campaigns').insert(batch);
            if (error) {
                console.error('Error inserting campaign batch:', error);
            } else {
                console.log(`Inserted ${batch.length} campaign records`);
            }
            batch.length = 0;
        }
    }

    if (batch.length > 0) {
        const { error } = await supabase.from('campaigns').insert(batch);
        if (error) {
            console.error('Error inserting final campaign batch:', error);
        } else {
            console.log(`Inserted ${batch.length} campaign records`);
        }
    }

    console.log('Campaign-Report import completed');
}

async function main() {
    try {
        await clearTables();
        await importLocationData();
        await importKeywordData();
        await importAdData();
        await importCampaignData();
        console.log('All data imported successfully with correct sheet types!');
    } catch (error) {
        console.error('Import error:', error);
    }
}

main();
