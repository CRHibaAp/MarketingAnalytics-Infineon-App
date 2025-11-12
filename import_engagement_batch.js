import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { config } from 'dotenv';

config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function parsePercentage(value) {
    if (!value || value === '--') return null;
    const str = String(value).replace('%', '');
    const num = parseFloat(str);
    return isNaN(num) ? null : num;
}

function parseNumeric(value) {
    if (!value || value === '' || value === '--') return null;
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
}

function parseInteger(value) {
    if (!value || value === '' || value === '--') return null;
    const num = parseInt(value);
    return isNaN(num) ? null : num;
}

function parseBoolean(value) {
    if (!value || value === '' || value === '--') return null;
    const str = String(value).toLowerCase();
    return str === 'true';
}

async function batchUpdate(table, idColumn, records, batchSize = 100) {
    let updated = 0;

    for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);

        for (const { id, data } of batch) {
            const { error } = await supabase
                .from(table)
                .update(data)
                .eq(idColumn, id);

            if (!error) updated++;
        }

        console.log(`  Processed ${Math.min(i + batchSize, records.length)}/${records.length}`);
    }

    return updated;
}

async function importCampaignEngagement() {
    console.log('\n=== Importing Campaign Engagement Data ===');
    const updates = [];

    // Page_Engagement_Trend.csv
    const pageEngagementFile = 'data/Campaign/Page_Engagement_Trend.csv';
    const pageEngagementContent = readFileSync(pageEngagementFile, 'utf-8');
    const pageEngagementRecords = parse(pageEngagementContent, { columns: true, skip_empty_lines: true });

    console.log(`Loading ${pageEngagementRecords.length} records from Page_Engagement_Trend.csv`);

    for (const record of pageEngagementRecords) {
        const campaignId = record.CampaignID_B?.trim();
        if (!campaignId) continue;

        updates.push({
            id: campaignId,
            data: {
                engagements: parseInteger(record.Engagements_B),
                max_expenseindex: parseNumeric(record.Max_ExpenseIndex)
            }
        });
    }

    // AvgEngagement_Lower_GlobalAvg_True.csv
    const avgEngagementTrueFile = 'data/Campaign/AvgEngagement_Lower_GlobalAvg_True.csv';
    const avgEngagementTrueContent = readFileSync(avgEngagementTrueFile, 'utf-8');
    const avgEngagementTrueRecords = parse(avgEngagementTrueContent, { columns: true, skip_empty_lines: true });

    console.log(`Loading ${avgEngagementTrueRecords.length} records from AvgEngagement_Lower_GlobalAvg_True.csv`);

    for (const record of avgEngagementTrueRecords) {
        const campaignId = record.CampaignID_B?.trim();
        if (!campaignId) continue;

        updates.push({
            id: campaignId,
            data: {
                engagements: parseInteger(record.Engagements_B),
                engagementrate: parsePercentage(record.Engagementrate_B),
                global_avg_engagement: parseBoolean(record.Global_Avg_Engagement)
            }
        });
    }

    // AvgEngagement_Lower_GlobalAvg_False.csv
    const avgEngagementFalseFile = 'data/Campaign/AvgEngagement_Lower_GlobalAvg_False.csv';
    const avgEngagementFalseContent = readFileSync(avgEngagementFalseFile, 'utf-8');
    const avgEngagementFalseRecords = parse(avgEngagementFalseContent, { columns: true, skip_empty_lines: true });

    console.log(`Loading ${avgEngagementFalseRecords.length} records from AvgEngagement_Lower_GlobalAvg_False.csv`);

    for (const record of avgEngagementFalseRecords) {
        const campaignId = record.CampaignID_B?.trim();
        if (!campaignId) continue;

        updates.push({
            id: campaignId,
            data: {
                engagements: parseInteger(record.Engagements_B),
                engagementrate: parsePercentage(record.Engagementrate_B),
                global_avg_engagement: parseBoolean(record.Global_Avg_Engagement)
            }
        });
    }

    console.log(`\nUpdating ${updates.length} campaign records...`);
    const updated = await batchUpdate('campaigns', 'campaign_id', updates);
    console.log(`✅ Updated ${updated} campaigns`);
}

