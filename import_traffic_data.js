import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function importTrafficData() {
    try {
        console.log('Reading traffic CSV file...');
        const csvContent = readFileSync('./data/Traffic/infineon_traffic_by_months_one_year.csv', 'utf-8');

        const records = parse(csvContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });

        console.log(`Found ${records.length} metric rows to process`);

        const trafficRecords = [];

        for (const record of records) {
            const target = record.Target;
            const targetType = record['Target Type'];
            const metric = record.Metric;
            const database = record.Database;
            const summary = parseFloat(record.Summary) || 0;

            const months = [
                '2023-12', '2024-01', '2024-02', '2024-03', '2024-04', '2024-05',
                '2024-06', '2024-07', '2024-08', '2024-09', '2024-10', '2024-11',
                '2024-12', '2025-01', '2025-02', '2025-03', '2025-04', '2025-05',
                '2025-06', '2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12'
            ];

            for (const month of months) {
                const value = parseFloat(record[month]) || 0;
                trafficRecords.push({
                    target,
                    target_type: targetType,
                    metric,
                    database,
                    summary,
                    month,
                    value
                });
            }
        }

        console.log(`Total records to insert: ${trafficRecords.length}`);

        const batchSize = 500;
        for (let i = 0; i < trafficRecords.length; i += batchSize) {
            const batch = trafficRecords.slice(i, i + batchSize);
            const { error } = await supabase
                .from('traffic_analytics')
                .insert(batch);

            if (error) {
                console.error('Error inserting batch:', error);
                throw error;
            }

            console.log(`Inserted batch ${Math.floor(i / batchSize) + 1} (${batch.length} records)`);
        }

        console.log('✓ Successfully imported all traffic data!');
    } catch (error) {
        console.error('Error importing traffic data:', error);
        process.exit(1);
    }
}

importTrafficData();
