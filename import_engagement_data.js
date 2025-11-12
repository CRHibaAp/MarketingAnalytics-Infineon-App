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

async function importCampaignEngagement() {
    console.log('\n=== Importing Campaign Engagement Data ===');

    // Page_Engagement_Trend.csv
    const pageEngagementFile = 'data/Campaign/Page_Engagement_Trend.csv';
    const pageEngagementContent = readFileSync(pageEngagementFile, 'utf-8');
    const pageEngagementRecords = parse(pageEngagementContent, { columns: true, skip_empty_lines: true });

    console.log(`\nProcessing ${pageEngagementRecords.length} records from Page_Engagement_Trend.csv`);

    for (const record of pageEngagementRecords) {
        const campaignId = record.CampaignID_B?.trim();
        if (!campaignId) continue;

        const updateData = {
            engagements: parseInteger(record.Engagements_B),
            max_expenseindex: parseNumeric(record.Max_ExpenseIndex)
        };

        const { error } = await supabase
            .from('campaigns')
            .update(updateData)
            .eq('campaign_id', campaignId);

        if (error) {
            console.error(`Error updating campaign ${campaignId}:`, error.message);
        }
    }

    // AvgEngagement_Lower_GlobalAvg_True.csv
    const avgEngagementTrueFile = 'data/Campaign/AvgEngagement_Lower_GlobalAvg_True.csv';
    const avgEngagementTrueContent = readFileSync(avgEngagementTrueFile, 'utf-8');
    const avgEngagementTrueRecords = parse(avgEngagementTrueContent, { columns: true, skip_empty_lines: true });

    console.log(`\nProcessing ${avgEngagementTrueRecords.length} records from AvgEngagement_Lower_GlobalAvg_True.csv`);

    for (const record of avgEngagementTrueRecords) {
        const campaignId = record.CampaignID_B?.trim();
        if (!campaignId) continue;

        const updateData = {
            engagements: parseInteger(record.Engagements_B),
            engagementrate: parsePercentage(record.Engagementrate_B),
            global_avg_engagement: parseBoolean(record.Global_Avg_Engagement)
        };

        const { error } = await supabase
            .from('campaigns')
            .update(updateData)
            .eq('campaign_id', campaignId);

        if (error) {
            console.error(`Error updating campaign ${campaignId}:`, error.message);
        }
    }

    // AvgEngagement_Lower_GlobalAvg_False.csv
    const avgEngagementFalseFile = 'data/Campaign/AvgEngagement_Lower_GlobalAvg_False.csv';
    const avgEngagementFalseContent = readFileSync(avgEngagementFalseFile, 'utf-8');
    const avgEngagementFalseRecords = parse(avgEngagementFalseContent, { columns: true, skip_empty_lines: true });

    console.log(`\nProcessing ${avgEngagementFalseRecords.length} records from AvgEngagement_Lower_GlobalAvg_False.csv`);

    for (const record of avgEngagementFalseRecords) {
        const campaignId = record.CampaignID_B?.trim();
        if (!campaignId) continue;

        const updateData = {
            engagements: parseInteger(record.Engagements_B),
            engagementrate: parsePercentage(record.Engagementrate_B),
            global_avg_engagement: parseBoolean(record.Global_Avg_Engagement)
        };

        const { error } = await supabase
            .from('campaigns')
            .update(updateData)
            .eq('campaign_id', campaignId);

        if (error) {
            console.error(`Error updating campaign ${campaignId}:`, error.message);
        }
    }

    console.log('Campaign engagement data import completed');
}

