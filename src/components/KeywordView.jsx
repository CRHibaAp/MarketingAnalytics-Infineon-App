import { useState, useEffect } from 'react';
import { Search, Filter, Download, Hash, X, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function KeywordView({ selectedFilter, onClearFilter }) {
    const [keywords, setKeywords] = useState([]);
    const [filteredKeywords, setFilteredKeywords] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);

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
    }, [searchTerm, keywords, selectedSheetType]);

    const loadKeywords = async () => {
        try {
            // Hardcode all known sheet types for Keywords
            const allSheetTypes = [
                'AvgCost_Highest_GlobalAvg_False',
                'AvgCost_Highest_GlobalAvg_True',
                'AvgEngagement_Highest_GlobalAvg_False',
                'AvgEngagement_Highest_GlobalAvg_True',
                'Highest_Expense_Trend_Than500',
                'Lowest_Expense_Trend_Than500',
                'ROAS'
            ];

            // Get the filtered data for display
            let query = supabase
                .from('keywords')
                .select('*')
                .order('cost', { ascending: false })
                .limit(1000);

            if (selectedFilter && selectedFilter.type === 'keyword') {
                if (selectedFilter.roas) {
                    query = query.eq('keyword', selectedFilter.value);
                } else {
                    query = query.ilike('keyword', `%${selectedFilter.value}%`);
                }
            }

            const { data } = await query;

            setKeywords(data || []);
            setFilteredKeywords(data || []);
            setSheetTypes(['All', ...allSheetTypes]);
        } catch (error) {
            console.error('Error loading keywords:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterKeywords = () => {
        let expandedKeywords = [];

        keywords.forEach(keyword => {
            if (keyword.sheet_types && keyword.sheet_types.length > 0) {
                keyword.sheet_types.forEach(sheetType => {
                    expandedKeywords.push({
                        ...keyword,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedKeywords.push({
                    ...keyword,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedKeywords;

        if (searchTerm) {
            filtered = filtered.filter(keyword =>
                (keyword.keyword_id && keyword.keyword_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.keyword && keyword.keyword.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.campaign_id && keyword.campaign_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.campaign && keyword.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(keyword =>
                keyword.sheet_type === selectedSheetType
            );
        }

        setFilteredKeywords(filtered);
    };

    const clearFilters = () => {
        setSelectedSheetType('All');
        setSearchTerm('');
        if (onClearFilter) {
            onClearFilter();
        }
    };

    const getColumnMetadata = () => [
        { key: 'keyword', label: 'Keyword', description: 'Search keyword used', aggregation: 'None', analysis: 'Identification' },
        { key: 'campaign', label: 'Campaign', description: 'Associated campaign name', aggregation: 'None', analysis: 'Identification' },
        { key: 'cost', label: 'Cost', description: 'Total keyword advertising spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avgcost', label: 'Avg Cost', description: 'Average cost per action', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'convvalue', label: 'Conv Value', description: 'Total conversion value', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'interactions', label: 'Interactions', description: 'Total user interactions', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interactionrate', label: 'Interaction Rate', description: 'Percentage of interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'User engagement count', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagementrate', label: 'Engagement Rate', description: 'User engagement percentage', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'conversions', label: 'Conversions', description: 'Total conversions achieved', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'revenue', label: 'Revenue', description: 'Total revenue generated', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'clicks', label: 'Clicks', description: 'Total clicks on keyword', aggregation: 'SUM', analysis: 'Traffic Metrics' },
        { key: 'roas', label: 'ROAS', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
        { key: 'global_average', label: 'Global Average', description: 'Global benchmark average', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'global_avg_cost', label: 'Global Avg Cost', description: 'Above global average cost', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'min_expenseindex', label: 'Min ExpenseIndex', description: 'Minimum expense trend index', aggregation: 'MIN', analysis: 'Trend Analysis' },
        { key: 'max_expenseindex', label: 'Max ExpenseIndex', description: 'Maximum expense trend index', aggregation: 'MAX', analysis: 'Trend Analysis' },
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
                    <p>Detailed keyword analytics and performance metrics</p>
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
                    <span className="table-total">Total Spend: ${filteredKeywords.reduce((sum, k) => sum + (parseFloat(k.cost) || 0), 0).toFixed(2)}</span>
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
                            {filteredKeywords.map((keyword, index) => (
                                <tr key={index}>
                                    <td className="campaign-cell">{keyword.keyword || 'N/A'}</td>
                                    <td className="campaign-cell">{keyword.campaign || 'N/A'}</td>
                                    <td className="highlight-cell">{formatValue(keyword.cost, 'currency')}</td>
                                    <td>{formatValue(keyword.avgcost, 'currency')}</td>
                                    <td>{formatValue(keyword.convvalue, 'currency')}</td>
                                    <td>{formatValue(keyword.interactions, 'integer')}</td>
                                    <td>{formatValue(keyword.interactionrate, 'percent')}</td>
                                    <td>{formatValue(keyword.engagements, 'integer')}</td>
                                    <td>{formatValue(keyword.engagementrate, 'percent')}</td>
                                    <td>{formatValue(keyword.ctr, 'percent')}</td>
                                    <td>{formatValue(keyword.conversions, 'number')}</td>
                                    <td className="revenue-cell">{formatValue(keyword.revenue, 'currency')}</td>
                                    <td>{formatValue(keyword.clicks, 'integer')}</td>
                                    <td className="highlight-cell">{formatValue(keyword.roas, 'number', 2)}</td>
                                    <td>{formatValue(keyword.global_average, 'number')}</td>
                                    <td>{formatBoolean(keyword.global_avg_cost)}</td>
                                    <td>{formatValue(keyword.min_expenseindex, 'number')}</td>
                                    <td>{formatValue(keyword.max_expenseindex, 'number')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default KeywordView;
