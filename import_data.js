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

async function importLocations() {
    console.log('Importing location data...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Location-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;

    for (const row of records) {
        if (!row.Campaign) continue;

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
            expense_index: parseNumber(row.Min_ExpenseIndex)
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

async function importAds() {
    console.log('Importing ad data...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Ad-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;

    for (const row of records) {
        if (!row.Campaign) continue;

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
            final_url: row.Final_URL_D || ''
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
    console.log('Importing campaign data...');
    const fileContent = fs.readFileSync(path.join(__dirname, 'data/Campaign-Report_Insight.csv'), 'utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });

    let batch = [];
    let count = 0;

    for (const row of records) {
        if (!row.Campaign) continue;

        batch.push({
            campaign_id: row.CampaignID_B || '',
            campaign_name: row.Campaign || '',
            clicks: parseInt(parseNumber(row.Clicks_B)),
            cost: parseNumber(row.Cost_B),
            avg_cost: parseNumber(row.Avgcost_B),
            engagements: parseInt(parseNumber(row.Engagements_B)),
            ctr: parsePercentage(row.CTR_B),
            expense_index: parseNumber(row.Max_ExpenseIndex)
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
    console.log('Starting data import...');
    console.log('='.repeat(50));

    await importCampaigns();
    console.log();
    await importLocations();
    console.log();
    await importAds();

    console.log();
    console.log('='.repeat(50));
    console.log('Data import completed!');
}

main().catch(console.error);
