import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import { parse } from 'csv-parse/sync';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function aggregateAdDataByCampaign() {
    const csvContent = fs.readFileSync('./data/Ad-Report_Insight.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    console.log('Total Ad records:', records.length);

    const campaignData = {};

    records.forEach(record => {
        const campaign = record.Campaign?.trim();
        if (!campaign) return;

        if (!campaignData[campaign]) {
            campaignData[campaign] = {
                campaign,
                campaign_id: record.Campaign_ID_D || '',
                cost: 0,
                clicks: 0,
                convValue: 0,
                interactions: 0,
                engagements: 0,
                conversions: 0,
                revenue: 0,
                impressions: 0,
                globalAverage: 0,
                count: 0
            };
        }

        const c = campaignData[campaign];
        c.cost += parseFloat(record.Cost_D) || 0;
        c.clicks += parseFloat(record.Clicks_D) || 0;
        c.convValue += parseFloat(record.Conv_value_D) || 0;
        c.interactions += parseFloat(record.Interactions_D) || 0;
        c.engagements += parseFloat(record.Engagements_D) || 0;
        c.conversions += parseFloat(record.Conversions_2_D) || 0;
        c.revenue += parseFloat(record.Revenue_D) || 0;
        c.impressions += parseFloat(record.Impr_D) || 0;

        if (record.Global_Average) {
            const ga = parseFloat(record.Global_Average);
            if (!isNaN(ga)) {
                c.globalAverage += ga;
            }
        }

        c.count++;
    });

    console.log('\nTotal unique campaigns:', Object.keys(campaignData).length);

    const campaigns = Object.values(campaignData).map(c => {
        const avgCost = c.impressions > 0 ? c.cost / c.impressions : 0;
        const ctr = c.impressions > 0 ? (c.clicks / c.impressions) * 100 : 0;
        const interactionRate = c.impressions > 0 ? (c.interactions / c.impressions) * 100 : 0;
        const engagementRate = c.impressions > 0 ? (c.engagements / c.impressions) * 100 : 0;
        const avgCpc = c.clicks > 0 ? c.cost / c.clicks : 0;
        const globalAverage = c.count > 0 ? c.globalAverage / c.count : null;

        return {
            campaign_id: c.campaign_id,
            campaign: c.campaign,
            clicks: c.clicks,
            cost: c.cost,
            avgcost: avgCost,
            convvalue: c.convValue,
            interactions: c.interactions,
            interactionrate: interactionRate,
            engagements: c.engagements,
            engagementrate: engagementRate,
            ctr: ctr,
            conversions: c.conversions,
            revenue: c.revenue,
            avgcpc: avgCpc,
            global_average: globalAverage,
            sheet_types: ['Ad Report Aggregated']
        };
    });

    console.log('Sample campaign data:', campaigns[0]);
    console.log('\nDeleting existing campaigns...');

    const { error: deleteError } = await supabase
        .from('campaigns')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

    if (deleteError) {
        console.error('Error deleting campaigns:', deleteError);
        return;
    }

    console.log('Inserting', campaigns.length, 'campaigns...');

    const { data, error } = await supabase
        .from('campaigns')
        .insert(campaigns);

    if (error) {
        console.error('Error inserting campaigns:', error);
    } else {
        console.log('Successfully updated campaigns with Ad-Report data!');
    }
}

aggregateAdDataByCampaign();
