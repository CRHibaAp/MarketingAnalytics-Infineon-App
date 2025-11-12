import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

const BATCH_SIZE = 100;

function parsePercentage(value) {
    if (!value || value === '') return null;
    const num = parseFloat(value.toString().replace('%', ''));
    return isNaN(num) ? null : num / 100;
}

function parseNumber(value) {
    if (!value || value === '') return null;
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
}

async function updateCampaignsGlobalAverage() {
    console.log('\n=== Updating Campaigns Global Average ===');

    const fileConfigs = [
        { file: 'data/Campaign/AvgCost_Highest_GlobalAvg_True.csv', sheetType: 'AvgCost_Highest_GlobalAvg_True' },
        { file: 'data/Campaign/AvgCost_Highest_GlobalAvg_False.csv', sheetType: 'AvgCost_Highest_GlobalAvg_False' }
    ];

    for (const config of fileConfigs) {
        const filePath = path.join(process.cwd(), config.file);
        if (!fs.existsSync(filePath)) {
            console.log(`File not found: ${config.file}`);
            continue;
        }

        console.log(`\nProcessing: ${config.file}`);
        const content = fs.readFileSync(filePath, 'utf-8');
        const records = parse(content, { columns: true, skip_empty_lines: true });

        console.log(`Found ${records.length} records`);
        let updated = 0;

        for (let i = 0; i < records.length; i += BATCH_SIZE) {
            const batch = records.slice(i, i + BATCH_SIZE);

            for (const record of batch) {
                const campaign = record.Campaign?.trim();
                const globalAverage = parseNumber(record.Global_Average);

                if (!campaign || globalAverage === null) continue;

                const { error, count } = await supabase
                    .from('campaigns')
                    .update({ global_average: globalAverage })
                    .eq('campaign', campaign)
                    .contains('sheet_types', [config.sheetType]);

                if (error) {
                    console.error(`Error updating ${campaign}:`, error.message);
                } else {
                    updated++;
                }
            }

            console.log(`Processed ${Math.min(i + BATCH_SIZE, records.length)}/${records.length}`);
        }

        console.log(`Updated ${updated} campaigns from ${config.file}`);
    }
}

async function updateLocationsGlobalAverage() {
    console.log('\n=== Updating Locations Global Average ===');

    const fileConfigs = [
        { file: 'data/Location/AvgCost_Highest_GlobalAvg_True.csv', sheetType: 'AvgCost>GlobalAvg_True' },
        { file: 'data/Location/AvgCost_Highest_GlobalAvg_False.csv', sheetType: 'AvgCost>GlobalAvg_False' }
    ];

    for (const config of fileConfigs) {
        const filePath = path.join(process.cwd(), config.file);
        if (!fs.existsSync(filePath)) {
            console.log(`File not found: ${config.file}`);
            continue;
        }

        console.log(`\nProcessing: ${config.file}`);
        const content = fs.readFileSync(filePath, 'utf-8');
        const records = parse(content, { columns: true, skip_empty_lines: true });

        console.log(`Found ${records.length} records`);
        let updated = 0;

        for (let i = 0; i < records.length; i += BATCH_SIZE) {
            const batch = records.slice(i, i + BATCH_SIZE);

            for (const record of batch) {
                const location = record.Location_C?.trim();
                const globalAverage = parseNumber(record.Global_Average);

                if (!location || globalAverage === null) continue;

                const { error } = await supabase
                    .from('locations')
                    .update({ global_average: globalAverage })
                    .eq('location', location)
                    .contains('sheet_types', [config.sheetType]);

                if (error) {
                    console.error(`Error updating ${location}:`, error.message);
                } else {
                    updated++;
                }
            }

            console.log(`Processed ${Math.min(i + BATCH_SIZE, records.length)}/${records.length}`);
        }

        console.log(`Updated ${updated} locations from ${config.file}`);
    }
}

async function updateAdsGlobalAverage() {
    console.log('\n=== Updating Ads Global Average ===');

    const fileConfigs = [
        { file: 'data/Ad/AvgCost_Highest_GlobalAvg_True.csv', sheetType: 'AvgCost>GlobalAvg_True' },
        { file: 'data/Ad/AvgCost_Highest_GlobalAvg_False.csv', sheetType: 'AvgCost>GlobalAvg_False' }
    ];

    for (const config of fileConfigs) {
        const filePath = path.join(process.cwd(), config.file);
        if (!fs.existsSync(filePath)) {
            console.log(`File not found: ${config.file}`);
            continue;
        }

        console.log(`\nProcessing: ${config.file}`);
        const content = fs.readFileSync(filePath, 'utf-8');
        const records = parse(content, { columns: true, skip_empty_lines: true });

        console.log(`Found ${records.length} records`);
        let updated = 0;

        for (let i = 0; i < records.length; i += BATCH_SIZE) {
            const batch = records.slice(i, i + BATCH_SIZE);

            for (const record of batch) {
                const adName = record.Ad_name_D?.trim();
                const globalAverage = parseNumber(record.Global_Average);

                if (!adName || globalAverage === null) continue;

                const { error } = await supabase
                    .from('ads')
                    .update({ global_average: globalAverage })
                    .eq('ad', adName)
                    .contains('sheet_types', [config.sheetType]);

                if (error) {
                    console.error(`Error updating ${adName}:`, error.message);
                } else {
                    updated++;
                }
            }

            console.log(`Processed ${Math.min(i + BATCH_SIZE, records.length)}/${records.length}`);
        }

        console.log(`Updated ${updated} ads from ${config.file}`);
    }
}

async function updateKeywordsGlobalAverage() {
    console.log('\n=== Updating Keywords Global Average ===');

    const files = [
        'data/Keyword/AvgCost_Highest_GlobalAvg_True.csv',
        'data/Keyword/AvgCost_Highest_GlobalAvg_False.csv'
    ];

    for (const file of files) {
        const filePath = path.join(process.cwd(), file);
        if (!fs.existsSync(filePath)) {
            console.log(`File not found: ${file}`);
            continue;
        }

        console.log(`\nProcessing: ${file}`);
        const content = fs.readFileSync(filePath, 'utf-8');
        const records = parse(content, { columns: true, skip_empty_lines: true });

        console.log(`Found ${records.length} records`);
        let updated = 0;

        for (let i = 0; i < records.length; i += BATCH_SIZE) {
            const batch = records.slice(i, i + BATCH_SIZE);

            for (const record of batch) {
                const keyword = record.Keyword?.trim();
                const globalAverage = parseNumber(record.Global_Average);

                if (!keyword || globalAverage === null) continue;

                const { error } = await supabase
                    .from('keywords')
                    .update({ global_average: globalAverage })
                    .eq('keyword', keyword);

                if (error) {
                    console.error(`Error updating ${keyword}:`, error.message);
                } else {
                    updated++;
                }
            }

            console.log(`Processed ${Math.min(i + BATCH_SIZE, records.length)}/${records.length}`);
        }

        console.log(`Updated ${updated} keywords from ${file}`);
    }
}

async function main() {
    try {
        await updateCampaignsGlobalAverage();
        await updateLocationsGlobalAverage();
        await updateAdsGlobalAverage();

        console.log('\n=== Update Complete ===');
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

main();