async function importAdEngagement() {
    console.log('\n=== Importing Ad Engagement Data ===');

    // AvgEngagement_Lower_GlobalAvg_True.csv
    const avgEngagementTrueFile = 'data/Ad/AvgEngagement_Lower_GlobalAvg_True.csv';
    const avgEngagementTrueContent = readFileSync(avgEngagementTrueFile, 'utf-8');
    const avgEngagementTrueRecords = parse(avgEngagementTrueContent, { columns: true, skip_empty_lines: true });

    console.log(`\nProcessing ${avgEngagementTrueRecords.length} records from AvgEngagement_Lower_GlobalAvg_True.csv`);

    for (const record of avgEngagementTrueRecords) {
        const adId = record.Ad_ID_D?.trim();
        if (!adId) continue;

        const updateData = {
            engagements: parseInteger(record.Engagements_D),
            engagement_rate: parsePercentage(record.Engagement_rate_D),
            global_avg_engagements: parseBoolean(record.Global_Avg_Engagements)
        };

        const { error } = await supabase
            .from('ads')
            .update(updateData)
            .eq('ad_id', adId);

        if (error) {
            console.error(`Error updating ad ${adId}:`, error.message);
        }
    }

    // AvgEngagement_Lower_GlobalAvg_False.csv
    const avgEngagementFalseFile = 'data/Ad/AvgEngagement_Lower_GlobalAvg_False.csv';
    const avgEngagementFalseContent = readFileSync(avgEngagementFalseFile, 'utf-8');
    const avgEngagementFalseRecords = parse(avgEngagementFalseContent, { columns: true, skip_empty_lines: true });

    console.log(`\nProcessing ${avgEngagementFalseRecords.length} records from AvgEngagement_Lower_GlobalAvg_False.csv`);

    for (const record of avgEngagementFalseRecords) {
        const adId = record.Ad_ID_D?.trim();
        if (!adId) continue;

        const updateData = {
            engagements: parseInteger(record.Engagements_D),
            engagement_rate: parsePercentage(record.Engagement_rate_D),
            global_avg_engagements: parseBoolean(record.Global_Avg_Engagements)
        };

        const { error } = await supabase
            .from('ads')
            .update(updateData)
            .eq('ad_id', adId);

        if (error) {
            console.error(`Error updating ad ${adId}:`, error.message);
        }
    }

    console.log('Ad engagement data import completed');
}

async function importKeywordEngagement() {
    console.log('\n=== Importing Keyword Engagement Data ===');

    // AvgEngagement_Highest_GlobalAvg_True.csv
    const avgEngagementTrueFile = 'data/Keyword/AvgEngagement_Highest_GlobalAvg_True.csv';
    const avgEngagementTrueContent = readFileSync(avgEngagementTrueFile, 'utf-8');
    const avgEngagementTrueRecords = parse(avgEngagementTrueContent, {
        columns: true,
        skip_empty_lines: true,
        relax_quotes: true,
        escape: '"'
    });

    console.log(`\nProcessing ${avgEngagementTrueRecords.length} records from AvgEngagement_Highest_GlobalAvg_True.csv`);

    for (const record of avgEngagementTrueRecords) {
        const keywordId = record.KeywordID_A?.trim();
        if (!keywordId) continue;

        const updateData = {
            engagements: parseInteger(record.Engagements_A),
            engagementrate: parsePercentage(record.Engagementrate_A),
            global_avg_engagement_rate: parseBoolean(record.Global_Avg_Engagement_Rate)
        };

        const { error } = await supabase
            .from('keywords')
            .update(updateData)
            .eq('keyword_id', keywordId);

        if (error) {
            console.error(`Error updating keyword ${keywordId}:`, error.message);
        }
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

    console.log(`\nProcessing ${avgEngagementFalseRecords.length} records from AvgEngagement_Highest_GlobalAvg_False.csv`);

    for (const record of avgEngagementFalseRecords) {
        const keywordId = record.KeywordID_A?.trim();
        if (!keywordId) continue;

        const updateData = {
            engagements: parseInteger(record.Engagements_A),
            engagementrate: parsePercentage(record.Engagementrate_A),
            global_avg_engagement_rate: parseBoolean(record.Global_Avg_Engagement_Rate)
        };

        const { error } = await supabase
            .from('keywords')
            .update(updateData)
            .eq('keyword_id', keywordId);

        if (error) {
            console.error(`Error updating keyword ${keywordId}:`, error.message);
        }
    }

    console.log('Keyword engagement data import completed');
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
