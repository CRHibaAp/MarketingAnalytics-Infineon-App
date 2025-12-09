import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const adFolderPath = path.join(__dirname, 'data', 'Ad');

const csvFiles = fs.readdirSync(adFolderPath)
    .filter(file => file.endsWith('.csv'));

console.log(`Found ${csvFiles.length} CSV files in data/Ad folder`);

csvFiles.forEach(file => {
    const filePath = path.join(adFolderPath, file);
    console.log(`Processing ${file}...`);

    let content = fs.readFileSync(filePath, 'utf8');

    const lines = content.split('\n');
    const cleanedLines = lines.map((line, index) => {
        if (index === 0) {
            return line;
        }

        const values = line.split(',');
        const cleanedValues = values.map(value => {
            if (value.trim() === '0' || value.trim() === '0.0') {
                return 'N/A';
            }
            return value;
        });

        return cleanedValues.join(',');
    });

    const cleanedContent = cleanedLines.join('\n');
    fs.writeFileSync(filePath, cleanedContent, 'utf8');

    console.log(`✓ Cleaned ${file}`);
});

console.log('\nAll CSV files in data/Ad folder have been cleaned!');
