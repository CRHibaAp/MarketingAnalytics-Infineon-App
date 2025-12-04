import { createClient } from '@supabase/supabase-js';
import { parse } from 'csv-parse/sync';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
);

// Parse campaign name to extract division and product line
function parseCampaign(campaignName) {
    if (!campaignName || campaignName === '--' || campaignName === 'Campaign') {
        return null;
    }

    // Format: {region}-{division}-{language}-{type}_{product line}.{rest}
    const parts = campaignName.split('_');
    if (parts.length < 2) return null;

    const prefix = parts[0]; // e.g., "asia-atv-en-gs-g"
    const productInfo = parts.slice(1).join('_'); // e.g., "battery management.atv.a.batterymanagementsystem"

    // Extract division from prefix
    const prefixParts = prefix.split('-');
    if (prefixParts.length < 2) return null;

    const division = prefixParts[1]; // atv, pss, css, gip, crp

    // Extract product line (everything before the first dot)
    const productLine = productInfo.split('.')[0];

    return {
        division: division.toLowerCase(),
        productLine: productLine.trim()
    };
}

async function populateCategories() {
    console.log('Starting category population...');

    // Get all categories from database
    const { data: categories, error: catError } = await supabase
        .from('product_categories')
        .select('id, code, name');

    if (catError) {
        console.error('Error fetching categories:', catError);
        return;
    }

    console.log('Found categories:', categories);

    // Create a map of division code to category id
    const categoryMap = {};
    categories.forEach(cat => {
        categoryMap[cat.code] = cat.id;
    });

    // Collect all unique subcategories
    const subcategoriesSet = new Map();

    // Process all CSV files
    const dataTypes = ['Ad', 'Campaign', 'Keyword', 'Location'];

    for (const dataType of dataTypes) {
        const dataDir = join(process.cwd(), 'data', dataType);
        try {
            const files = readdirSync(dataDir).filter(f => f.endsWith('.csv'));

            for (const file of files) {
                const filePath = join(dataDir, file);
                console.log(`Processing ${dataType}/${file}...`);

                const content = readFileSync(filePath, 'utf-8');
                const records = parse(content, {
                    columns: true,
                    skip_empty_lines: true
                });

                // Find the campaign column (varies by data type)
                const campaignColumn = records[0] && Object.keys(records[0]).find(key =>
                    key === 'Campaign' || key.includes('Campaign')
                );

                if (!campaignColumn) {
                    console.log(`No campaign column found in ${file}`);
                    continue;
                }

                records.forEach(record => {
                    const campaign = record[campaignColumn];
                    const parsed = parseCampaign(campaign);

                    if (parsed && categoryMap[parsed.division]) {
                        const key = `${parsed.division}:${parsed.productLine}`;
                        if (!subcategoriesSet.has(key)) {
                            subcategoriesSet.set(key, {
                                categoryId: categoryMap[parsed.division],
                                name: parsed.productLine,
                                division: parsed.division
                            });
                        }
                    }
                });
            }
        } catch (err) {
            console.log(`Could not process ${dataType} directory:`, err.message);
        }
    }

    console.log(`\nFound ${subcategoriesSet.size} unique subcategories`);

    // Insert subcategories
    const subcategories = Array.from(subcategoriesSet.values());

    for (const subcat of subcategories) {
        const { error } = await supabase
            .from('product_subcategories')
            .upsert({
                category_id: subcat.categoryId,
                name: subcat.name
            }, {
                onConflict: 'category_id,name',
                ignoreDuplicates: true
            });

        if (error) {
            console.error(`Error inserting ${subcat.name}:`, error.message);
        } else {
            console.log(`✓ ${subcat.division.toUpperCase()}: ${subcat.name}`);
        }
    }

    console.log('\n✅ Category population complete!');

    // Display summary
    const { data: summary } = await supabase
        .from('product_subcategories')
        .select(`
      id,
      name,
      category_id,
      product_categories (code, name)
    `)
        .order('category_id');

    console.log('\n📊 Summary by Category:');
    const groupedByCategory = {};
    summary.forEach(sub => {
        const catCode = sub.product_categories.code.toUpperCase();
        if (!groupedByCategory[catCode]) {
            groupedByCategory[catCode] = {
                name: sub.product_categories.name,
                subcategories: []
            };
        }
        groupedByCategory[catCode].subcategories.push(sub.name);
    });

    Object.entries(groupedByCategory).forEach(([code, data]) => {
        console.log(`\n${code} (${data.name}): ${data.subcategories.length} subcategories`);
        data.subcategories.slice(0, 5).forEach(name => {
            console.log(`  - ${name}`);
        });
        if (data.subcategories.length > 5) {
            console.log(`  ... and ${data.subcategories.length - 5} more`);
        }
    });
}

populateCategories().catch(console.error);
