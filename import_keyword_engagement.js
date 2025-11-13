import fs from 'fs';
import { parse } from 'csv-parse/sync';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function importKeywordEngagement() {
    const files = [
        {
            path: './data/Keyword/AvgEngagement_Highest_GlobalAvg_False.csv',
            sheetType: 'AvgEngagement_Highest_GlobalAvg_False'
        },
        {
            path: './data/Keyword/AvgEngagement_Highest_GlobalAvg_True.csv',
            sheetType: 'AvgEngagement_Highest_GlobalAvg_True'
        }
    ];

    for (const file of files) {
        console.log(`\nProcessing ${file.sheetType}...`);

        const fileContent = fs.readFileSync(file.path, 'utf-8');
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
            relax_quotes: true,
            escape: '\\'
        });

        console.log(`Found ${records.length} records`);

        let imported = 0;
        let updated = 0;
        const batchSize = 100;

        for (let i = 0; i < records.length; i += batchSize) {
            const batch = records.slice(i, i + batchSize);

            for (const record of batch) {
                const keywordId = record.KeywordID_A;
                const campaignId = record.CampaignID_A;

                // Check if keyword exists
                const { data: existing } = await supabase
                    .from('keywords')
                    .select('id, sheet_types')
                    .eq('keyword_id', keywordId)
                    .eq('campaign_id', campaignId)
                    .maybeSingle();

                if (existing) {
                    // Update existing keyword with sheet type
                    const currentSheetTypes = existing.sheet_types || [];
                    if (!currentSheetTypes.includes(file.sheetType)) {
                        const { error } = await supabase
                            .from('keywords')
                            .update({
                                sheet_types: [...currentSheetTypes, file.sheetType]
                            })
                            .eq('id', existing.id);

                        if (error) {
                            console.error(`Error updating keyword ${keywordId}:`, error.message);
                        } else {
                            updated++;
                        }
                    }
                } else {
                    // Insert new keyword
                    const parseValue = (val) => {
                        if (!val || val === '--' || val === '') return null;
                        if (typeof val === 'string' && val.includes('%')) {
                            return parseFloat(val.replace('%', ''));
                        }
                        return parseFloat(val) || null;
                    };

                    const globalAvgEngagement = record.Global_Avg_Engagement_Rate === 'true' ||
                        record.Global_Avg_Engagement_Rate === true;

                    const { error } = await supabase
                        .from('keywords')
                        .insert({
                            keyword_id: keywordId,
                            keyword_name: record.Keyword_A,
                            campaign_id: campaignId,
                            campaign_name: record.Campaign,
                            cost: parseValue(record.Cost_A),
                            avg_cost: parseValue(record.Avgcost_A),
                            conv_value: parseValue(record.Convvalue_A),
                            interactions: parseInt(record.Interactions_A) || 0,
                            interaction_rate: parseValue(record.Interactionrate_A),
                            engagements: parseInt(record.Engagements_A) || 0,
                            engagement_rate: parseValue(record.Engagementrate_A),
                            ctr: parseValue(record.CTR_A),
                            conversions: parseValue(record.Conversions_A),
                            revenue: parseValue(record.Revenue_A) || 0,
                            clicks: parseInt(record.Clicks_A) || 0,
                            global_average: parseValue(record.Global_Average),
                            global_avg_engagement_rate: globalAvgEngagement,
                            sheet_types: [file.sheetType]
                        });

                    if (error) {
                        console.error(`Error inserting keyword ${keywordId}:`, error.message);
                    } else {
                        imported++;
                    }
                }
            }

            console.log(`Processed ${Math.min(i + batchSize, records.length)} / ${records.length}`);
        }

        console.log(`${file.sheetType}: Imported ${imported} new, Updated ${updated} existing`);
    }

    console.log('\nImport completed!');
}

importKeywordEngagement().catch(console.error);
