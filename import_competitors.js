import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function importCompetitors() {
    try {
        const csvContent = readFileSync('./data/Competitor/competitors.csv', 'utf-8');
        const records = parse(csvContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });

        console.log(`Found ${records.length} competitors to import`);

        const batchSize = 100;
        let imported = 0;
        let skipped = 0;

        for (let i = 0; i < records.length; i += batchSize) {
            const batch = records.slice(i, i + batchSize);

            const competitorsData = batch.map(row => ({
                domain: row.Domain,
                competitor_relevance: parseFloat(row['Competitor Relevance']) || 0,
                common_keywords: parseInt(row['Common Keywords']) || 0,
                organic_keywords: parseInt(row['Organic Keywords']) || 0,
                organic_traffic: parseInt(row['Organic Traffic']) || 0,
                organic_cost: parseFloat(row['Organic Cost']) || 0,
                adwords_keywords: parseInt(row['Adwords Keywords']) || 0
            }));

            const { data, error } = await supabase
                .from('competitors')
                .upsert(competitorsData, {
                    onConflict: 'domain',
                    ignoreDuplicates: false
                });

            if (error) {
                console.error(`Error importing batch ${i / batchSize + 1}:`, error);
                skipped += batch.length;
            } else {
                imported += batch.length;
                console.log(`Imported batch ${i / batchSize + 1}: ${batch.length} competitors`);
            }
        }

        console.log('\n=== Import Summary ===');
        console.log(`Total competitors: ${records.length}`);
        console.log(`Successfully imported: ${imported}`);
        console.log(`Skipped/Failed: ${skipped}`);

        const { data: verification, error: verifyError } = await supabase
            .from('competitors')
            .select('count');

        if (!verifyError && verification) {
            console.log(`\nVerification: ${verification.length} competitors in database`);
        }

    } catch (error) {
        console.error('Import failed:', error);
        process.exit(1);
    }
}

importCompetitors();
