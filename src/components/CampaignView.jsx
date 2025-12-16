import { useState, useEffect } from 'react';
import { Search, Filter, Download, X, Info, Network } from 'lucide-react';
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
    const [showClustering, setShowClustering] = useState(false);
    const [clusters, setClusters] = useState([]);
    const [clusteringLoading, setClusteringLoading] = useState(false);
    const [expandedClusters, setExpandedClusters] = useState({});

    const handleTooltipPosition = (e) => {
        const tooltip = e.currentTarget.querySelector('.metric-tooltip');
        if (tooltip) {
            tooltip.style.opacity = '1';
            tooltip.style.visibility = 'visible';
        }
    };

    const handleTooltipHide = (e) => {
        const tooltip = e.currentTarget.querySelector('.metric-tooltip');
        if (tooltip) {
            tooltip.style.opacity = '0';
            tooltip.style.visibility = 'hidden';
        }
    };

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

        const significantCampaigns = filtered.filter(c => {
            const cost = c.cost || 0;
            const revenue = c.revenue || 0;
            return cost >= 100 || revenue >= 100;
        });

        const campaignsToSort = significantCampaigns.length >= 20 ? significantCampaigns : filtered;

        campaignsToSort.sort((a, b) => {
            const roasA = a.roas || 0;
            const roasB = b.roas || 0;
            const costA = a.cost || 0;
            const costB = b.cost || 0;
            const revenueA = a.revenue || 0;
            const revenueB = b.revenue || 0;

            if (roasB !== roasA) {
                return roasB - roasA;
            }

            if (revenueB !== revenueA) {
                return revenueB - revenueA;
            }

            return costB - costA;
        });

        const top20 = campaignsToSort.slice(0, 20);

        setFilteredCampaigns(top20);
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
            const response = await fetch('/data/clustered_campaigns.csv');

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const csvText = await response.text();
            const lines = csvText.split('\n').map(line => line.replace(/\r/g, ''));

            if (lines.length <= 1) {
                throw new Error('CSV file is empty or has no data rows');
            }

            const clusterMap = new Map();

            for (let i = 1; i < lines.length; i++) {
                if (!lines[i].trim()) continue;

                const values = lines[i].split(',');
                const campaignName = values[0]?.trim();
                const cluster = values[1]?.trim();
                const cost = parseFloat(values[4]) || 0;
                const roas = parseFloat(values[5]) || 0;
                const ctr = parseFloat(values[6]) || 0;
                const conversions = parseFloat(values[7]) || 0;
                const avgCost = parseFloat(values[8]) || 0;
                const clusterLabel = values[9]?.trim() || `Cluster ${cluster}`;

                if (!campaignName || !cluster) continue;

                if (!clusterMap.has(cluster)) {
                    clusterMap.set(cluster, {
                        name: clusterLabel,
                        description: `Performance cluster ${cluster} for campaigns`,
                        characteristics: ['Data from CSV analysis'],
                        recommendation: 'Review campaigns in this cluster for optimization opportunities',
                        campaigns: []
                    });
                }

                clusterMap.get(cluster).campaigns.push({
                    name: campaignName,
                    cost: cost,
                    roas: roas,
                    ctr: ctr,
                    conversions: conversions,
                    avgCost: avgCost,
                    revenue: cost * roas,
                    clicks: null,
                    engagementRate: null
                });
            }

            console.log(`Created ${clusterMap.size} clusters from ${lines.length - 1} CSV rows`);

            const clustersArray = Array.from(clusterMap.values());
            setClusters(clustersArray);
        } catch (error) {
            console.error('Error loading clusters:', error);
            alert(`Failed to load clustering data: ${error.message}`);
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
        { key: 'campaign', label: 'Campaign', description: 'Strategic initiative identifier for budget allocation tracking and performance isolation', aggregation: 'None', analysis: 'Identification' },
        { key: 'clicks', label: 'Clicks', description: 'User intent signal volume indicating ad relevance and audience targeting precision', aggregation: 'SUM', analysis: 'Traffic Metrics' },
        { key: 'cost', label: 'Cost', description: 'Capital deployed measuring investment concentration and bidding strategy effectiveness', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avgCost', label: 'Avg Cost', description: 'Per-action acquisition efficiency revealing bid optimization opportunities and market competitiveness', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'convValue', label: 'Conv Value', description: 'Attributed revenue potential quantifying downstream conversion quality and customer value', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'interactions', label: 'Interactions', description: 'Engagement depth indicator measuring creative resonance beyond initial click response', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interactionRate', label: 'Interaction Rate', description: 'Normalized engagement propensity exposing messaging effectiveness and audience qualification', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'Active participation count reflecting creative hook strength and user journey commitment', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagementRate', label: 'Engagement Rate', description: 'Interaction density metric revealing content-audience fit and attention capture efficiency', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'ctr', label: 'CTR', description: 'Ad compelling power ratio measuring relevance perception and copy-creative synergy impact', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'conversions', label: 'Conversions', description: 'Goal completion volume validating funnel effectiveness and audience purchase intent alignment', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'revenue', label: 'Revenue', description: 'Monetization output demonstrating commercial viability and customer lifetime value trajectory', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'avgCpc', label: 'Avg CPC', description: 'Click acquisition cost benchmark revealing competitive positioning and quality score impact', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'roas', label: 'ROAS', description: 'Revenue multiplier efficiency quantifying investment return velocity and profit margin sustainability', aggregation: 'AVG', analysis: 'ROI Analysis' },
        { key: 'globalAverage', label: 'Global Average', description: 'Portfolio-wide performance baseline enabling relative efficiency assessment and outlier detection', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'globalAvgCost', label: 'Global Avg Cost', description: 'Above-benchmark cost flag highlighting premium spend zones requiring optimization scrutiny', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'globalAvgEngagement', label: 'Global Avg Engagement', description: 'Above-benchmark engagement indicator identifying high-resonance creative and audience combinations', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'minExpenseIndex', label: 'Min ExpenseIndex', description: 'Spending floor threshold revealing cost volatility range and budget pacing predictability', aggregation: 'MIN', analysis: 'Trend Analysis' },
        { key: 'maxExpenseIndex', label: 'Max ExpenseIndex', description: 'Spending ceiling threshold exposing peak investment periods and scaling capacity limits', aggregation: 'MAX', analysis: 'Trend Analysis' },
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
                    <p>Evaluate campaign-level results across all your initiatives. Track spending patterns, conversion rates, and engagement metrics to optimize budget allocation and improve overall ROI</p>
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
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={14} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Cluster Name:</strong> Machine-learned performance cohort aggregating campaigns exhibiting convergent ROI signatures, spend behaviors, and conversion dynamics
                                                </div>
                                            </div>
                                        </div>
                                        <span className="cluster-count">{cluster.campaigns.length} campaigns</span>
                                    </div>
                                    <p className="cluster-description">{cluster.description}</p>

                                    <div className="cluster-characteristics">
                                        <div className="cluster-section-header">
                                            <strong>Characteristics:</strong>
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Characteristics:</strong> Defining performance attributes revealing shared efficiency patterns, cost structures, and engagement thresholds distinguishing this cohort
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
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Recommendation:</strong> Strategic optimization pathways targeting bid adjustments, creative refresh cycles, and budget reallocation opportunities specific to this performance cohort
                                                </div>
                                            </div>
                                        </div>
                                        <p>{cluster.recommendation}</p>
                                    </div>

                                    <div className="cluster-campaigns">
                                        <div className="cluster-section-header">
                                            <strong>Campaigns in this cluster:</strong>
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Campaigns List:</strong> Constituent initiatives within this performance cohort ranked by investment magnitude and revenue multiplication efficiency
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
                    <span className="table-total">Total Spend: €{filteredCampaigns.reduce((sum, c) => sum + (c.cost || 0), 0).toFixed(2)}</span>
                </div>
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
