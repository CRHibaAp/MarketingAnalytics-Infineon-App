import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

// Use service role key for import operations to bypass RLS
const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

function parsePercentage(value) {
    if (!value || value === '') return 0;
    const str = String(value).replace('%', '');
    return parseFloat(str) || 0;
}

function parseNumeric(value) {
    if (!value || value === '' || value === '--') return 0;
    return parseFloat(value) || 0;
}

function convertScientific(value) {
    if (!value) return '';
    const num = parseFloat(value);
    if (isNaN(num)) return String(value);
    return Math.floor(num).toString();
}

async function importCampaignROAS() {
    console.log('\nImporting Campaign ROAS data...');
    const csvContent = fs.readFileSync('./data/Campaign/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let updated = 0;
    let skipped = 0;

    for (const record of records) {
        const campaignId = (record.CampaignID_B || '').trim();
        const roas = parseNumeric(record.ROAS);

        if (!campaignId || campaignId === '') {
            skipped++;
            continue;
        }

        if (roas === 0) {
            skipped++;
            continue;
        }

        const { error } = await supabase
            .from('campaigns')
            .update({
                roas: roas
            })
            .eq('campaign_id', campaignId);

        if (error) {
            console.error(`Error updating campaign ID ${campaignId}:`, error.message);
        } else {
            updated++;
        }
    }

    console.log(`Campaign ROAS: ${updated} updated, ${skipped} skipped`);
}

async function importAdROAS() {
    console.log('\nImporting Ad ROAS data...');
    const csvContent = fs.readFileSync('./data/Ad/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let updated = 0;
    let skipped = 0;

    for (const record of records) {
        const campaign = (record.Campaign || '').trim();
        const adId = (record.Ad_ID_D || '').trim();
        const roas = parseNumeric(record.ROAS);

        if (!campaign || campaign === '' || !adId || adId === '') {
            skipped++;
            continue;
        }

        if (roas === 0) {
            skipped++;
            continue;
        }

        const { error } = await supabase
            .from('ads')
            .update({
                roas: roas
            })
            .eq('campaign', campaign)
            .eq('ad_id', adId);

        if (error) {
        } else {
            updated++;
        }
    }

    console.log(`Ad ROAS: ${updated} updated, ${skipped} skipped`);
}

async function importKeywordROAS() {
    console.log('\nImporting Keyword ROAS data...');
    const csvContent = fs.readFileSync('./data/Keyword/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let updated = 0;
    let skipped = 0;

    for (const record of records) {
        const keywordId = (record.KeywordID_A || '').trim();
        const campaignId = (record.CampaignID_A || '').trim();
        const roas = parseNumeric(record.ROAS);

        if (!keywordId || keywordId === '') {
            skipped++;
            continue;
        }

        if (roas === 0) {
            skipped++;
            continue;
        }

        const { error } = await supabase
            .from('keywords')
            .update({
                roas: roas
            })
            .eq('keyword_id', keywordId);

        if (error) {
            console.error(`Error updating keyword ID ${keywordId}:`, error.message);
        } else {
            updated++;
        }
    }

    console.log(`Keyword ROAS: ${updated} updated, ${skipped} skipped`);
}

async function importLocationROAS() {
    console.log('\nImporting Location ROAS data...');

    try {
        const csvContent = fs.readFileSync('./data/Location/ROAS.csv', 'utf-8');
        const records = parse(csvContent, { columns: true, skip_empty_lines: true });

        console.log(`Total records to process: ${records.length}`);

        let updated = 0;
        let skipped = 0;
        const batchSize = 50;

        for (let i = 0; i < records.length; i += batchSize) {
            const batch = records.slice(i, i + batchSize);

            for (const record of batch) {
                const location = (record.Location_C || '').trim();
                const campaign = (record.Campaign || '').trim();
                const roas = parseNumeric(record.ROAS);

                if (!location || location === '' || !campaign || campaign === '') {
                    skipped++;
                    continue;
                }

                if (roas === 0) {
                    skipped++;
                    continue;
                }

                const { error } = await supabase
                    .from('locations')
                    .update({
                        roas: roas
                    })
                    .eq('location', location)
                    .eq('campaign', campaign);

                if (error) {

                } else {
                    updated++;
                }
            }

            console.log(`Processed ${Math.min(i + batchSize, records.length)}/${records.length} records...`);
        }

        console.log(`Location ROAS: ${updated} updated, ${skipped} skipped`);
    } catch (error) {
        console.error('Error importing location ROAS:', error.message);
    }
}

async function main() {
    console.log('Starting ROAS data import...');

    await importCampaignROAS();
    await importAdROAS();
    console.log('\nSkipping Keywords and Locations for now (too large)');

    console.log('\nROAS data import completed!');
}

main().catch(console.error);
