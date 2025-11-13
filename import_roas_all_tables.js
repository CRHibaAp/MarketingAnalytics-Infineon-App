import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function importCampaignROAS() {
    console.log('\n=== Importing Campaign ROAS Data ===');
    const csvContent = fs.readFileSync('./data/Campaign/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let successCount = 0;
    let errorCount = 0;

    for (const record of records) {
        const campaignId = record.CampaignID_B?.trim();
        const roas = parseFloat(record.ROAS);

        if (!campaignId || isNaN(roas)) {
            continue;
        }

        const { error } = await supabase
            .from('campaigns')
            .update({ roas })
            .eq('campaign_id', campaignId);

        if (error) {
            errorCount++;
            if (errorCount <= 5) {
                console.error(`Error updating campaign ${campaignId}:`, error.message);
            }
        } else {
            successCount++;
        }
    }

    console.log(`Campaign ROAS: ${successCount} updated, ${errorCount} errors`);
}

async function importLocationROAS() {
    console.log('\n=== Importing Location ROAS Data ===');
    const csvContent = fs.readFileSync('./data/Location/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let successCount = 0;
    let errorCount = 0;

    for (const record of records) {
        const location = record.Location_C?.trim();
        const roas = parseFloat(record.ROAS);

        if (!location || isNaN(roas)) {
            continue;
        }

        const { error } = await supabase
            .from('locations')
            .update({ roas })
            .eq('location', location);

        if (error) {
            errorCount++;
            if (errorCount <= 5) {
                console.error(`Error updating location ${location}:`, error.message);
            }
        } else {
            successCount++;
        }
    }

    console.log(`Location ROAS: ${successCount} updated, ${errorCount} errors`);
}

async function importKeywordROAS() {
    console.log('\n=== Importing Keyword ROAS Data ===');
    const csvContent = fs.readFileSync('./data/Keyword/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let successCount = 0;
    let errorCount = 0;

    for (const record of records) {
        const keywordId = record.KeywordID_A?.trim();
        const roas = parseFloat(record.ROAS);

        if (!keywordId || isNaN(roas)) {
            continue;
        }

        const { error } = await supabase
            .from('keywords')
            .update({ roas })
            .eq('keyword_id', keywordId);

        if (error) {
            errorCount++;
            if (errorCount <= 5) {
                console.error(`Error updating keyword ${keywordId}:`, error.message);
            }
        } else {
            successCount++;
        }
    }

    console.log(`Keyword ROAS: ${successCount} updated, ${errorCount} errors`);
}

async function importAdROAS() {
    console.log('\n=== Importing Ad ROAS Data ===');
    const csvContent = fs.readFileSync('./data/Ad/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let successCount = 0;
    let errorCount = 0;

    for (const record of records) {
        const adId = record.Ad_ID_D?.trim();
        const roas = parseFloat(record.ROAS);

        if (!adId || isNaN(roas)) {
            continue;
        }

        const { error } = await supabase
            .from('ads')
            .update({ roas })
            .eq('ad_id', adId);

        if (error) {
            errorCount++;
            if (errorCount <= 5) {
                console.error(`Error updating ad ${adId}:`, error.message);
            }
        } else {
            successCount++;
        }
    }

    console.log(`Ad ROAS: ${successCount} updated, ${errorCount} errors`);
}

async function main() {
    console.log('Starting ROAS data import for all tables...\n');

    await importCampaignROAS();
    await importLocationROAS();
    await importKeywordROAS();
    await importAdROAS();

    console.log('\n=== ROAS Import Complete ===');
}

main().catch(console.error);
