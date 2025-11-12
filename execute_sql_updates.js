import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

async function executeSQLFile(filename, description) {
    console.log(`\n=== ${description} ===`);
    const sql = fs.readFileSync(filename, 'utf-8');

    const { error } = await supabase.rpc('exec_sql', { sql_query: sql }).catch(() => {
        // RPC doesn't exist, use direct execute
        return supabase.from('_sql').insert({ query: sql });
    });

    // Instead use raw SQL execution
    const statements = sql.split(';').filter(s => s.trim());
    console.log(`Executing ${statements.length} statements...`);

    let executed = 0;
    let errors = 0;

    for (const statement of statements) {
        if (!statement.trim()) continue;

        const { error } = await supabase.rpc('exec_sql', statement).catch(async () => {
            // Try direct query
            const match = statement.match(/UPDATE\s+(\w+)\s+SET/i);
            if (match) {
                const table = match[1];
                // Extract SET clause and WHERE clause
                const setMatch = statement.match(/SET\s+(.*?)\s+WHERE/is);
                const whereMatch = statement.match(/WHERE\s+(.*?)(?:;|$)/is);

                if (setMatch && whereMatch) {
                    const [field, value] = setMatch[1].split('=').map(s => s.trim());
                    const whereClause = whereMatch[1].trim();

                    // Parse simple where conditions
                    const campaignMatch = whereClause.match(/campaign\s*=\s*'([^']+)'/);
                    const sheetTypeMatch = whereClause.match(/'([^']+)'\s*=\s*ANY\(sheet_types\)/);

                    if (campaignMatch && sheetTypeMatch) {
                        const campaign = campaignMatch[1];
                        const sheetType = sheetTypeMatch[1];
                        const globalAvg = parseFloat(value);

                        const { error: updateError } = await supabase
                            .from(table)
                            .update({ [field]: globalAvg })
                            .eq('campaign', campaign)
                            .contains('sheet_types', [sheetType]);

                        if (updateError) {
                            errors++;
                            if (errors <= 5) console.error(`Error: ${updateError.message}`);
                        } else {
                            executed++;
                        }
                        return { error: updateError };
                    }
                }
            }
            return { error: new Error('Could not parse statement') };
        });

        if (!error) {
            executed++;
        } else {
            errors++;
            if (errors <= 5) {
                console.error(`Error executing statement: ${error.message}`);
            }
        }

        if (executed % 50 === 0) {
            console.log(`Progress: ${executed}/${statements.length}`);
        }
    }

    console.log(`\nCompleted: ${executed} successful, ${errors} errors`);
}

async function main() {
    try {
        await executeSQLFile('campaign_updates.sql', 'Campaign Updates');
        console.log('\n✓ Campaign updates complete!');

        console.log('\nNote: Location and Ad updates contain large datasets.');
        console.log('Due to size, these should be run separately if needed.');

    } catch (error) {
        console.error('Fatal error:', error);
        process.exit(1);
    }
}

main();
