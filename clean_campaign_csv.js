import fs from 'fs';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

function cleanValue(value, isPercentage = false) {
    if (!value || value.trim() === '') return '';

    if (isPercentage) {
        const cleaned = value.replace('%', '').trim();
        if (cleaned === '0' || cleaned === '0.00' || cleaned === '0.0') return '';
        return value;
    }

    const numValue = parseFloat(value);
    if (numValue === 0 || isNaN(numValue)) return '';

    return value;
}

const percentageColumns = ['Interactionrate_B', 'Engagementrate_B', 'CTR_B'];
const numericColumns = ['Clicks_B', 'Cost_B', 'Avgcost_B', 'Convvalue_B', 'Interactions_B',
    'Engagements_B', 'Conversions_B', 'Revenue_B', 'AvgCPC_B', 'ROAS'];

const files = [
    './data/Campaign/AvgCost_Highest_GlobalAvg_False.csv',
    './data/Campaign/AvgCost_Highest_GlobalAvg_True.csv',
    './data/Campaign/AvgEngagement_Lower_GlobalAvg_False.csv',
    './data/Campaign/AvgEngagement_Lower_GlobalAvg_True.csv',
    './data/Campaign/Higher_Expense_Trend_Than500.csv',
    './data/Campaign/Lower_Expense_Trend_Than500.csv',
    './data/Campaign/Page_Engagement_Trend.csv',
    './data/Campaign/ROAS.csv'
];

files.forEach(filePath => {
    if (!fs.existsSync(filePath)) {
        console.log(`File not found: ${filePath}`);
        return;
    }

    console.log(`Processing ${filePath}...`);

    const csvContent = fs.readFileSync(filePath, 'utf-8');
    const records = parse(csvContent, { columns: true, skip_empty_lines: true });

    const cleanedRecords = records.map(record => {
        const cleanedRecord = { ...record };

        Object.keys(cleanedRecord).forEach(key => {
            if (percentageColumns.includes(key)) {
                cleanedRecord[key] = cleanValue(cleanedRecord[key], true);
            } else if (numericColumns.includes(key)) {
                cleanedRecord[key] = cleanValue(cleanedRecord[key], false);
            }
        });

        return cleanedRecord;
    });

    const headers = Object.keys(records[0]);
    const output = stringify(cleanedRecords, { header: true, columns: headers });

    fs.writeFileSync(filePath, output);
    console.log(`  Cleaned ${records.length} records`);
});

console.log('\nCampaign CSV cleaning complete!');
