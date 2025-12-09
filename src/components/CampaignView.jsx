import { useState, useEffect } from 'react';
import { Search, Filter, Download, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import ViewSuggestions from './ViewSuggestions';
import './TableView.css';

function CampaignView({ selectedFilter, onClearFilter }) {
    const [campaigns, setCampaigns] = useState([]);
    const [filteredCampaigns, setFilteredCampaigns] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);
    const [showClustering, setShowClustering] = useState(false);
    const [clusters, setClusters] = useState([]);
    const [clusteringLoading, setClusteringLoading] = useState(false);
    const [expandedClusters, setExpandedClusters] = useState({});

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
                .order('cost', { ascending: false })
                .limit(1000);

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
                clicks: c.clicks ? parseInt(c.clicks) : null,
                cost: c.cost ? parseFloat(c.cost) : null,
                avgCost: c.avgcost ? parseFloat(c.avgcost) : null,
                convValue: c.convvalue ? parseFloat(c.convvalue) : null,
                interactions: c.interactions ? parseInt(c.interactions) : null,
                interactionRate: c.interactionrate ? parseFloat(c.interactionrate) : null,
                engagements: c.engagements ? parseInt(c.engagements) : null,
                engagementRate: c.engagementrate ? parseFloat(c.engagementrate) : null,
                ctr: c.ctr ? parseFloat(c.ctr) : null,
                conversions: c.conversions ? parseFloat(c.conversions) : null,
                revenue: c.revenue ? parseFloat(c.revenue) : null,
                avgCpc: c.avgcpc ? parseFloat(c.avgcpc) : null,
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

    const handleClustering = async () => {
        setClusteringLoading(true);
        setShowClustering(true);
        setExpandedClusters({});

        try {
            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/campaign-clustering`;

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Failed to fetch clustering data');
            }

            const data = await response.json();
            setClusters(data.clusters || []);
        } catch (error) {
            console.error('Error fetching clusters:', error);
            setClusters([]);
        } finally {
            setClusteringLoading(false);
        }
    };

    const handleExpandCluster = (clusterIndex) => {
        setExpandedClusters(prev => ({
            ...prev,
            [clusterIndex]: (prev[clusterIndex] || 5) + 5
        }));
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

    const handleSuggestionClick = (suggestion) => {
        window.dispatchEvent(new CustomEvent('openChatWithQuery', { detail: suggestion }));
    };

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

            <ViewSuggestions viewType="campaign" onSuggestionClick={handleSuggestionClick} />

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
                    <button className="btn-secondary" onClick={handleClustering}>
                        <Network size={18} />
                        Clustering
                    </button>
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

            {showClustering && (
                <div className="clustering-panel">
                    <div className="clustering-header">
                        <h3>Campaign Clusters</h3>
                        <button className="close-button" onClick={() => setShowClustering(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    {clusteringLoading ? (
                        <div className="clustering-loading">
                            <div className="spinner"></div>
                            <p>Analyzing campaigns and creating clusters...</p>
                        </div>
                    ) : clusters.length > 0 ? (
                        <div className="clusters-grid">
                            {clusters.map((cluster, index) => (
                                <div key={index} className="cluster-card">
                                    <div className="cluster-header">
                                        <div className="cluster-title-group">
                                            <h4>{cluster.name}</h4>
                                            <div className="info-icon-wrapper">
                                                <Info size={14} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Cluster Name:</strong> A descriptive label grouping similar campaigns based on their performance patterns and metrics
                                                </div>
                                            </div>
                                        </div>
                                        <span className="cluster-count">{cluster.campaigns.length} campaigns</span>
                                    </div>
                                    <p className="cluster-description">{cluster.description}</p>

                                    <div className="cluster-characteristics">
                                        <div className="cluster-section-header">
                                            <strong>Characteristics:</strong>
                                            <div className="info-icon-wrapper">
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Characteristics:</strong> Key performance indicators and metrics that define this cluster's behavior
                                                </div>
                                            </div>
                                        </div>
                                        <ul>
                                            {cluster.characteristics.map((char, i) => (
                                                <li key={i}>{char}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="cluster-recommendation">
                                        <div className="cluster-section-header">
                                            <strong>Recommendation:</strong>
                                            <div className="info-icon-wrapper">
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Recommendation:</strong> Actionable insights and suggested optimization strategies for campaigns in this cluster
                                                </div>
                                            </div>
                                        </div>
                                        <p>{cluster.recommendation}</p>
                                    </div>

                                    <div className="cluster-campaigns">
                                        <div className="cluster-section-header">
                                            <strong>Campaigns in this cluster:</strong>
                                            <div className="info-icon-wrapper">
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Campaigns List:</strong> All campaigns belonging to this cluster, showing their cost and ROAS performance
                                                </div>
                                            </div>
                                        </div>
                                        <div className="campaign-list">
                                            {cluster.campaigns.slice(0, expandedClusters[index] || 5).map((campaign, i) => (
                                                <div key={i} className="campaign-item">
                                                    <span className="campaign-name">{campaign.name}</span>
                                                    <span className="campaign-metrics">
                                                        {formatValue(campaign.cost, 'currency')} •
                                                        {campaign.roas ? ` ROAS: ${formatValue(campaign.roas, 'number', 2)}` : ' No ROAS'}
                                                    </span>
                                                </div>
                                            ))}
                                            {cluster.campaigns.length > (expandedClusters[index] || 5) && (
                                                <button
                                                    className="campaign-item more"
                                                    onClick={() => handleExpandCluster(index)}
                                                >
                                                    +{Math.min(5, cluster.campaigns.length - (expandedClusters[index] || 5))} more campaigns
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="clustering-empty">
                            <p>No clusters found. Please try again.</p>
                        </div>
                    )}
                </div>
            )}

            <div className="data-table-card">
                <div className="table-stats">
                    <span className="table-total">Total Spend: €{campaigns.reduce((sum, c) => sum + (c.cost || 0), 0).toFixed(2)}</span>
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
