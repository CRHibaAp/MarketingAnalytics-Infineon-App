import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function importKeywordPositions() {
    try {
        console.log('Authenticating...');
        const { error: authError } = await supabase.auth.signInWithPassword({
            email: 'admin@app.local',
            password: 'infineon2024'
        });

        if (authError) {
            console.error('Authentication failed:', authError.message);
            return;
        }

        console.log('Authenticated successfully!');
        console.log('Reading positions.csv...');
        const fileContent = readFileSync('./data/positions.csv', 'utf-8');

        console.log('Parsing CSV...');
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });

        console.log(`Found ${records.length} keyword position records`);

        const batchSize = 100;
        let imported = 0;
        let errors = 0;

        for (let i = 0; i < records.length; i += batchSize) {
            const batch = records.slice(i, i + batchSize);

            const formattedBatch = batch.map(record => {
                const parseNumber = (val) => {
                    if (!val || val === '') return 0;
                    const num = parseFloat(val);
                    return isNaN(num) ? 0 : num;
                };

                const parseInt = (val) => {
                    if (!val || val === '') return 0;
                    const num = Number.parseInt(val, 10);
                    return isNaN(num) ? 0 : num;
                };

                return {
                    keyword: record.Keyword || '',
                    position: parseInt(record.Position),
                    previous_position: parseInt(record['Previous position']),
                    search_volume: parseInt(record['Search Volume']),
                    keyword_difficulty: parseInt(record['Keyword Difficulty']),
                    cpc: parseNumber(record.CPC),
                    url: record.URL || '',
                    traffic: parseInt(record.Traffic),
                    traffic_percentage: parseNumber(record['Traffic (%)']),
                    traffic_cost: parseNumber(record['Traffic Cost']),
                    competition: parseNumber(record.Competition),
                    number_of_results: parseInt(record['Number of Results']),
                    trends: record.Trends || '',
                    timestamp: record.Timestamp || null,
                    serp_features: record['SERP Features by Keyword'] || '',
                    keyword_intents: record['Keyword Intents'] || '',
                    position_type: record['Position Type'] || 'Organic'
                };
            });

            const { data, error } = await supabase
                .from('keyword_positions')
                .insert(formattedBatch);

            if (error) {
                console.error(`Error importing batch ${i / batchSize + 1}:`, error.message);
                errors += batch.length;
            } else {
                imported += batch.length;
                console.log(`Imported batch ${i / batchSize + 1}: ${imported} / ${records.length}`);
            }
        }

        console.log('\n=== Import Summary ===');
        console.log(`Total records: ${records.length}`);
        console.log(`Successfully imported: ${imported}`);
        console.log(`Errors: ${errors}`);
        console.log('Import completed!');

    } catch (error) {
        console.error('Error during import:', error);
        throw error;
    }
}

importKeywordPositions();
