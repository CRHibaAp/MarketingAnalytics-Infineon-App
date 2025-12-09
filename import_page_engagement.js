import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function importPageEngagementData() {
    try {
        const csvContent = readFileSync('./data/Campaign/Page_Engagement_Trend.csv', 'utf-8');

        const records = parse(csvContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });

        console.log(`Found ${records.length} records to process`);

        let processed = 0;
        let updated = 0;
        let inserted = 0;
        let skipped = 0;

        for (const record of records) {
            if (!record.Campaign || record.Campaign.trim() === '') {
                skipped++;
                continue;
            }

            const campaignData = {
                campaign_id: record.CampaignID_B && record.CampaignID_B.trim() !== '' ? record.CampaignID_B : null,
                campaign: record.Campaign,
                clicks: record.Clicks_B && record.Clicks_B.trim() !== '' ? parseInt(record.Clicks_B) : null,
                cost: record.Cost_B && record.Cost_B.trim() !== '' ? parseFloat(record.Cost_B) : null,
                avgcost: record.Avgcost_B && record.Avgcost_B.trim() !== '' ? parseFloat(record.Avgcost_B) : null,
                engagements: record.Engagements_B && record.Engagements_B.trim() !== '' ? parseInt(record.Engagements_B) : null,
                ctr: record.CTR_B && record.CTR_B.trim() !== '' ? parseFloat(record.CTR_B.replace('%', '')) / 100 : null,
                max_expenseindex: record.Max_ExpenseIndex && record.Max_ExpenseIndex.trim() !== '' ? parseFloat(record.Max_ExpenseIndex) : null,
                sheet_types: ['Page_Engagement_Trend']
            };

            const { data: existing } = await supabase
                .from('campaigns')
                .select('*')
                .eq('campaign', campaignData.campaign)
                .maybeSingle();

            if (existing) {
                const existingSheetTypes = existing.sheet_types || [];
                if (!existingSheetTypes.includes('Page_Engagement_Trend')) {
                    existingSheetTypes.push('Page_Engagement_Trend');
                }

                const updateData = {
                    clicks: campaignData.clicks ?? existing.clicks,
                    cost: campaignData.cost ?? existing.cost,
                    avgcost: campaignData.avgcost ?? existing.avgcost,
                    engagements: campaignData.engagements ?? existing.engagements,
                    ctr: campaignData.ctr ?? existing.ctr,
                    max_expenseindex: campaignData.max_expenseindex ?? existing.max_expenseindex,
                    sheet_types: existingSheetTypes
                };

                if (campaignData.campaign_id) {
                    updateData.campaign_id = campaignData.campaign_id;
                }

                const { error } = await supabase
                    .from('campaigns')
                    .update(updateData)
                    .eq('campaign', campaignData.campaign);

                if (error) {
                    console.error(`Error updating campaign ${campaignData.campaign}:`, error);
                } else {
                    updated++;
                }
            } else {
                const { error } = await supabase
                    .from('campaigns')
                    .insert([campaignData]);

                if (error) {
                    console.error(`Error inserting campaign ${campaignData.campaign}:`, error);
                } else {
                    inserted++;
                }
            }

            processed++;
            if (processed % 10 === 0) {
                console.log(`Progress: ${processed}/${records.length} (Updated: ${updated}, Inserted: ${inserted}, Skipped: ${skipped})`);
            }
        }

        console.log('\nImport complete!');
        console.log(`Total processed: ${processed}`);
        console.log(`Updated: ${updated}`);
        console.log(`Inserted: ${inserted}`);
        console.log(`Skipped: ${skipped}`);
    } catch (error) {
        console.error('Error importing data:', error);
    }
}

importPageEngagementData();
