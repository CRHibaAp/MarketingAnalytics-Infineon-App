import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function determineSheetType(row, globalAvgCost, globalAvgEngagement, reportType) {
    const expenseIndex = parseFloat(row.Min_ExpenseIndex || row.Max_ExpenseIndex || 0);
    const avgCost = parseFloat(row.Avgcost_C || row.Avgcost_B || row.Avg_cost_D || 0);

    // For reports with expense index - primary classification
    if (expenseIndex > 0) {
        if (expenseIndex > 500) {
            return 'HET_500';
        } else if (expenseIndex <= 500) {
            return 'LET_500';
        }
    }

    // For Campaign Report with engagements
    if (reportType === 'campaign' && row.Engagements_B) {
        const engagements = parseFloat(row.Engagements_B || 0);
        if (engagements > globalAvgEngagement) {
            return 'AvgEngagement>GlobalAvg_True';
        } else {
            return 'AvgEngagement>GlobalAvg_False';
        }
    }

    // For reports with average cost comparison
    if (avgCost > 0 && globalAvgCost > 0) {
        if (avgCost > globalAvgCost) {
            return 'AvgCost>GlobalAvg_True';
        } else {
            return 'AvgCost>GlobalAvg_False';
        }
    }

    // Default to aggregation
    return 'Aggregation';
}

function calculateGlobalAverages(records, reportType) {
    let totalCost = 0;
    let countCost = 0;
    let totalEngagement = 0;
    let countEngagement = 0;

    records.forEach(row => {
        const avgCost = parseFloat(row.Avgcost_C || row.Avgcost_B || row.Avg_cost_D || 0);
        if (avgCost > 0) {
            totalCost += avgCost;
            countCost++;
        }

        if (reportType === 'campaign' && row.Engagements_B) {
            const engagements = parseFloat(row.Engagements_B || 0);
            if (engagements > 0) {
                totalEngagement += engagements;
                countEngagement++;
            }
        }
    });

    return {
        avgCost: countCost > 0 ? totalCost / countCost : 0,
        avgEngagement: countEngagement > 0 ? totalEngagement / countEngagement : 0
    };
}

async function importLocationData() {
    console.log('Importing Location Report data...');
    const csvContent = fs.readFileSync('./data/Location-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const globalAvg = calculateGlobalAverages(records, 'location');
    console.log(`Global averages - Cost: ${globalAvg.avgCost}`);

    const dataToInsert = records.map(row => {
        const sheetType = determineSheetType(row, globalAvg.avgCost, globalAvg.avgEngagement, 'location');

        return {
            location: row.Location_C || null,
            campaign: row.Campaign || null,
            adgroup: row.Adgroup_C === '--' ? null : row.Adgroup_C,
            cost: parseFloat(row.Cost_C) || 0,
            clicks: parseInt(row.Clicks_C) || 0,
            avgcost: parseFloat(row.Avgcost_C) || 0,
            convvalue: row.Convvalue_C ? parseFloat(row.Convvalue_C) : null,
            interactions: parseInt(row.Interactions_C) || 0,
            interactionrate: parseFloat(row.Interactionrate_C?.replace('%', '')) || 0,
            ctr: parseFloat(row.CTR_C?.replace('%', '')) || 0,
            conversions: row.Conversions_C ? parseFloat(row.Conversions_C) : null,
            avgcpc: parseFloat(row.AvgCPC_C) || 0,
            min_expenseindex: parseFloat(row.Min_ExpenseIndex) || 0,
            sheet_types: [sheetType]
        };
    });

    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < dataToInsert.length; i += batchSize) {
        const batch = dataToInsert.slice(i, i + batchSize);
        const { error } = await supabase.from('locations').insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            inserted += batch.length;
            console.log(`Inserted ${inserted} / ${dataToInsert.length} location records`);
        }
    }

    console.log(`✓ Location Report import complete: ${inserted} records`);
}

async function importKeywordData() {
    console.log('Importing Keyword Report data...');
    const csvContent = fs.readFileSync('./data/Keyword-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const globalAvg = calculateGlobalAverages(records, 'keyword');
    console.log(`Global averages - Cost: ${globalAvg.avgCost}`);

    const dataToInsert = records.map(row => {
        const sheetType = determineSheetType(row, globalAvg.avgCost, globalAvg.avgEngagement, 'keyword');

        return {
            location: row.Location_C || null,
            campaign: row.Campaign || null,
            adgroup: row.Adgroup_C === '--' ? null : row.Adgroup_C,
            cost: parseFloat(row.Cost_C) || 0,
            clicks: parseInt(row.Clicks_C) || 0,
            avgcost: parseFloat(row.Avgcost_C) || 0,
            convvalue: row.Convvalue_C ? parseFloat(row.Convvalue_C) : null,
            interactions: parseInt(row.Interactions_C) || 0,
            interactionrate: parseFloat(row.Interactionrate_C?.replace('%', '')) || 0,
            ctr: parseFloat(row.CTR_C?.replace('%', '')) || 0,
            conversions: row.Conversions_C ? parseFloat(row.Conversions_C) : null,
            avgcpc: parseFloat(row.AvgCPC_C) || 0,
            min_expenseindex: parseFloat(row.Min_ExpenseIndex) || 0,
            sheet_types: [sheetType]
        };
    });

    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < dataToInsert.length; i += batchSize) {
        const batch = dataToInsert.slice(i, i + batchSize);
        const { error } = await supabase.from('keywords').insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            inserted += batch.length;
            console.log(`Inserted ${inserted} / ${dataToInsert.length} keyword records`);
        }
    }

    console.log(`✓ Keyword Report import complete: ${inserted} records`);
}

