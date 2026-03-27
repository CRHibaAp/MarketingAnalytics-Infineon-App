import { useState, useEffect } from 'react';
import { Search, Filter, Download, MapPin, X, Info } from 'lucide-react';
import { fetchLocations } from '../lib/api';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function LocationView({ selectedFilter, onClearFilter }) {
    const [locations, setLocations] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);

    const handleTooltipPosition = (e) => {
        const tooltip = e.currentTarget.querySelector('.metric-tooltip');
        if (tooltip) {
            const iconRect = e.currentTarget.getBoundingClientRect();

            tooltip.style.visibility = 'visible';
            tooltip.style.opacity = '0';
            tooltip.style.position = 'fixed';

            const tooltipRect = tooltip.getBoundingClientRect();
            const viewportWidth = window.innerWidth;

            let leftPosition = iconRect.left;
            if (leftPosition + tooltipRect.width > viewportWidth) {
                leftPosition = viewportWidth - tooltipRect.width - 16;
            }

            tooltip.style.top = `${iconRect.top - tooltipRect.height - 8}px`;
            tooltip.style.bottom = 'auto';
            tooltip.style.left = `${Math.max(16, leftPosition)}px`;
            tooltip.style.transform = 'none';
            tooltip.style.zIndex = '999999';

            setTimeout(() => {
                tooltip.style.opacity = '1';
            }, 10);
        }
    };

    const handleTooltipHide = (e) => {
        const tooltip = e.currentTarget.querySelector('.metric-tooltip');
        if (tooltip) {
            tooltip.style.opacity = '0';
            setTimeout(() => {
                tooltip.style.visibility = 'hidden';
            }, 200);
        }
    };

    useEffect(() => {
        loadLocations();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadLocations();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, [selectedFilter]);

    useEffect(() => {
        if (selectedFilter && selectedFilter.type === 'location') {
            setSearchTerm(selectedFilter.value);
        }
    }, [selectedFilter]);

    useEffect(() => {
        filterLocations();
    }, [searchTerm, locations]);

    const loadLocations = async () => {
        try {
            const data = await fetchLocations({ limit: 50, order_by: 'cost' });

            let locationArray = (data || []).map(l => ({
                location: l.location || '',
                campaign: l.campaign || '',
                cost: l.cost ? parseFloat(l.cost) : 0,
                avgCost: l.avgcost ? parseFloat(l.avgcost) : 0,
                conversions: l.conversions ? parseFloat(l.conversions) : 0,
                conversionValue: l.convvalue ? parseFloat(l.convvalue) : 0,
                interactions: l.interactions ? parseFloat(l.interactions) : 0,
                interactionsRate: l.interactionrate ? parseFloat(l.interactionrate) : 0,
                ctr: l.ctr ? parseFloat(l.ctr) : 0,
                clicks: l.clicks ? parseFloat(l.clicks) : 0,
                avgCpc: l.avgcpc ? parseFloat(l.avgcpc) : 0,
                roas: l.roas ? parseFloat(l.roas) : 0
            }));

            if (selectedFilter && selectedFilter.type === 'location') {
                const filterVal = selectedFilter.value.toLowerCase();
                locationArray = locationArray.filter(l =>
                    l.location.toLowerCase().includes(filterVal)
                );
            }

            setLocations(locationArray);
            setFilteredLocations(locationArray);
            setSheetTypes([]);
        } catch (error) {
            console.error('Error loading locations:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterLocations = () => {
        let filtered = locations;

        if (searchTerm) {
            filtered = filtered.filter(location =>
                location.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (location.campaign && location.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        setFilteredLocations(filtered.slice(0, 50));
    };

    const handleExportCSV = () => {
        const headers = getColumnMetadata().map(col => col.label);
        const rows = filteredLocations.map(location => [
            location.location || '',
            location.campaign || '',
            location.cost || 0,
            location.avgCost || 0,
            location.avgCpc || 0,
            location.conversions || 0,
            location.ctr || 0,
            location.interactions || 0,
            location.interactionsRate || 0,
            location.clicks || 0
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `locations_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const clearFilters = () => {
        setSearchTerm('');
        if (onClearFilter) {
            onClearFilter();
        }
    };

    const getColumnMetadata = () => [
        {
            key: 'location',
            label: 'Location',
            description: 'Geographic targeting location where ads are displayed (country, region, or city level)',
            aggregation: 'Grouped by unique location identifier',
            analysis: 'Geographic Performance'
        },
        {
            key: 'campaign',
            label: 'Campaign',
            description: 'Parent campaign name that this location performance data belongs to',
            aggregation: 'Grouped by campaign name',
            analysis: 'Campaign Attribution'
        },
        {
            key: 'cost',
            label: 'Cost',
            description: 'Total advertising spend for this specific location across all campaigns and ad groups',
            aggregation: 'Sum of all costs for this location',
            analysis: 'Geographic Cost Distribution'
        },
        {
            key: 'avgCost',
            label: 'Avg Cost',
            description: 'Average cost per conversion or action for this location, calculated by dividing total cost by conversions',
            aggregation: 'Average across all transactions',
            analysis: 'Location Cost Efficiency'
        },
        {
            key: 'avgCpc',
            label: 'Avg CPC',
            description: 'Average cost per click for this location, showing how much you pay per user click (total cost / total clicks)',
            aggregation: 'Weighted average based on clicks',
            analysis: 'Geographic Click Cost Efficiency'
        },
        {
            key: 'conversions',
            label: 'Conversions',
            description: 'Total number of completed conversion actions (purchases, sign-ups, downloads) from users in this location',
            aggregation: 'Sum of all conversion events',
            analysis: 'Geographic Conversion Volume'
        },
        {
            key: 'ctr',
            label: 'CTR',
            description: 'Click-through rate: percentage of ad impressions that received clicks in this location (clicks / impressions)',
            aggregation: 'Weighted average based on impressions',
            analysis: 'Geographic Ad Relevance'
        },
        {
            key: 'interactions',
            label: 'Interactions',
            description: 'Total number of user engagements with ads in this location (clicks, views, form submissions, etc.)',
            aggregation: 'Sum of all interaction events',
            analysis: 'Geographic Engagement Volume'
        },
        {
            key: 'interactionsRate',
            label: 'Interactions Rate',
            description: 'Percentage of ad impressions that resulted in user interactions for this location (interactions / impressions)',
            aggregation: 'Weighted average based on impressions',
            analysis: 'Geographic Engagement Quality'
        },
        {
            key: 'clicks',
            label: 'Clicks',
            description: 'Total number of clicks on ads from users in this geographic location',
            aggregation: 'Sum of all click events',
            analysis: 'Geographic Traffic Volume'
        },
    ];

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading locations...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Location Performance</h2>
                    <p>Compare results across geographic markets. Identify high-value regions, understand local performance differences, and allocate budget to areas with the strongest returns</p>
                    {selectedFilter && selectedFilter.type === 'location' && (
                        <div className="filter-badge">
                            Filtered by: <strong>{selectedFilter.value}</strong>
                            <button onClick={clearFilters} className="clear-badge">
                                <X size={14} />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="view-controls">
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search locations or campaigns..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-secondary" onClick={handleExportCSV}>
                        <Download size={18} />
                        Export CSV
                    </button>
                    {searchTerm && (
                        <button className="btn-secondary" onClick={clearFilters}>
                            <X size={18} />
                            Clear
                        </button>
                    )}
                </div>
            </div>

            <div className="data-table-card">
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                {getColumnMetadata().map((col) => (
                                    <th key={col.key}>
                                        <div className="column-header">
                                            <span>{col.label}</span>
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={14} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <div className="tooltip-row">
                                                        <strong>Description:</strong> {col.description}
                                                    </div>
                                                    <div className="tooltip-row">
                                                        <strong>Aggregation:</strong> {col.aggregation}
                                                    </div>
                                                    <div className="tooltip-row">
                                                        <strong>Analysis Type:</strong> {col.analysis}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLocations.map((location, index) => (
                                <tr key={index}>
                                    <td className="location-cell">
                                        <MapPin size={14} />
                                        {location.location}
                                    </td>
                                    <td className="campaign-cell">{location.campaign}</td>
                                    <td className="highlight-cell">{formatValue(location.cost, 'currency')}</td>
                                    <td>{formatValue(location.avgCost, 'currency')}</td>
                                    <td>{formatValue(location.avgCpc, 'currency')}</td>
                                    <td>{formatValue(location.conversions, 'number', 2)}</td>
                                    <td>{formatValue(location.ctr, 'percent')}</td>
                                    <td>{formatValue(location.interactions, 'integer')}</td>
                                    <td>{formatValue(location.interactionsRate, 'percent')}</td>
                                    <td>{formatValue(location.clicks, 'integer')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Location Insights</h3>
                </div>
                <div className="clustering-empty">
                    <p>No insights available at this time.</p>
                </div>
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Representative Insights</h3>
                    <p>Sample locations showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
                </div>
                <div className="clustering-empty">
                    <p>No representative data available at this time.</p>
                </div>
            </div>
        </div>
    );
}

export default LocationView;
