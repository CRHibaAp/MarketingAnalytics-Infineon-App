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
    if (!value || value === '--' || value === '') return 0;
    return parseFloat(String(value).replace('%', ''));
}

function parseNumber(value) {
    if (!value || value === '--' || value === '') return 0;
    try {
        return parseFloat(String(value).replace(/,/g, ''));
    } catch {
        return 0;
    }
}

async function importCampaigns() {
    console.log('Clearing existing campaigns...');
    await supabase.from('campaigns').delete().neq('id', '00000000-0000-0000-0000-000000000000');

    console.log('Loading campaigns from Higher_Expense_Trend_Than500.csv...');
    const campaignsDict = {};

    const higherExpenseData = fs.readFileSync('data/Campaign/Higher_Expense_Trend_Than500.csv', 'utf-8');
    const higherExpenseRecords = parse(higherExpenseData, { columns: true, skip_empty_lines: true });

    for (const row of higherExpenseRecords) {
        const campaignName = (row.Campaign || '').trim();
        if (!campaignName) continue;

        campaignsDict[campaignName] = {
            campaign: campaignName,
            campaign_id: row.CampaignID_B || '',
            clicks: parseInt(parseNumber(row.Clicks_B || '0')),
            cost: parseNumber(row.Cost_B || '0'),
            avgcost: parseNumber(row.Avgcost_B || '0'),
            convvalue: parseNumber(row.Convvalue_B || '0'),
            interactions: parseInt(parseNumber(row.Interactions_B || '0')),
            interactionrate: parsePercentage(row.Interactionrate_B || '0'),
            engagements: parseInt(parseNumber(row.Engagements_B || '0')),
            engagementrate: parsePercentage(row.Engagementrate_B || '0'),
            ctr: parsePercentage(row.CTR_B || '0'),
            conversions: parseNumber(row.Conversions_B || '0'),
            revenue: parseNumber(row.Revenue_B || '0'),
            avgcpc: parseNumber(row.AvgCPC_B || '0'),
            roas: 0
        };
    }

    console.log(`Loaded ${Object.keys(campaignsDict).length} campaigns`);

    console.log('Merging ROAS data...');
    const roasData = fs.readFileSync('data/Campaign/ROAS.csv', 'utf-8');
    const roasRecords = parse(roasData, { columns: true, skip_empty_lines: true });

    for (const row of roasRecords) {
        const campaignName = (row.Campaign || '').trim();
        if (campaignName && campaignsDict[campaignName]) {
            campaignsDict[campaignName].roas = parseNumber(row.ROAS || '0');
        }
    }

    console.log('Inserting campaigns into database...');
    const campaigns = Object.values(campaignsDict);
    const batchSize = 100;

    for (let i = 0; i < campaigns.length; i += batchSize) {
        const batch = campaigns.slice(i, i + batchSize);
        await supabase.from('campaigns').insert(batch);
        console.log(`Inserted ${i + batch.length} campaigns...`);
    }

    console.log(`\nTotal campaigns imported: ${campaigns.length}`);

    const { data } = await supabase.from('campaigns').select('*');
    const totalClicks = data.reduce((sum, c) => sum + (c.clicks || 0), 0);
    const totalCost = data.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);
    const totalConversions = data.reduce((sum, c) => sum + (parseFloat(c.conversions) || 0), 0);
    const avgCtr = data.reduce((sum, c) => sum + (parseFloat(c.ctr) || 0), 0) / data.length;

    console.log(`\nCampaign Statistics:`);
    console.log(`Total Campaigns: ${data.length}`);
    console.log(`Total Clicks: ${totalClicks.toLocaleString()}`);
    console.log(`Total Cost: €${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
    console.log(`Total Conversions: ${totalConversions.toFixed(2)}`);
    console.log(`Average CTR: ${avgCtr.toFixed(2)}%`);
}

importCampaigns().catch(console.error);
