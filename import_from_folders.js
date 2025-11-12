import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

const folderConfig = {
    Ad: {
        table: 'ads',
        folder: './data/Ad'
    },
    Campaign: {
        table: 'campaigns',
        folder: './data/Campaign'
    },
    Keyword: {
        table: 'keywords',
        folder: './data/Keyword'
    },
    Location: {
        table: 'locations',
        folder: './data/Location'
    }
};

function getSheetTypeFromFilename(filename) {
    const name = filename.replace('.csv', '');
    return name;
}

function parseAdRow(row, sheetType) {
    const globalAvgValue = row.Global_Avg_Cost === 'true' || row.Global_Avg_Cost === true ?
        parseFloat(row.Global_Average) || null : null;

    return {
        campaign_id: row.Campaign_ID_D || null,
        campaign: row.Campaign || null,
        ad_id: row.Ad_ID_D || null,
        ad_name: row.Ad_name_D || null,
        ad_group_id: row.Ad_group_ID_D || null,
        ad_group: row.Ad_group_D || null,
        cost: parseFloat(row.Cost_D) || 0,
        avg_cost: parseFloat(row.Avg_cost_D) || 0,
        conv_value: parseFloat(row.Conv_value_D) || 0,
        interactions: parseInt(row.Interactions_D) || 0,
        interaction_rate: parseFloat(row.Interaction_rate_D?.replace('%', '')) || 0,
        engagements: parseInt(row.Engagements_D) || 0,
        engagement_rate: parseFloat(row.Engagement_rate_D?.replace('%', '')) || 0,
        ctr: parseFloat(row.CTR_D?.replace('%', '')) || 0,
        conversions: parseFloat(row.Conversions_2_D) || 0,
        conversions_by_conv_time: parseFloat(row.Conversions_by_conv_time_D) || 0,
        revenue: parseFloat(row.Revenue_D) || 0,
        impressions: parseInt(row.Impr_D) || 0,
        clicks: parseInt(row.Clicks_D) || 0,
        final_url: row.Final_URL_D || null,
        global_average: globalAvgValue,
        global_avg_engagements: parseFloat(row.Global_Avg_Engagements) || null,
        global_avg_cost: parseFloat(row.Global_Average) || null,
        min_expenseindex: parseFloat(row.Min_ExpenseIndex) || null,
        max_expenseindex: parseFloat(row.Max_ExpenseIndex) || null,
        sheet_types: [sheetType]
    };
}

function parseCampaignRow(row, sheetType) {
    const globalAvgValue = row.Global_Avg_Cost === 'true' || row.Global_Avg_Cost === true ?
        parseFloat(row.Global_Average) || null : null;

    return {
        campaign_id: row.CampaignID_B || null,
        campaign: row.Campaign || null,
        clicks: parseInt(row.Clicks_B) || 0,
        cost: parseFloat(row.Cost_B) || 0,
        avgcost: parseFloat(row.Avgcost_B) || 0,
        convvalue: parseFloat(row.Convvalue_B) || 0,
        interactions: parseInt(row.Interactions_B) || 0,
        interactionrate: parseFloat((row.Interactionrate_B || '').replace('%', '')) || 0,
        engagements: parseInt(row.Engagements_B) || 0,
        engagementrate: parseFloat((row.Engagementrate_B || '').replace('%', '')) || 0,
        ctr: parseFloat((row.CTR_B || '').replace('%', '')) || 0,
        conversions: parseFloat(row.Conversions_B) || 0,
        revenue: parseFloat(row.Revenue_B) || 0,
        avgcpc: parseFloat(row.AvgCPC_B) || 0,
        global_average: globalAvgValue,
        global_avg_cost: parseFloat(row.Global_Avg_Cost) || null,
        global_avg_engagement: row.Global_Avg_Engagement === 'true' || row.Global_Avg_Engagement === true ? true : row.Global_Avg_Engagement === 'false' || row.Global_Avg_Engagement === false ? false : null,
        max_expenseindex: parseFloat(row.Max_ExpenseIndex) || null,
        min_expenseindex: parseFloat(row.Min_ExpenseIndex) || null,
        sheet_types: [sheetType]
    };
}