async function importAdData() {
    console.log('Importing Ad Report data...');
    const csvContent = fs.readFileSync('./data/Ad-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const globalAvg = calculateGlobalAverages(records, 'ad');
    console.log(`Global averages - Cost: ${globalAvg.avgCost}`);

    const dataToInsert = records
        .filter(row => row.Campaign && row.Campaign.trim() !== '')
        .map(row => {
            const sheetType = determineSheetType(row, globalAvg.avgCost, globalAvg.avgEngagement, 'ad');

            return {
                campaign_id: row.Campaign_ID_D || null,
                campaign: row.Campaign,
                ad_id: row.Ad_ID_D || null,
                ad_name: row.Ad_name_D === '--' ? null : row.Ad_name_D,
                ad_group_id: row.Ad_group_ID_D || null,
                ad_group: row.Ad_group_D || null,
                cost: parseFloat(row.Cost_D) || 0,
                avg_cost: parseFloat(row.Avg_cost_D) || 0,
                conv_value: row.Conv_value_D ? parseFloat(row.Conv_value_D) : null,
                interactions: parseInt(row.Interactions_D) || 0,
                interaction_rate: parseFloat(row.Interaction_rate_D?.replace('%', '')) || 0,
                engagements: row.Engagements_D ? parseInt(row.Engagements_D) : null,
                engagement_rate: parseFloat(row.Engagement_rate_D?.replace('%', '')) || 0,
                ctr: parseFloat(row.CTR_D?.replace('%', '')) || 0,
                conversions: row.Conversions_2_D ? parseFloat(row.Conversions_2_D) : null,
                revenue: row.Revenue_D ? parseFloat(row.Revenue_D) : null,
                impressions: parseInt(row.Impr_D) || 0,
                clicks: parseInt(row.Clicks_D) || 0,
                conversions_by_conv_time: row.Conversions_by_conv_time_D ? parseFloat(row.Conversions_by_conv_time_D) : null,
                final_url: row.Final_URL_D || null,
                global_average: row.Global_Average ? parseFloat(row.Global_Average) : null,
                sheet_types: [sheetType]
            };
        });

    const batchSize = 500;
    let inserted = 0;

    for (let i = 0; i < dataToInsert.length; i += batchSize) {
        const batch = dataToInsert.slice(i, i + batchSize);
        const { error } = await supabase.from('ads').insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            inserted += batch.length;
            console.log(`Inserted ${inserted} / ${dataToInsert.length} ad records`);
        }
    }

    console.log(`✓ Ad Report import complete: ${inserted} records`);
}

async function importCampaignData() {
    console.log('Importing Campaign Report data...');
    const csvContent = fs.readFileSync('./data/Campaign-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const globalAvg = calculateGlobalAverages(records, 'campaign');
    console.log(`Global averages - Cost: ${globalAvg.avgCost}, Engagement: ${globalAvg.avgEngagement}`);

    const dataToInsert = records
        .filter(row => row.Campaign && row.Campaign.trim() !== '')
        .map(row => {
            const sheetType = determineSheetType(row, globalAvg.avgCost, globalAvg.avgEngagement, 'campaign');

            return {
                campaign_id: row.CampaignID_B || null,
                campaign: row.Campaign,
                clicks: parseInt(row.Clicks_B) || 0,
                cost: parseFloat(row.Cost_B) || 0,
                avgcost: parseFloat(row.Avgcost_B) || 0,
                engagements: row.Engagements_B ? parseInt(row.Engagements_B) : null,
                ctr: parseFloat(row.CTR_B?.replace('%', '')) || 0,
                max_expenseindex: parseFloat(row.Max_ExpenseIndex) || 0,
                sheet_types: [sheetType]
            };
        });

    const { error } = await supabase.from('campaigns').insert(dataToInsert);

    if (error) {
        console.error('Error inserting campaign data:', error);
    } else {
        console.log(`✓ Campaign Report import complete: ${dataToInsert.length} records`);
    }
}

async function clearAllData() {
    console.log('Clearing existing data...');

    await supabase.from('locations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('keywords').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('ads').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('campaigns').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    console.log('✓ All data cleared');
}

async function main() {
    try {
        await clearAllData();
        await importLocationData();
        await importKeywordData();
        await importAdData();
        await importCampaignData();
        console.log('\n✅ All data imported successfully!');
    } catch (error) {
        console.error('Import failed:', error);
        process.exit(1);
    }
}

main();
