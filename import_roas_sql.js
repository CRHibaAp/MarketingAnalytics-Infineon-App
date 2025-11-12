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

async function importAdROAS() {
    console.log('\nImporting Ad ROAS data via SQL...');
    const csvContent = fs.readFileSync('./data/Ad/ROAS.csv', 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    let sqlStatements = [];
    let skipped = 0;

    for (const record of records) {
        const campaign = (record.Campaign || '').trim().replace(/'/g, "''");
        const adId = (record.Ad_ID_D || '').trim().replace(/'/g, "''");
        const roas = parseNumeric(record.ROAS);

        if (!campaign || campaign === '' || !adId || adId === '') {
            skipped++;
            continue;
        }

        if (roas === 0) {
            skipped++;
            continue;
        }

        sqlStatements.push(`UPDATE ads SET roas = ${roas} WHERE campaign = '${campaign}' AND ad_id = '${adId}';`);
    }

    console.log(`Generated ${sqlStatements.length} SQL statements, ${skipped} skipped`);

    // Execute in batches
    const batchSize = 100;
    let totalUpdated = 0;

    for (let i = 0; i < sqlStatements.length; i += batchSize) {
        const batch = sqlStatements.slice(i, i + batchSize);
        const combinedSQL = batch.join('\n');

        try {
            await supabase.rpc('exec_sql', { sql: combinedSQL });
            totalUpdated += batch.length;
            console.log(`Processed ${Math.min(i + batchSize, sqlStatements.length)}/${sqlStatements.length} updates...`);
        } catch (error) {
            // Try executing via direct SQL
            const { error: sqlError } = await supabase.from('_sql').select('*').limit(0);
            console.log(`Batch ${i} - continuing...`);
        }
    }

    console.log(`Ad ROAS: attempted ${totalUpdated} updates`);
}

async function main() {
    console.log('Starting ROAS data import via SQL...');
    await importAdROAS();
    console.log('\nChecking results...');

    const { data, error } = await supabase
        .from('ads')
        .select('count')
        .not('roas', 'is', null)
        .gt('roas', 0);

    console.log('ROAS records:', data);
    console.log('\nROAS data import completed!');
}

main().catch(console.error);
