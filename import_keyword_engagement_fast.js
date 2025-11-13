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

        // Get all existing keywords
        const { data: allKeywords } = await supabase
            .from('keywords')
            .select('id, keyword_id, campaign_id, sheet_types');

        const keywordMap = new Map();
        if (allKeywords) {
            allKeywords.forEach(kw => {
                const key = `${kw.keyword_id}_${kw.campaign_id}`;
                keywordMap.set(key, kw);
            });
        }

        console.log(`Found ${keywordMap.size} existing keywords in database`);

        const toInsert = [];
        const toUpdate = [];

        for (const record of records) {
            const keywordId = record.KeywordID_A;
            const campaignId = record.CampaignID_A;
            const key = `${keywordId}_${campaignId}`;

            const existing = keywordMap.get(key);

            if (existing) {
                // Update existing keyword with sheet type
                const currentSheetTypes = existing.sheet_types || [];
                if (!currentSheetTypes.includes(file.sheetType)) {
                    toUpdate.push({
                        id: existing.id,
                        sheet_types: [...currentSheetTypes, file.sheetType]
                    });
                }
            } else {
                // Prepare for insert
                const parseValue = (val) => {
                    if (!val || val === '--' || val === '') return null;
                    if (typeof val === 'string' && val.includes('%')) {
                        return parseFloat(val.replace('%', ''));
                    }
                    return parseFloat(val) || null;
                };

                const globalAvgEngagement = record.Global_Avg_Engagement_Rate === 'true' ||
                    record.Global_Avg_Engagement_Rate === true;

                toInsert.push({
                    keyword_id: keywordId,
                    keyword: record.Keyword_A,
                    campaign_id: campaignId,
                    campaign: record.Campaign,
                    cost: parseValue(record.Cost_A),
                    avgcost: parseValue(record.Avgcost_A),
                    convvalue: parseValue(record.Convvalue_A),
                    interactions: parseInt(record.Interactions_A) || 0,
                    interactionrate: parseValue(record.Interactionrate_A),
                    engagements: parseInt(record.Engagements_A) || 0,
                    engagementrate: parseValue(record.Engagementrate_A),
                    ctr: parseValue(record.CTR_A),
                    conversions: parseValue(record.Conversions_A),
                    revenue: parseValue(record.Revenue_A) || 0,
                    clicks: parseInt(record.Clicks_A) || 0,
                    global_average: parseValue(record.Global_Average),
                    global_avg_engagement_rate: globalAvgEngagement,
                    sheet_types: [file.sheetType]
                });
            }
        }

        console.log(`Prepared ${toInsert.length} inserts, ${toUpdate.length} updates`);

        // Batch insert
        if (toInsert.length > 0) {
            const batchSize = 500;
            for (let i = 0; i < toInsert.length; i += batchSize) {
                const batch = toInsert.slice(i, i + batchSize);
                const { error } = await supabase
                    .from('keywords')
                    .insert(batch);

                if (error) {
                    console.error(`Error inserting batch at ${i}:`, error.message);
                } else {
                    console.log(`Inserted ${i + batch.length} / ${toInsert.length}`);
                }
            }
        }

        // Batch update
        if (toUpdate.length > 0) {
            for (const item of toUpdate) {
                await supabase
                    .from('keywords')
                    .update({ sheet_types: item.sheet_types })
                    .eq('id', item.id);
            }
            console.log(`Updated ${toUpdate.length} keywords`);
        }

        console.log(`${file.sheetType}: Completed!`);
    }

    console.log('\nImport completed!');
}

importKeywordEngagement().catch(console.error);
