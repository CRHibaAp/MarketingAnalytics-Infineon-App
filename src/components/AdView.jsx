import { useState, useEffect } from 'react';
import { Search, Download, ExternalLink, X, Info } from 'lucide-react';
import { fetchAds } from '../lib/api';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function AdView({ selectedFilter, onClearFilter }) {
    const [ads, setAds] = useState([]);
    const [filteredAds, setFilteredAds] = useState([]);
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
        loadAds();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadAds();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, [selectedFilter]);

    useEffect(() => {
        if (selectedFilter && selectedFilter.type === 'ad') {
            setSearchTerm(selectedFilter.value);
        }
    }, [selectedFilter]);

    useEffect(() => {
        filterAds();
    }, [searchTerm, ads]);

    const loadAds = async () => {
        try {
            const data = await fetchAds({ limit: 50, order_by: 'cost' });

            let adArray = (data || []).map(a => ({
                adName: a.ad_name || '',
                adGroup: a.ad_group || '',
                campaign: a.campaign || '',
                cost: a.cost ? parseFloat(a.cost) : 0,
                avgCost: a.avg_cost ? parseFloat(a.avg_cost) : 0,
                conversion: a.conversions ? parseFloat(a.conversions) : 0,
                conversionValue: a.conv_value ? parseFloat(a.conv_value) : 0,
                interactions: a.interactions ? parseFloat(a.interactions) : 0,
                interactionsRate: a.interaction_rate ? parseFloat(a.interaction_rate) : 0,
                engagements: a.engagements ? parseFloat(a.engagements) : 0,
                engagementsRate: a.engagement_rate ? parseFloat(a.engagement_rate) : 0,
                ctr: a.ctr ? parseFloat(a.ctr) : 0,
                revenue: a.revenue ? parseFloat(a.revenue) : 0,
                roas: a.roas ? parseFloat(a.roas) : 0,
                roi: 0
            }));

            if (selectedFilter && selectedFilter.type === 'ad') {
                const filterVal = selectedFilter.value.toLowerCase();
                adArray = adArray.filter(a =>
                    a.adName.toLowerCase().includes(filterVal) ||
                    a.adGroup.toLowerCase().includes(filterVal)
                );
            }

            setAds(adArray);
            setFilteredAds(adArray);
        } catch (error) {
            console.error('Error loading ads:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterAds = () => {
        let filtered = ads;

        if (searchTerm) {
            filtered = filtered.filter(ad =>
                (ad.campaign && ad.campaign.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (ad.adName && ad.adName.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (ad.adGroup && ad.adGroup.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        setFilteredAds(filtered.slice(0, 50));
    };

    const handleExportCSV = () => {
        const headers = getColumnMetadata().map(col => col.label);
        const rows = filteredAds.map(ad => [
            ad.adName || '',
            ad.adGroup || '',
            ad.campaign || '',
            ad.cost || 0,
            ad.avgCost || 0,
            ad.conversion || 0,
            ad.ctr || 0,
            ad.interactions || 0,
            ad.interactionsRate || 0,
            ad.engagements || 0,
            ad.engagementsRate || 0,
            ad.revenue || 0
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `ads_${new Date().toISOString().split('T')[0]}.csv`);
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
        { key: 'adName', label: 'Ad Name', description: 'Unique identifier for the specific ad creative', aggregation: 'None', analysis: 'Identification' },
        { key: 'adGroup', label: 'Ad Group', description: 'The ad group organizing related ads together', aggregation: 'None', analysis: 'Identification' },
        { key: 'campaign', label: 'Campaign', description: 'The parent campaign name that this ad belongs to', aggregation: 'None', analysis: 'Identification' },
        { key: 'cost', label: 'Cost', description: 'Total advertising expenditure for this ad', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avgCost', label: 'Avg Cost', description: 'Average cost per user action or conversion', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'conversion', label: 'Conversion', description: 'Total number of completed conversion actions', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate: percentage of impressions that resulted in clicks', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'interactions', label: 'Interactions', description: 'Total number of user interactions with the ad', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interactionsRate', label: 'Interactions Rate', description: 'Percentage of impressions that resulted in interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'Number of meaningful user engagements with ad content', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagementsRate', label: 'Engagements Rate', description: 'Percentage of impressions that resulted in engagements', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'revenue', label: 'Revenue', description: 'Total revenue attributed to this ad', aggregation: 'SUM', analysis: 'Revenue Analysis' }
    ];

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading ads...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Ad Performance</h2>
                    <p>Analyze individual ad creative performance. Compare engagement rates, conversion metrics, and cost efficiency to identify winning ad variations and eliminate underperformers</p>
                    {selectedFilter && selectedFilter.type === 'ad' && (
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
                        placeholder="Search ads, campaigns, or ad groups..."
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
                            {filteredAds.map((ad, index) => (
                                <tr key={index}>
                                    <td>{ad.adName || 'N/A'}</td>
                                    <td>{ad.adGroup || 'N/A'}</td>
                                    <td className="campaign-cell">{ad.campaign}</td>
                                    <td className="highlight-cell">{formatValue(ad.cost, 'currency')}</td>
                                    <td>{formatValue(ad.avgCost, 'currency')}</td>
                                    <td>{formatValue(ad.conversion, 'number', 2)}</td>
                                    <td>{formatValue(ad.ctr, 'percent')}</td>
                                    <td>{formatValue(ad.interactions, 'integer')}</td>
                                    <td>{formatValue(ad.interactionsRate, 'percent')}</td>
                                    <td>{formatValue(ad.engagements, 'integer')}</td>
                                    <td>{formatValue(ad.engagementsRate, 'percent')}</td>
                                    <td className="revenue-cell">{formatValue(ad.revenue, 'currency')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Ad Insights</h3>
                </div>
                <div className="clustering-empty">
                    <p>No insights available at this time.</p>
                </div>
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Representative Insights</h3>
                    <p>Sample ads showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
                </div>
                <div className="clustering-empty">
                    <p>No representative data available at this time.</p>
                </div>
            </div>
        </div>
    );
}

export default AdView;
