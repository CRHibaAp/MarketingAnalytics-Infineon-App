import { useState, useEffect } from 'react';
import { Search, Filter, Download, ExternalLink, X, Info, Network } from 'lucide-react';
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
                .order('cost', { ascending: false })
                .limit(1000);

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

        const significantAds = filtered.filter(ad => {
            const cost = parseFloat(ad.cost) || 0;
            const revenue = parseFloat(ad.revenue) || 0;
            return cost >= 50 || revenue >= 50;
        });

        const adsToSort = significantAds.length >= 20 ? significantAds : filtered;

        adsToSort.sort((a, b) => {
            const roasA = parseFloat(a.roas) || 0;
            const roasB = parseFloat(b.roas) || 0;
            const costA = parseFloat(a.cost) || 0;
            const costB = parseFloat(b.cost) || 0;
            const convValueA = parseFloat(a.conv_value) || 0;
            const convValueB = parseFloat(b.conv_value) || 0;

            if (roasB !== roasA) {
                return roasB - roasA;
            }

            if (convValueB !== convValueA) {
                return convValueB - convValueA;
            }

            return costB - costA;
        });

        const top20 = adsToSort.slice(0, 20);

        setFilteredAds(top20);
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
            const response = await fetch('/data/clustered_ads.csv');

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
                const campaign = values[1]?.trim();
                const adName = values[3]?.trim();
                const adGroup = values[5]?.trim();
                const clicks = parseInt(values[6]) || 0;
                const engagementRate = parseFloat(values[9]) || 0;
                const cost = parseFloat(values[14]) || 0;
                const avgCost = parseFloat(values[15]) || 0;
                const revenue = parseFloat(values[16]) || 0;
                const conversions = parseFloat(values[18]) || 0;
                const roas = parseFloat(values[19]) || 0;
                const ctr = parseFloat(values[23]) || 0;
                const cluster = values[29]?.trim();
                const clusterType = values[30]?.trim() || `Cluster ${cluster}`;

                if (!adName || adName === '--' || !cluster) continue;

                if (!clusterMap.has(cluster)) {
                    clusterMap.set(cluster, {
                        name: clusterType,
                        description: `Performance cluster ${cluster} for ads`,
                        characteristics: ['Data from CSV analysis'],
                        recommendation: 'Review ads in this cluster for optimization opportunities',
                        campaigns: []
                    });
                }

                clusterMap.get(cluster).campaigns.push({
                    name: adName,
                    ad_name: adName,
                    ad_group: adGroup,
                    campaign: campaign,
                    cost: cost,
                    revenue: revenue,
                    roas: roas,
                    clicks: clicks,
                    conversions: conversions,
                    ctr: ctr,
                    engagement_rate: engagementRate,
                    avg_cost: avgCost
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
        { key: 'campaign', label: 'Campaign', description: 'The parent campaign name that this ad belongs to', aggregation: 'None', analysis: 'Identification' },
        { key: 'ad_name', label: 'Ad Name', description: 'Unique identifier for the specific ad creative', aggregation: 'None', analysis: 'Identification' },
        { key: 'ad_group', label: 'Ad Group', description: 'The ad group organizing related ads together', aggregation: 'None', analysis: 'Identification' },
        { key: 'cost', label: 'Cost', description: 'Total advertising expenditure for this ad', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avg_cost', label: 'Avg Cost', description: 'Average cost per user action or conversion', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'conv_value', label: 'Conv Value', description: 'Total monetary value generated from conversions', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'interactions', label: 'Interactions', description: 'Total number of user interactions with the ad', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interaction_rate', label: 'Interaction Rate', description: 'Percentage of impressions that resulted in interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'Number of meaningful user engagements with ad content', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagement_rate', label: 'Engagement Rate', description: 'Percentage of impressions that resulted in engagements', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate: percentage of impressions that resulted in clicks', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'conversions', label: 'Conversions', description: 'Total number of completed conversion actions', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'revenue', label: 'Revenue', description: 'Total revenue attributed to this ad', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'roas', label: 'ROAS', description: 'Return on Ad Spend: revenue generated per dollar spent', aggregation: 'AVG', analysis: 'ROI Analysis' },
        { key: 'impressions', label: 'Impr', description: 'Total number of times the ad was displayed', aggregation: 'SUM', analysis: 'Visibility Metrics' },
        { key: 'clicks', label: 'Clicks', description: 'Total number of clicks received on the ad', aggregation: 'SUM', analysis: 'Traffic Metrics' },
        { key: 'conversions_by_conv_time', label: 'Conversions by Conv Time', description: 'Conversions counted by when the conversion occurred', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'final_url', label: 'Final URL', description: 'The destination landing page URL for this ad', aggregation: 'None', analysis: 'Configuration' },
        { key: 'global_average', label: 'Global Average', description: 'Industry benchmark average for comparison', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'global_avg_engagements', label: 'Global Avg Engagements', description: 'Global average engagement rate used as a benchmark', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'min_expenseindex', label: 'Min ExpenseIndex', description: 'Lowest expense trend index value in the dataset', aggregation: 'MIN', analysis: 'Trend Analysis' },
        { key: 'global_avg_cost', label: 'Global Avg Cost', description: 'Indicates if cost is above the global average benchmark', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'max_expenseindex', label: 'Max ExpenseIndex', description: 'Highest expense trend index value in the dataset', aggregation: 'MAX', analysis: 'Trend Analysis' },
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
                        <h3>Ad Clusters</h3>
                        <button className="close-button" onClick={() => setShowClustering(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    {clusteringLoading ? (
                        <div className="clustering-loading">
                            <div className="spinner"></div>
                            <p>Analyzing ads and creating clusters...</p>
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
                                                    <strong>Cluster Name:</strong> Descriptive label identifying a group of ads with similar performance patterns, cost efficiency, and engagement behaviors
                                                </div>
                                            </div>
                                        </div>
                                        <span className="cluster-count">{cluster.campaigns.length} ads</span>
                                    </div>
                                    <p className="cluster-description">{cluster.description}</p>

                                    <div className="cluster-characteristics">
                                        <div className="cluster-section-header">
                                            <strong>Characteristics:</strong>
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Characteristics:</strong> Key performance indicators, cost metrics, engagement rates, and behavioral patterns that distinguish this cluster from others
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
                                                    <strong>Recommendation:</strong> AI-generated actionable insights with specific optimization strategies to improve performance of ads in this cluster
                                                </div>
                                            </div>
                                        </div>
                                        <p>{cluster.recommendation}</p>
                                    </div>

                                    <div className="cluster-campaigns">
                                        <div className="cluster-section-header">
                                            <strong>Ads in this cluster:</strong>
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Ads List:</strong> All ads belonging to this cluster, showing their cost and ROAS performance
                                                </div>
                                            </div>
                                        </div>
                                        <div className="campaign-list">
                                            {cluster.campaigns.slice(0, expandedClusters[index] || 5).map((ad, i) => (
                                                <div key={i} className="campaign-item">
                                                    <span className="campaign-name">{ad.name}</span>
                                                    <span className="campaign-metrics">
                                                        {formatValue(ad.cost, 'currency')} •
                                                        {ad.roas ? ` ROAS: ${formatValue(ad.roas, 'number', 2)}` : ' No ROAS'}
                                                    </span>
                                                </div>
                                            ))}
                                            {cluster.campaigns.length > (expandedClusters[index] || 5) && (
                                                <button
                                                    className="campaign-item more"
                                                    onClick={() => handleExpandCluster(index)}
                                                >
                                                    +{Math.min(5, cluster.campaigns.length - (expandedClusters[index] || 5))} more ads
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
                    <span className="table-total">
                        Total Spend: €{filteredAds.reduce((sum, a) => sum + (parseFloat(a.cost) || 0), 0).toFixed(2)}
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