function parseKeywordRow(row, sheetType) {
    const globalAvgValue = row.Global_Avg_Cost === 'true' || row.Global_Avg_Cost === true ?
        parseFloat(row.Global_Average) || null : null;

    return {
        keyword_id: row.KeywordID_A || null,
        keyword: row.Keyword_A || null,
        campaign_id: row.CampaignID_A || null,
        campaign: row.Campaign || 'Unknown',
        location: row.Location_A || row.Location_C || null,
        adgroup: row.Adgroup_A || row.Adgroup_C || null,
        cost: parseFloat(row.Cost_A || row.Cost_C) || 0,
        avgcost: parseFloat(row.Avgcost_A || row.Avgcost_C) || 0,
        convvalue: parseFloat(row.Convvalue_A || row.Convvalue_C) || 0,
        interactions: parseInt(row.Interactions_A || row.Interactions_C) || 0,
        interactionrate: parseFloat((row.Interactionrate_A || row.Interactionrate_C || '').replace('%', '')) || 0,
        engagements: parseInt(row.Engagements_A) || 0,
        engagementrate: parseFloat((row.Engagementrate_A || '').replace('%', '')) || 0,
        ctr: parseFloat((row.CTR_A || row.CTR_C || '').replace('%', '')) || 0,
        conversions: parseFloat(row.Conversions_A || row.Conversions_C) || 0,
        revenue: parseFloat(row.Revenue_A) || 0,
        clicks: parseInt(row.Clicks_A || row.Clicks_C) || 0,
        avgcpc: parseFloat(row.AvgCPC_A || row.AvgCPC_C) || 0,
        global_average: globalAvgValue,
        global_avg_engagement_rate: row.Global_Avg_Engagement_Rate === 'true' || row.Global_Avg_Engagement_Rate === true ? true : row.Global_Avg_Engagement_Rate === 'false' || row.Global_Avg_Engagement_Rate === false ? false : null,
        global_avg_cost: parseFloat(row.Global_Average) || null,
        max_expenseindex: parseFloat(row.Max_ExpenseIndex) || null,
        min_expenseindex: parseFloat(row.Min_ExpenseIndex) || null,
        sheet_types: [sheetType]
    };
}

function parseLocationRow(row, sheetType) {
    const globalAvgValue = row.Global_Avg_Cost === 'true' || row.Global_Avg_Cost === true ?
        parseFloat(row.Global_Average) || null : null;

    return {
        location: row.Location_C || null,
        campaign: row.Campaign || null,
        adgroup: row.Adgroup_C || null,
        cost: parseFloat(row.Cost_C) || 0,
        clicks: parseInt(row.Clicks_C) || 0,
        avgcost: parseFloat(row.Avgcost_C) || 0,
        convvalue: parseFloat(row.Convvalue_C) || 0,
        interactions: parseInt(row.Interactions_C) || 0,
        interactionrate: parseFloat(row.Interactionrate_C?.replace('%', '')) || 0,
        ctr: parseFloat(row.CTR_C?.replace('%', '')) || 0,
        conversions: parseFloat(row.Conversions_C) || 0,
        avgcpc: parseFloat(row.AvgCPC_C) || 0,
        global_average: globalAvgValue,
        global_avg_cost: parseFloat(row.Global_Average) || null,
        max_expenseindex: parseFloat(row.Max_ExpenseIndex) || null,
        min_expenseindex: parseFloat(row.Min_ExpenseIndex) || null,
        sheet_types: [sheetType]
    };
}

async function clearTable(tableName) {
    console.log(`Clearing ${tableName} table...`);
    const { error } = await supabase.from(tableName).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) {
        console.error(`Error clearing ${tableName}:`, error);
    } else {
        console.log(`${tableName} cleared successfully`);
    }
}

async function importFolder(type) {
    const config = folderConfig[type];
    const folderPath = config.folder;

    console.log(`\n${'='.repeat(60)}`);
    console.log(`Importing ${type} data from ${folderPath}`);
    console.log('='.repeat(60));

    const files = fs.readdirSync(folderPath).filter(f => f.endsWith('.csv'));
    console.log(`Found ${files.length} CSV files`);

    for (const file of files) {
        const sheetType = getSheetTypeFromFilename(file);
        const filePath = path.join(folderPath, file);

        console.log(`\nProcessing: ${file} -> Sheet Type: ${sheetType}`);

        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
            relax_quotes: true,
            escape: '\\'
        });

        console.log(`  Found ${records.length} rows`);

        let parseFunction;
        if (type === 'Ad') parseFunction = parseAdRow;
        else if (type === 'Campaign') parseFunction = parseCampaignRow;
        else if (type === 'Keyword') parseFunction = parseKeywordRow;
        else if (type === 'Location') parseFunction = parseLocationRow;

        const parsedData = records
            .map(row => parseFunction(row, sheetType))
            .filter(row => row.campaign || row.ad_id || row.keyword || row.location);

        let inserted = 0;
        const batchSize = 1000;
        for (let i = 0; i < parsedData.length; i += batchSize) {
            const batch = parsedData.slice(i, i + batchSize);
            const { error } = await supabase.from(config.table).insert(batch);

            if (error) {
                console.error(`  Error inserting batch:`, error.message);
            } else {
                inserted += batch.length;
                console.log(`  Inserted ${inserted}/${parsedData.length} rows`);
            }
        }
    }
}

async function main() {
    console.log('Starting CSV import from folders...\n');

    await clearTable('ads');
    await importFolder('Ad');

    await clearTable('campaigns');
    await importFolder('Campaign');

    await clearTable('keywords');
    await importFolder('Keyword');

    await clearTable('locations');
    await importFolder('Location');

    console.log('\n' + '='.repeat(60));
    console.log('Import completed!');
    console.log('='.repeat(60));
}

main().catch(console.error);
