export const formatValue = (value, type = 'number', decimals = 2) => {
    if (value === null || value === undefined || value === '' || value === '--') {
        return 'N/A';
    }

    const numValue = parseFloat(value);

    if (isNaN(numValue)) {
        return 'N/A';
    }

    switch (type) {
        case 'currency':
            return `€${numValue.toFixed(decimals)}`;
        case 'percent':
            return `${numValue.toFixed(decimals)}%`;
        case 'integer':
            return parseInt(numValue).toLocaleString();
        case 'number':
        default:
            return numValue.toFixed(decimals);
    }
};

export const formatBoolean = (value) => {
    if (value === true || value === 'true' || value === 1 || value === '1') return 'True';
    if (value === false || value === 'false' || value === 0 || value === '0') return 'False';
    if (value === null || value === undefined || value === '') return 'N/A';

    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
        return numValue > 0 ? 'True' : 'False';
    }

    return 'N/A';
};

export const formatCurrency = (value, decimals = 2) => {
    if (value === null || value === undefined) return '€0.00';
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return '€0.00';
    return `€${numValue.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
};

export const formatNumber = (value, decimals = 0) => {
    if (value === null || value === undefined) return '0';
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return '0';
    return numValue.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

export const formatPercent = (value, decimals = 2) => {
    if (value === null || value === undefined) return '0%';
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return '0%';
    return `${numValue.toFixed(decimals)}%`;
};
