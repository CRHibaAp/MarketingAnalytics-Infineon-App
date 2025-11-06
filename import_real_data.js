import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import 'dotenv/config';

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function parsePercentage(value) {
    if (!value || value === '') return null;
    const cleaned = value.toString().replace('%', '');
    return parseFloat(cleaned);
}

function parseNumber(value) {
    if (!value || value === '' || value === '--') return null;
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
}

async function importCampaigns() {
    console.log('\n=== Importing Campaign Data (Sheet Type B) ===');
    const csvContent = fs.readFileSync('./data/Campaign-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true
    });

    console.log(`Found ${records.length} campaign records`);

    const campaigns = records.map(row => ({
        campaign_id: row.CampaignID_B || null,
        campaign_name: row.Campaign || null,
        clicks: parseNumber(row.Clicks_B),
        cost: parseNumber(row.Cost_B),
        avg_cost: parseNumber(row.Avgcost_B),
        engagements: parseNumber(row.Engagements_B),
        ctr: parsePercentage(row.CTR_B),
        expense_index: parseNumber(row.Max_ExpenseIndex),
        sheet_type: 'B'
    })).filter(c => c.campaign_name);

    console.log(`Prepared ${campaigns.length} valid campaigns`);

    const batchSize = 100;
    for (let i = 0; i < campaigns.length; i += batchSize) {
        const batch = campaigns.slice(i, i + batchSize);
        const { error } = await supabase
            .from('campaigns')
            .insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            console.log(`Inserted batch ${i / batchSize + 1}/${Math.ceil(campaigns.length / batchSize)}`);
        }
    }
}

async function importAds() {
    console.log('\n=== Importing Ad Data (Sheet Type D) ===');
    const csvContent = fs.readFileSync('./data/Ad-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true
    });

    console.log(`Found ${records.length} ad records`);

    const ads = records.map(row => ({
        campaign_id: row.Campaign_ID_D || null,
        campaign_name: row.Campaign || null,
        ad_id: row.Ad_ID_D || null,
        ad_name: row.Ad_name_D || null,
        ad_group_id: row.Ad_group_ID_D || null,
        ad_group: row.Ad_group_D || null,
        cost: parseNumber(row.Cost_D),
        avg_cost: parseNumber(row.Avg_cost_D),
        conv_value: parseNumber(row.Conv_value_D),
        interactions: parseNumber(row.Interactions_D),
        interaction_rate: parsePercentage(row.Interaction_rate_D),
        engagements: parseNumber(row.Engagements_D),
        engagement_rate: parsePercentage(row.Engagement_rate_D),
        ctr: parsePercentage(row.CTR_D),
        conversions: parseNumber(row.Conversions_2_D),
        revenue: parseNumber(row.Revenue_D),
        impressions: parseNumber(row.Impr_D),
        clicks: parseNumber(row.Clicks_D),
        final_url: row.Final_URL_D || null,
        global_avg_cost: parseNumber(row.Global_Average),
        global_avg_engagements: row.Global_Avg_Engagements === 'TRUE' ? 1 : 0,
        sheet_type: 'D'
    })).filter(a => a.campaign_name);

    console.log(`Prepared ${ads.length} valid ads`);

    const batchSize = 100;
    for (let i = 0; i < ads.length; i += batchSize) {
        const batch = ads.slice(i, i + batchSize);
        const { error } = await supabase
            .from('ads')
            .insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            console.log(`Inserted batch ${i / batchSize + 1}/${Math.ceil(ads.length / batchSize)}`);
        }
    }
}

async function importLocations() {
    console.log('\n=== Importing Location Data (Sheet Type C) ===');
    const csvContent = fs.readFileSync('./data/Location-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true
    });

    console.log(`Found ${records.length} location records`);

    const locations = records.map(row => ({
        location: row.Location_C || null,
        campaign_name: row.Campaign || null,
        adgroup: row.Adgroup_C || null,
        cost: parseNumber(row.Cost_C),
        clicks: parseNumber(row.Clicks_C),
        avg_cost: parseNumber(row.Avgcost_C),
        conv_value: parseNumber(row.Convvalue_C),
        interactions: parseNumber(row.Interactions_C),
        interaction_rate: parsePercentage(row.Interactionrate_C),
        ctr: parsePercentage(row.CTR_C),
        conversions: parseNumber(row.Conversions_C),
        avg_cpc: parseNumber(row.AvgCPC_C),
        expense_index: parseNumber(row.Min_ExpenseIndex),
        sheet_type: 'C'
    })).filter(l => l.location && l.campaign_name);

    console.log(`Prepared ${locations.length} valid locations`);

    const batchSize = 100;
    for (let i = 0; i < locations.length; i += batchSize) {
        const batch = locations.slice(i, i + batchSize);
        const { error } = await supabase
            .from('locations')
            .insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            console.log(`Inserted batch ${i / batchSize + 1}/${Math.ceil(locations.length / batchSize)}`);
        }
    }
}

async function importKeywords() {
    console.log('\n=== Importing Keyword Data (Sheet Type C) ===');
    const csvContent = fs.readFileSync('./data/Keyword-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true
    });

    console.log(`Found ${records.length} keyword records`);

    const keywords = records.map(row => ({
        location: row.Location_C || null,
        campaign_name: row.Campaign || null,
        adgroup: row.Adgroup_C || null,
        cost: parseNumber(row.Cost_C),
        clicks: parseNumber(row.Clicks_C),
        avg_cost: parseNumber(row.Avgcost_C),
        conv_value: parseNumber(row.Convvalue_C),
        interactions: parseNumber(row.Interactions_C),
        interaction_rate: parsePercentage(row.Interactionrate_C),
        ctr: parsePercentage(row.CTR_C),
        conversions: parseNumber(row.Conversions_C),
        sheet_type: 'C'
    })).filter(k => k.location && k.campaign_name);

    console.log(`Prepared ${keywords.length} valid keywords`);

    const batchSize = 100;
    for (let i = 0; i < keywords.length; i += batchSize) {
        const batch = keywords.slice(i, i + batchSize);
        const { error } = await supabase
            .from('keywords')
            .insert(batch);

        if (error) {
            console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        } else {
            console.log(`Inserted batch ${i / batchSize + 1}/${Math.ceil(keywords.length / batchSize)}`);
        }
    }
}

async function clearExistingData() {
    console.log('\n=== Clearing existing data ===');

    await supabase.from('keywords').delete().neq('id', 0);
    await supabase.from('locations').delete().neq('id', 0);
    await supabase.from('ads').delete().neq('id', 0);
    await supabase.from('campaigns').delete().neq('id', 0);

    console.log('Cleared all existing data');
}

async function main() {
    try {
        await clearExistingData();
        await importCampaigns();
        await importAds();
        await importLocations();
        await importKeywords();

        console.log('\n=== Import Complete ===');
        process.exit(0);
    } catch (error) {
        console.error('Import failed:', error);
        process.exit(1);
    }
}

main();
