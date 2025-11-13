import { useState, useEffect } from 'react';
import { Search, Filter, Download, ExternalLink, X, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function AdView({ selectedFilter, onClearFilter }) {
    const [ads, setAds] = useState([]);
    const [filteredAds, setFilteredAds] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);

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
    }, [searchTerm, ads, selectedSheetType]);

    const loadAds = async () => {
        try {
            let query = supabase
                .from('ads')
                .select('*')
                .order('cost', { ascending: false });

            if (selectedFilter && selectedFilter.type === 'ad') {
                if (selectedFilter.roas) {
                    query = query.or(`ad_name.eq.${selectedFilter.value},ad_group.eq.${selectedFilter.value}`);
                } else {
                    query = query.ilike('ad_group', `%${selectedFilter.value}%`);
                }
            }

            const { data } = await query;

            const sheetTypeSet = new Set();
            data?.forEach(ad => {
                if (ad.sheet_types && Array.isArray(ad.sheet_types)) {
                    ad.sheet_types.forEach(type => sheetTypeSet.add(type));
                }
            });

            setAds(data || []);
            setFilteredAds(data || []);
            setSheetTypes(['All', ...Array.from(sheetTypeSet).sort()]);
        } catch (error) {
            console.error('Error loading ads:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterAds = () => {
        let expandedAds = [];

        ads.forEach(ad => {
            if (ad.sheet_types && ad.sheet_types.length > 0) {
                ad.sheet_types.forEach(sheetType => {
                    expandedAds.push({
                        ...ad,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedAds.push({
                    ...ad,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedAds;

        if (searchTerm) {
            filtered = filtered.filter(ad =>
                (ad.campaign && ad.campaign.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (ad.ad_name && ad.ad_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (ad.ad_group && ad.ad_group.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(ad => ad.sheet_type === selectedSheetType);
        }

        setFilteredAds(filtered);
    };

    const clearFilters = () => {
        setSelectedSheetType('All');
        setSearchTerm('');
        if (onClearFilter) {
            onClearFilter();
        }
    };

    const getColumnMetadata = () => [
        { key: 'campaign', label: 'Campaign', description: 'Campaign name identifier', aggregation: 'None', analysis: 'Identification' },
        { key: 'ad_name', label: 'Ad Name', description: 'Ad creative identifier', aggregation: 'None', analysis: 'Identification' },
        { key: 'ad_group', label: 'Ad Group', description: 'Ad group name', aggregation: 'None', analysis: 'Identification' },
        { key: 'cost', label: 'Cost', description: 'Total ad spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avg_cost', label: 'Avg Cost', description: 'Average cost per action', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'conv_value', label: 'Conv Value', description: 'Total conversion value', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'interactions', label: 'Interactions', description: 'Total user interactions', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interaction_rate', label: 'Interaction Rate', description: 'Percentage of interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'User engagement count', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagement_rate', label: 'Engagement Rate', description: 'User engagement percentage', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'conversions', label: 'Conversions', description: 'Total conversions achieved', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'revenue', label: 'Revenue', description: 'Total revenue generated', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'roas', label: 'ROAS', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
        { key: 'impressions', label: 'Impr', description: 'Total impressions received', aggregation: 'SUM', analysis: 'Visibility Metrics' },
        { key: 'clicks', label: 'Clicks', description: 'Total clicks received', aggregation: 'SUM', analysis: 'Traffic Metrics' },
        { key: 'conversions_by_conv_time', label: 'Conversions by Conv Time', description: 'Time-based conversion count', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'final_url', label: 'Final URL', description: 'Landing page URL', aggregation: 'None', analysis: 'Configuration' },
        { key: 'global_average', label: 'Global Average', description: 'Global benchmark average', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'global_avg_engagements', label: 'Global Avg Engagements', description: 'Global average engagement value', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'min_expenseindex', label: 'Min ExpenseIndex', description: 'Minimum expense trend index', aggregation: 'MIN', analysis: 'Trend Analysis' },
        { key: 'global_avg_cost', label: 'Global Avg Cost', description: 'Above global average cost', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'max_expenseindex', label: 'Max ExpenseIndex', description: 'Maximum expense trend index', aggregation: 'MAX', analysis: 'Trend Analysis' },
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
                    <p>Detailed insights into individual ad performance</p>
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
                <div className="control-buttons">
                    <button className="btn-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <Filter size={18} />
                        Filters
                    </button>
                    {(selectedSheetType !== 'All' || searchTerm) && (
                        <button className="btn-secondary" onClick={clearFilters}>
                            <X size={18} />
                            Clear
                        </button>
                    )}
                    <button className="btn-primary">
                        <Download size={18} />
                        Export
                    </button>
                </div>
            </div>

            {showFilters && (
                <div className="filter-panel">
                    <div className="filter-group">
                        <label>Sheet Type:</label>
                        <select value={selectedSheetType} onChange={(e) => setSelectedSheetType(e.target.value)}>
                            {sheetTypes.map(type => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            <div className="data-table-card">
                <div className="table-stats">
                    <span className="table-total">
                        Total Revenue: ${filteredAds.reduce((sum, a) => sum + (parseFloat(a.revenue) || 0), 0).toFixed(2)}
                    </span>
                </div>
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                {getColumnMetadata().map((col) => (
                                    <th key={col.key}>
                                        <div className="column-header">
                                            <span>{col.label}</span>
                                            <div className="info-icon-wrapper">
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
                                    <td className="campaign-cell">{ad.campaign}</td>
                                    <td>{ad.ad_name || 'N/A'}</td>
                                    <td>{ad.ad_group || 'N/A'}</td>
                                    <td className="highlight-cell">{formatValue(ad.cost, 'currency')}</td>
                                    <td>{formatValue(ad.avg_cost, 'currency')}</td>
                                    <td>{formatValue(ad.conv_value, 'currency')}</td>
                                    <td>{formatValue(ad.interactions, 'integer')}</td>
                                    <td>{formatValue(ad.interaction_rate, 'percent')}</td>
                                    <td>{formatValue(ad.engagements, 'integer')}</td>
                                    <td>{formatValue(ad.engagement_rate, 'percent')}</td>
                                    <td>{formatValue(ad.ctr, 'percent')}</td>
                                    <td>{formatValue(ad.conversions, 'number')}</td>
                                    <td className="revenue-cell">{formatValue(ad.revenue, 'currency')}</td>
                                    <td className="highlight-cell">{formatValue(ad.roas, 'number', 2)}</td>
                                    <td>{formatValue(ad.impressions, 'integer')}</td>
                                    <td>{formatValue(ad.clicks, 'integer')}</td>
                                    <td>{formatValue(ad.conversions_by_conv_time, 'number')}</td>
                                    <td>
                                        {ad.final_url && ad.final_url !== 'N/A' ? (
                                            <a
                                                href={ad.final_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="url-link"
                                                title={ad.final_url}
                                            >
                                                <ExternalLink size={16} />
                                            </a>
                                        ) : (
                                            'N/A'
                                        )}
                                    </td>
                                    <td>{formatValue(ad.global_average, 'number')}</td>
                                    <td>{formatValue(ad.global_avg_engagements, 'number')}</td>
                                    <td>{formatValue(ad.min_expenseindex, 'number')}</td>
                                    <td>{formatBoolean(ad.global_avg_cost)}</td>
                                    <td>{formatValue(ad.max_expenseindex, 'number')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default AdView;