async function importAdEngagement() {
    console.log('\n=== Importing Ad Engagement Data ===');
    const updates = [];

    // AvgEngagement_Lower_GlobalAvg_True.csv
    const avgEngagementTrueFile = 'data/Ad/AvgEngagement_Lower_GlobalAvg_True.csv';
    const avgEngagementTrueContent = readFileSync(avgEngagementTrueFile, 'utf-8');
    const avgEngagementTrueRecords = parse(avgEngagementTrueContent, { columns: true, skip_empty_lines: true });

    console.log(`Loading ${avgEngagementTrueRecords.length} records from AvgEngagement_Lower_GlobalAvg_True.csv`);

    for (const record of avgEngagementTrueRecords) {
        const adId = record.Ad_ID_D?.trim();
        if (!adId) continue;

        updates.push({
            id: adId,
            data: {
                engagements: parseInteger(record.Engagements_D),
                engagement_rate: parsePercentage(record.Engagement_rate_D),
                global_avg_engagements: parseBoolean(record.Global_Avg_Engagements)
            }
        });
    }

    // AvgEngagement_Lower_GlobalAvg_False.csv
    const avgEngagementFalseFile = 'data/Ad/AvgEngagement_Lower_GlobalAvg_False.csv';
    const avgEngagementFalseContent = readFileSync(avgEngagementFalseFile, 'utf-8');
    const avgEngagementFalseRecords = parse(avgEngagementFalseContent, { columns: true, skip_empty_lines: true });

    console.log(`Loading ${avgEngagementFalseRecords.length} records from AvgEngagement_Lower_GlobalAvg_False.csv`);

    for (const record of avgEngagementFalseRecords) {
        const adId = record.Ad_ID_D?.trim();
        if (!adId) continue;

        updates.push({
            id: adId,
            data: {
                engagements: parseInteger(record.Engagements_D),
                engagement_rate: parsePercentage(record.Engagement_rate_D),
                global_avg_engagements: parseBoolean(record.Global_Avg_Engagements)
            }
        });
    }

    console.log(`\nUpdating ${updates.length} ad records...`);
    const updated = await batchUpdate('ads', 'ad_id', updates);
    console.log(`✅ Updated ${updated} ads`);
}

async function importKeywordEngagement() {
    console.log('\n=== Importing Keyword Engagement Data ===');
    const updates = [];

    // AvgEngagement_Highest_GlobalAvg_True.csv
    const avgEngagementTrueFile = 'data/Keyword/AvgEngagement_Highest_GlobalAvg_True.csv';
    const avgEngagementTrueContent = readFileSync(avgEngagementTrueFile, 'utf-8');
    const avgEngagementTrueRecords = parse(avgEngagementTrueContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        escape: '"'
    });

    console.log(`Loading ${avgEngagementTrueRecords.length} records from AvgEngagement_Highest_GlobalAvg_True.csv`);

    for (const record of avgEngagementTrueRecords) {
        const keywordId = record.KeywordID_A?.trim();
        if (!keywordId) continue;

        updates.push({
            id: keywordId,
            data: {
                engagements: parseInteger(record.Engagements_A),
                engagementrate: parsePercentage(record.Engagementrate_A),
                global_avg_engagement_rate: parseBoolean(record.Global_Avg_Engagement_Rate)
            }
        });
    }

    // AvgEngagement_Highest_GlobalAvg_False.csv
    const avgEngagementFalseFile = 'data/Keyword/AvgEngagement_Highest_GlobalAvg_False.csv';
    const avgEngagementFalseContent = readFileSync(avgEngagementFalseFile, 'utf-8');
    const avgEngagementFalseRecords = parse(avgEngagementFalseContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        escape: '"'
    });

    console.log(`Loading ${avgEngagementFalseRecords.length} records from AvgEngagement_Highest_GlobalAvg_False.csv`);

    for (const record of avgEngagementFalseRecords) {
        const keywordId = record.KeywordID_A?.trim();
        if (!keywordId) continue;

        updates.push({
            id: keywordId,
            data: {
                engagements: parseInteger(record.Engagements_A),
                engagementrate: parsePercentage(record.Engagementrate_A),
                global_avg_engagement_rate: parseBoolean(record.Global_Avg_Engagement_Rate)
            }
        });
    }

    console.log(`\nUpdating ${updates.length} keyword records...`);
    const updated = await batchUpdate('keywords', 'keyword_id', updates);
    console.log(`✅ Updated ${updated} keywords`);
}

async function main() {
    try {
        await importCampaignEngagement();
        await importAdEngagement();
        await importKeywordEngagement();
        console.log('\n✅ All engagement data imported successfully!');
    } catch (error) {
        console.error('Error importing engagement data:', error);
        process.exit(1);
    }
}

main();
