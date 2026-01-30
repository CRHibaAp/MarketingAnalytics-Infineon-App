export const loadCSV = async (filePath) => {
    try {
        const response = await fetch(filePath);
        const text = await response.text();
        return parseCSV(text);
    } catch (error) {
        console.error('Error loading CSV:', error);
        return [];
    }
};

const parseCSV = (text) => {
    // Remove BOM and carriage returns
    text = text.replace(/^\uFEFF/, '').replace(/\r/g, '');
    
    const lines = [];
    let currentLine = '';
    let insideQuotes = false;

    // Split text into lines, handling multiline quoted fields
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const nextChar = text[i + 1];

        if (char === '"') {
            insideQuotes = !insideQuotes;
            currentLine += char;
        } else if (char === '\n' && !insideQuotes) {
            lines.push(currentLine);
            currentLine = '';
        } else {
            currentLine += char;
        }
    }

    if (currentLine) {
        lines.push(currentLine);
    }

    if (lines.length < 2) return [];

    const headers = parseCSVLine(lines[0]);
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length === headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                row[header] = values[index].replace(/^"|"$/g, '').trim();
            });
            data.push(row);
        }
    }

    return data;
};

const parseCSVLine = (line) => {
    const values = [];
    let current = '';
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            insideQuotes = !insideQuotes;
        } else if (char === ',' && !insideQuotes) {
            values.push(current);
            current = '';
        } else {
            current += char;
        }
    }

    values.push(current);
    return values;
};
