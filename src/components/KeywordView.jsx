import { useState, useEffect } from 'react';
import { Search, Filter, Download, Hash, X, Info } from 'lucide-react';
import { fetchKeywords } from '../lib/api';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function KeywordView({ selectedFilter, onClearFilter }) {
    const [keywords, setKeywords] = useState([]);
    const [filteredKeywords, setFilteredKeywords] = useState([]);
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
        loadKeywords();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadKeywords();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, [selectedFilter]);

    useEffect(() => {
        if (selectedFilter && selectedFilter.type === 'keyword') {
            setSearchTerm(selectedFilter.value);
        }
    }, [selectedFilter]);

    useEffect(() => {
        filterKeywords();
    }, [searchTerm, keywords]);

    const loadKeywords = async () => {
        try {
            const data = await fetchKeywords({ limit: 50, order_by: 'cost' });

            let keywordArray = (data || []).map(k => ({
                keyword: k.keyword || '',
                keywordId: k.keyword_id || '',
                campaign: k.campaign || '',
                cost: k.cost ? parseFloat(k.cost) : 0,
                avgCost: k.avgcost ? parseFloat(k.avgcost) : 0,
                avgCpc: k.avgcpc ? parseFloat(k.avgcpc) : 0,
                conversions: k.conversions ? parseFloat(k.conversions) : 0,
                conversionValue: k.convvalue ? parseFloat(k.convvalue) : 0,
                interactions: k.interactions ? parseFloat(k.interactions) : 0,
                interactionsRate: k.interactionrate ? parseFloat(k.interactionrate) : 0,
                engagements: k.engagements ? parseFloat(k.engagements) : 0,
                engagementsRate: k.engagementrate ? parseFloat(k.engagementrate) : 0,
                ctr: k.ctr ? parseFloat(k.ctr) : 0,
                revenue: k.revenue ? parseFloat(k.revenue) : 0,
                clicks: k.clicks ? parseFloat(k.clicks) : 0,
                roas: k.roas ? parseFloat(k.roas) : 0,
                roi: 0
            }));

            if (selectedFilter && selectedFilter.type === 'keyword') {
                const filterVal = selectedFilter.value.toLowerCase();
                keywordArray = keywordArray.filter(k =>
                    k.keyword.toLowerCase().includes(filterVal)
                );
            }

            setKeywords(keywordArray);
            setFilteredKeywords(keywordArray);
            setSheetTypes([]);
        } catch (error) {
            console.error('Error loading keywords:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterKeywords = () => {
        let filtered = keywords;

        if (searchTerm) {
            filtered = filtered.filter(keyword =>
                (keyword.keywordId && keyword.keywordId.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.keyword && keyword.keyword.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.campaign && keyword.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        setFilteredKeywords(filtered.slice(0, 50));
    };

    const handleExportCSV = () => {
        const headers = getColumnMetadata().map(col => col.label);
        const rows = filteredKeywords.map(keyword => [
            keyword.keyword || '',
            keyword.keywordId || '',
            keyword.campaign || '',
            keyword.cost || 0,
            keyword.avgCost || 0,
            keyword.avgCpc || 0,
            keyword.conversions || 0,
            keyword.ctr || 0,
            keyword.interactions || 0,
            keyword.interactionsRate || 0,
            keyword.engagements || 0,
            keyword.engagementsRate || 0,
            keyword.revenue || 0,
            keyword.clicks || 0
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `keywords_${new Date().toISOString().split('T')[0]}.csv`);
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
        { key: 'keyword', label: 'Keyword', description: 'Search keyword used', aggregation: 'None', analysis: 'Identification' },
        { key: 'keywordId', label: 'Keyword ID', description: 'Unique keyword identifier', aggregation: 'None', analysis: 'Identification' },
        { key: 'campaign', label: 'Campaign', description: 'Associated campaign name', aggregation: 'None', analysis: 'Identification' },
        { key: 'cost', label: 'Cost', description: 'Total keyword advertising spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avgCost', label: 'Avg Cost', description: 'Average cost per action', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'avgCpc', label: 'Avg CPC', description: 'Average cost per click', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'conversions', label: 'Conversions', description: 'Total conversions achieved', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'interactions', label: 'Interactions', description: 'Total user interactions', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interactionsRate', label: 'Interactions Rate', description: 'Percentage of interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'User engagement count', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagementsRate', label: 'Engagements Rate', description: 'User engagement percentage', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'revenue', label: 'Revenue', description: 'Total revenue generated', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'clicks', label: 'Clicks', description: 'Total clicks on keyword', aggregation: 'SUM', analysis: 'Traffic Metrics' }
    ];

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading keywords...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Keyword Performance</h2>
                    <p>Measure search term effectiveness and cost efficiency. Discover which keywords drive conversions and which drain budget, so you can refine targeting and boost ROI</p>
                    {selectedFilter && selectedFilter.type === 'keyword' && (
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
                        placeholder="Search keywords, keyword IDs, campaigns..."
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
                            {filteredKeywords.map((keyword, index) => (
                                <tr key={index}>
                                    <td className="campaign-cell">{keyword.keyword || 'N/A'}</td>
                                    <td>{keyword.keywordId || 'N/A'}</td>
                                    <td className="campaign-cell">{keyword.campaign || 'N/A'}</td>
                                    <td className="highlight-cell">{formatValue(keyword.cost, 'currency')}</td>
                                    <td>{formatValue(keyword.avgCost, 'currency')}</td>
                                    <td>{formatValue(keyword.avgCpc, 'currency')}</td>
                                    <td>{formatValue(keyword.conversions, 'number', 2)}</td>
                                    <td>{formatValue(keyword.ctr, 'percent')}</td>
                                    <td>{formatValue(keyword.interactions, 'integer')}</td>
                                    <td>{formatValue(keyword.interactionsRate, 'percent')}</td>
                                    <td>{formatValue(keyword.engagements, 'integer')}</td>
                                    <td>{formatValue(keyword.engagementsRate, 'percent')}</td>
                                    <td className="revenue-cell">{formatValue(keyword.revenue, 'currency')}</td>
                                    <td>{formatValue(keyword.clicks, 'integer')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Keyword Insights</h3>
                </div>
                <div className="clustering-empty">
                    <p>No insights available at this time.</p>
                </div>
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Representative Insights</h3>
                    <p>Sample keywords showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
                </div>
                <div className="clustering-empty">
                    <p>No representative data available at this time.</p>
                </div>
            </div>
        </div>
    );
}

export default KeywordView;
