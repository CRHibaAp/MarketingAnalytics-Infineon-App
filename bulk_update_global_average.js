import { parse } from 'csv-parse/sync';
import fs from 'fs';
import path from 'path';

function parseNumber(value) {
    if (!value || value === '') return null;
    const num = parseFloat(value);
    return isNaN(num) ? null : num;
}

function escapeSQLString(str) {
    return str.replace(/'/g, "''");
}

function generateCampaignUpdates() {
    const fileConfigs = [
        { file: 'data/Campaign/AvgCost_Highest_GlobalAvg_True.csv', sheetType: 'AvgCost_Highest_GlobalAvg_True' },
        { file: 'data/Campaign/AvgCost_Highest_GlobalAvg_False.csv', sheetType: 'AvgCost_Highest_GlobalAvg_False' }
    ];

    const updates = [];

    for (const config of fileConfigs) {
        const filePath = path.join(process.cwd(), config.file);
        if (!fs.existsSync(filePath)) continue;

        const content = fs.readFileSync(filePath, 'utf-8');
        const records = parse(content, { columns: true, skip_empty_lines: true });

        for (const record of records) {
            const campaign = record.Campaign?.trim();
            const globalAverage = parseNumber(record.Global_Average);

            if (!campaign || globalAverage === null) continue;

            const sql = `UPDATE campaigns SET global_average = ${globalAverage} WHERE campaign = '${escapeSQLString(campaign)}' AND '${config.sheetType}' = ANY(sheet_types);`;
            updates.push(sql);
        }
    }

    return updates.join('\n');
}

function generateLocationUpdates() {
    const fileConfigs = [
        { file: 'data/Location/AvgCost_Highest_GlobalAvg_True.csv', sheetType: 'AvgCost>GlobalAvg_True' },
        { file: 'data/Location/AvgCost_Highest_GlobalAvg_False.csv', sheetType: 'AvgCost>GlobalAvg_False' }
    ];

    const updates = [];

    for (const config of fileConfigs) {
        const filePath = path.join(process.cwd(), config.file);
        if (!fs.existsSync(filePath)) continue;

        const content = fs.readFileSync(filePath, 'utf-8');
        const records = parse(content, { columns: true, skip_empty_lines: true });

        for (const record of records) {
            const location = record.Location_C?.trim();
            const globalAverage = parseNumber(record.Global_Average);

            if (!location || globalAverage === null) continue;

            const sql = `UPDATE locations SET global_average = ${globalAverage} WHERE location = '${escapeSQLString(location)}' AND '${config.sheetType}' = ANY(sheet_types);`;
            updates.push(sql);
        }
    }

    return updates.join('\n');
}

function generateAdUpdates() {
    const fileConfigs = [
        { file: 'data/Ad/AvgCost_Highest_GlobalAvg_True.csv', sheetType: 'AvgCost>GlobalAvg_True' },
        { file: 'data/Ad/AvgCost_Highest_GlobalAvg_False.csv', sheetType: 'AvgCost>GlobalAvg_False' }
    ];

    const updates = [];

    for (const config of fileConfigs) {
        const filePath = path.join(process.cwd(), config.file);
        if (!fs.existsSync(filePath)) continue;

        const content = fs.readFileSync(filePath, 'utf-8');
        const records = parse(content, { columns: true, skip_empty_lines: true });

        for (const record of records) {
            const ad = record.Ad_name_D?.trim();
            const globalAverage = parseNumber(record.Global_Average);

            if (!ad || globalAverage === null) continue;

            const sql = `UPDATE ads SET global_average = ${globalAverage} WHERE ad = '${escapeSQLString(ad)}' AND '${config.sheetType}' = ANY(sheet_types);`;
            updates.push(sql);
        }
    }

    return updates.join('\n');
}

console.log('-- Campaign Updates');
const campaignSQL = generateCampaignUpdates();
fs.writeFileSync('campaign_updates.sql', campaignSQL);
console.log(`Generated ${campaignSQL.split('\n').length} campaign updates`);

console.log('\n-- Location Updates');
const locationSQL = generateLocationUpdates();
fs.writeFileSync('location_updates.sql', locationSQL);
console.log(`Generated ${locationSQL.split('\n').length} location updates`);

console.log('\n-- Ad Updates');
const adSQL = generateAdUpdates();
fs.writeFileSync('ad_updates.sql', adSQL);
console.log(`Generated ${adSQL.split('\n').length} ad updates`);

console.log('\nSQL files generated successfully!');
