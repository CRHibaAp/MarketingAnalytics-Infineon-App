import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function parseNumeric(value) {
    if (!value || value === '' || value === '--') return null;
    const num = parseFloat(value.toString().replace(/[,%]/g, ''));
    return isNaN(num) ? null : num;
}

function parseInteger(value) {
    if (!value || value === '' || value === '--') return null;
    const num = parseInt(value.toString().replace(/,/g, ''));
    return isNaN(num) ? null : num;
}

function parsePercentage(value) {
    if (!value || value === '' || value === '--') return null;
    const num = parseFloat(value.toString().replace(/%/g, ''));
    return isNaN(num) ? null : num / 100;
}

async function importAds() {
    console.log('Importing Ad data...');
    const csvContent = readFileSync('Ad-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const ads = records
        .filter(row => row.Campaign && row.Campaign.trim() !== '')
        .map(row => ({
            campaign_id: row.Campaign_ID_D || null,
            campaign: row.Campaign,
            ad_id: row.Ad_ID_D || null,
            ad_name: row.Ad_name_D || null,
            ad_group_id: row.Ad_group_ID_D || null,
            ad_group: row.Ad_group_D || null,
            cost: parseNumeric(row.Cost_D),
            avg_cost: parseNumeric(row.Avg_cost_D),
            conv_value: parseNumeric(row.Conv_value_D),
            interactions: parseInteger(row.Interactions_D),
            interaction_rate: parsePercentage(row.Interaction_rate_D),
            engagements: parseInteger(row.Engagements_D),
            engagement_rate: parsePercentage(row.Engagement_rate_D),
            ctr: parsePercentage(row.CTR_D),
            conversions: parseNumeric(row.Conversions_2_D),
            conversions_by_conv_time: parseNumeric(row.Conversions_by_conv_time_D),
            revenue: parseNumeric(row.Revenue_D),
            impressions: parseInteger(row.Impr_D),
            clicks: parseInteger(row.Clicks_D),
            final_url: row.Final_URL_D || null,
            global_average: parseNumeric(row.Global_Average),
            global_avg_engagements: row.Global_Avg_Engagements === 'TRUE' ? 1 : 0,
            sheet_types: ['ad_report']
        }));

    const batchSize = 500;
    for (let i = 0; i < ads.length; i += batchSize) {
        const batch = ads.slice(i, i + batchSize);
        const { error } = await supabase.from('ads').insert(batch);

        if (error) {
            console.error(`Error importing ads batch ${i / batchSize + 1}:`, error);
        } else {
            console.log(`Imported ads batch ${i / batchSize + 1} (${batch.length} records)`);
        }
    }

    console.log(`Successfully imported ${ads.length} ads total`);
}

async function importCampaigns() {
    console.log('Importing Campaign data...');
    const csvContent = readFileSync('Campaign-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const campaigns = records
        .filter(row => row.Campaign && row.Campaign.trim() !== '')
        .map(row => ({
            campaign_id: row.CampaignID_B || null,
            campaign: row.Campaign,
            clicks: parseInteger(row.Clicks_B),
            cost: parseNumeric(row.Cost_B),
            avgcost: parseNumeric(row.Avgcost_B),
            engagements: parseInteger(row.Engagements_B),
            ctr: parsePercentage(row.CTR_B),
            max_expenseindex: parseNumeric(row.Max_ExpenseIndex),
            sheet_types: ['campaign_report']
        }));

    const { data, error } = await supabase.from('campaigns').insert(campaigns);

    if (error) {
        console.error('Error importing campaigns:', error);
    } else {
        console.log(`Successfully imported ${campaigns.length} campaigns`);
    }
}

async function importLocations() {
    console.log('Importing Location data...');
    const csvContent = readFileSync('Location-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const locations = records
        .filter(row => row.Location_C && row.Location_C.trim() !== '')
        .map(row => ({
            location: row.Location_C,
            campaign: row.Campaign || null,
            adgroup: row.Adgroup_C || null,
            cost: parseNumeric(row.Cost_C),
            clicks: parseInteger(row.Clicks_C),
            avgcost: parseNumeric(row.Avgcost_C),
            convvalue: parseNumeric(row.Convvalue_C),
            interactions: parseInteger(row.Interactions_C),
            interactionrate: parsePercentage(row.Interactionrate_C),
            ctr: parsePercentage(row.CTR_C),
            conversions: parseNumeric(row.Conversions_C),
            avgcpc: parseNumeric(row.AvgCPC_C),
            min_expenseindex: parseNumeric(row.Min_ExpenseIndex),
            sheet_types: ['location_report']
        }));

    const batchSize = 1000;
    for (let i = 0; i < locations.length; i += batchSize) {
        const batch = locations.slice(i, i + batchSize);
        const { error } = await supabase.from('locations').insert(batch);

        if (error) {
            console.error(`Error importing locations batch ${i / batchSize + 1}:`, error);
        } else {
            console.log(`Imported locations batch ${i / batchSize + 1} (${batch.length} records)`);
        }
    }

    console.log(`Successfully imported ${locations.length} locations total`);
}

async function importKeywords() {
    console.log('Importing Keyword data...');
    const csvContent = readFileSync('Keyword-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const keywords = records
        .filter(row => row.Location_C && row.Location_C.trim() !== '')
        .map(row => ({
            location: row.Location_C,
            campaign: row.Campaign || null,
            adgroup: row.Adgroup_C || null,
            cost: parseNumeric(row.Cost_C),
            avgcost: parseNumeric(row.Avgcost_C),
            convvalue: parseNumeric(row.Convvalue_C),
            interactions: parseInteger(row.Interactions_C),
            interactionrate: parsePercentage(row.Interactionrate_C),
            ctr: parsePercentage(row.CTR_C),
            conversions: parseNumeric(row.Conversions_C),
            clicks: parseInteger(row.Clicks_C),
            avgcpc: parseNumeric(row.AvgCPC_C),
            min_expenseindex: parseNumeric(row.Min_ExpenseIndex),
            sheet_types: ['keyword_report']
        }));

    const batchSize = 1000;
    for (let i = 0; i < keywords.length; i += batchSize) {
        const batch = keywords.slice(i, i + batchSize);
        const { error } = await supabase.from('keywords').insert(batch);

        if (error) {
            console.error(`Error importing keywords batch ${i / batchSize + 1}:`, error);
        } else {
            console.log(`Imported keywords batch ${i / batchSize + 1} (${batch.length} records)`);
        }
    }

    console.log(`Successfully imported ${keywords.length} keywords total`);
}

async function main() {
    console.log('Starting data import...');

    await importAds();
    await importCampaigns();
    await importLocations();
    await importKeywords();

    console.log('Data import complete!');
}

main().catch(console.error);
