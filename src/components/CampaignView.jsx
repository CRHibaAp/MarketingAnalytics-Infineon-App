import { useState, useEffect } from 'react';
import { Search, Filter, Download, X, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function CampaignView({ selectedFilter, onClearFilter }) {
    const [campaigns, setCampaigns] = useState([]);
    const [filteredCampaigns, setFilteredCampaigns] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);

    useEffect(() => {
        loadCampaigns();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadCampaigns();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, [selectedFilter]);

    useEffect(() => {
        if (selectedFilter && selectedFilter.type === 'campaign') {
            setSearchTerm(selectedFilter.value);
        }
    }, [selectedFilter]);

    useEffect(() => {
        filterCampaigns();
    }, [searchTerm, campaigns, selectedSheetType]);

    const loadCampaigns = async () => {
        try {
            let query = supabase
                .from('campaigns')
                .select('*')
                .order('cost', { ascending: false });

            if (selectedFilter && selectedFilter.type === 'campaign') {
                if (selectedFilter.roas) {
                    query = query.eq('campaign', selectedFilter.value);
                } else {
                    query = query.ilike('campaign', `%${selectedFilter.value}%`);
                }
            }

            const { data } = await query;

            const sheetTypeSet = new Set();

            data?.forEach(campaign => {
                if (campaign.sheet_types && Array.isArray(campaign.sheet_types)) {
                    campaign.sheet_types.forEach(type => sheetTypeSet.add(type));
                }
            });

            const campaignArray = data?.map(c => ({
                campaign_id: c.campaign_id || null,
                name: c.campaign,
                clicks: parseInt(c.clicks) || 0,
                cost: parseFloat(c.cost) || 0,
                avgCost: parseFloat(c.avgcost) || 0,
                convValue: parseFloat(c.convvalue) || 0,
                interactions: parseInt(c.interactions) || 0,
                interactionRate: parseFloat(c.interactionrate) || 0,
                engagements: parseInt(c.engagements) || 0,
                engagementRate: parseFloat(c.engagementrate) || 0,
                ctr: parseFloat(c.ctr) || 0,
                conversions: parseFloat(c.conversions) || 0,
                revenue: parseFloat(c.revenue) || 0,
                avgCpc: parseFloat(c.avgcpc) || 0,
                roas: c.roas ? parseFloat(c.roas) : null,
                globalAverage: c.global_average ? parseFloat(c.global_average) : null,
                globalAvgCost: c.global_avg_cost !== null && c.global_avg_cost !== undefined ? c.global_avg_cost : null,
                globalAvgEngagement: c.global_avg_engagement !== null && c.global_avg_engagement !== undefined ? c.global_avg_engagement : null,
                sheet_types: c.sheet_types || [],
                maxExpenseIndex: c.max_expenseindex ? parseFloat(c.max_expenseindex) : null,
                minExpenseIndex: c.min_expenseindex ? parseFloat(c.min_expenseindex) : null
            })) || [];

            setCampaigns(campaignArray);
            setFilteredCampaigns(campaignArray);
            setSheetTypes(['All', ...Array.from(sheetTypeSet).sort()]);
        } catch (error) {
            console.error('Error loading campaigns:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterCampaigns = () => {
        let expandedCampaigns = [];

        campaigns.forEach(campaign => {
            if (campaign.sheet_types && campaign.sheet_types.length > 0) {
                campaign.sheet_types.forEach(sheetType => {
                    expandedCampaigns.push({
                        ...campaign,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedCampaigns.push({
                    ...campaign,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedCampaigns;

        if (searchTerm) {
            filtered = filtered.filter(campaign =>
                campaign.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(campaign =>
                campaign.sheet_type === selectedSheetType
            );
        }

        setFilteredCampaigns(filtered);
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
        { key: 'clicks', label: 'Clicks', description: 'Total number of clicks received', aggregation: 'SUM', analysis: 'Traffic Metrics' },
        { key: 'cost', label: 'Cost', description: 'Total advertising spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avgCost', label: 'Avg Cost', description: 'Average cost per action', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'convValue', label: 'Conv Value', description: 'Total conversion value', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'interactions', label: 'Interactions', description: 'Total user interactions', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interactionRate', label: 'Interaction Rate', description: 'Percentage of interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'Total engagement count', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagementRate', label: 'Engagement Rate', description: 'User engagement percentage', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'conversions', label: 'Conversions', description: 'Total conversions achieved', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'revenue', label: 'Revenue', description: 'Total revenue generated', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'avgCpc', label: 'Avg CPC', description: 'Average cost per click', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'roas', label: 'ROAS', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
        { key: 'globalAverage', label: 'Global Average', description: 'Global benchmark average', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'globalAvgCost', label: 'Global Avg Cost', description: 'Above global average cost', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'globalAvgEngagement', label: 'Global Avg Engagement', description: 'Above global average engagement', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'minExpenseIndex', label: 'Min ExpenseIndex', description: 'Minimum expense trend index', aggregation: 'MIN', analysis: 'Trend Analysis' },
        { key: 'maxExpenseIndex', label: 'Max ExpenseIndex', description: 'Maximum expense trend index', aggregation: 'MAX', analysis: 'Trend Analysis' },
    ];

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading campaigns...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Campaign Performance</h2>
                    <p>Analyze performance across all campaigns</p>
                    {selectedFilter && selectedFilter.type === 'campaign' && (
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
                        placeholder="Search campaigns..."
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
                    <span className="table-total">Total Spend: €{campaigns.reduce((sum, c) => sum + c.cost, 0).toFixed(2)}</span>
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
                            {filteredCampaigns.map((campaign, index) => (
                                <tr key={index}>
                                    <td className="campaign-cell">{campaign.name}</td>
                                    <td>{formatValue(campaign.clicks, 'integer')}</td>
                                    <td className="highlight-cell">{formatValue(campaign.cost, 'currency')}</td>
                                    <td>{formatValue(campaign.avgCost, 'currency')}</td>
                                    <td>{formatValue(campaign.convValue, 'currency')}</td>
                                    <td>{formatValue(campaign.interactions, 'integer')}</td>
                                    <td>{formatValue(campaign.interactionRate, 'percent')}</td>
                                    <td>{formatValue(campaign.engagements, 'integer')}</td>
                                    <td>{formatValue(campaign.engagementRate, 'percent')}</td>
                                    <td>{formatValue(campaign.ctr, 'percent')}</td>
                                    <td>{formatValue(campaign.conversions, 'number', 1)}</td>
                                    <td className="revenue-cell">{formatValue(campaign.revenue, 'currency')}</td>
                                    <td>{formatValue(campaign.avgCpc, 'currency')}</td>
                                    <td className="highlight-cell">{formatValue(campaign.roas, 'number', 2)}</td>
                                    <td>{formatValue(campaign.globalAverage, 'number')}</td>
                                    <td>{formatBoolean(campaign.globalAvgCost)}</td>
                                    <td>{formatBoolean(campaign.globalAvgEngagement)}</td>
                                    <td>{formatValue(campaign.minExpenseIndex, 'number')}</td>
                                    <td>{formatValue(campaign.maxExpenseIndex, 'number')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default CampaignView;
