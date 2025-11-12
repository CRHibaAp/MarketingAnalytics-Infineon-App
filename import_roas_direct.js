import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

function parseNumeric(value) {
    if (!value || value === '' || value === '--') return 0;
    return parseFloat(value) || 0;
}

async function executeSQL(sql) {
    const response = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'apikey': process.env.VITE_SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${process.env.VITE_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ sql })
    });
    return response;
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

        const escapedCampaign = campaign.replace(/'/g, "''");
        const escapedAdId = adId.replace(/'/g, "''");

        const sql = `UPDATE ads SET roas = ${roas} WHERE campaign = '${escapedCampaign}' AND ad_id = '${escapedAdId}'`;

        try {
            const { error } = await supabase.rpc('query', { query_text: sql });
            if (!error) {
                updated++;
            }
        } catch (e) {
            // Continue on error
        }

        if ((updated + skipped) % 100 === 0) {
            console.log(`Processed ${updated + skipped} records...`);
        }
    }

    console.log(`\nAd ROAS: ${updated} updated, ${skipped} skipped`);
}

async function main() {
    console.log('Starting ROAS data import...');
    await importAdROAS();

    console.log('\nVerifying import...');
    const { count, error } = await supabase
        .from('ads')
        .select('*', { count: 'exact', head: true })
        .not('roas', 'is', null)
        .gt('roas', 0);

    console.log(`Total ads with ROAS: ${count}`);
    console.log('\nImport completed!');
}

main().catch(console.error);
