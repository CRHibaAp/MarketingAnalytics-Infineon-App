import { useState, useEffect } from 'react';
import { Search, Filter, Download, ExternalLink, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import { loadCSV } from '../utils/csvLoader';
import './TableView.css';

function AdView({ selectedFilter, onClearFilter }) {
    const [ads, setAds] = useState([]);
    const [filteredAds, setFilteredAds] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetTypes, setSelectedSheetTypes] = useState([]);
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);
    const [clusters, setClusters] = useState([]);
    const [clusteringLoading, setClusteringLoading] = useState(false);
    const [expandedCluster, setExpandedCluster] = useState(null);
    const [insightsLoaded, setInsightsLoaded] = useState(false);
    const [representativeSamples, setRepresentativeSamples] = useState([]);
    const [samplesLoading, setSamplesLoading] = useState(false);

    const formatSheetTypeName = (type) => {
        return type
            .replace(/_/g, ' ')
            .replace(/AvgCost Highest GlobalAvg False/g, 'Highest Average Cost (Below Global Average)')
            .replace(/AvgCost Highest GlobalAvg True/g, 'Highest Average Cost (Above Global Average)')
            .replace(/AvgEngagement Lower GlobalAvg False/g, 'Lower Average Engagement (Below Global Average)')
            .replace(/AvgEngagement Lower GlobalAvg True/g, 'Lower Average Engagement (Above Global Average)')
            .replace(/Higher Expense Trend Than500/g, 'Higher Expense Trend (Above €500)')
            .replace(/Lower Expense Trend Than500/g, 'Lower Expense Trend (Below €500)')
            .replace(/ROAS/g, 'ROAS');
    };

    const toggleSheetType = (type) => {
        setSelectedSheetTypes(prev =>
            prev.includes(type)
                ? prev.filter(t => t !== type)
                : [...prev, type]
        );
    };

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
    }, [searchTerm, ads, selectedSheetTypes]);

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
            setSheetTypes(Array.from(sheetTypeSet).sort());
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

        if (selectedSheetTypes.length > 0) {
            filtered = filtered.filter(ad => selectedSheetTypes.includes(ad.sheet_type));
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
        setSelectedSheetTypes([]);
        setSearchTerm('');
        if (onClearFilter) {
            onClearFilter();
        }
    };

    const handleClustering = async () => {
        setClusteringLoading(true);

        try {
            const clusterData = [
                {
                    id: 0,
                    name: 'Minimal Investment Ads',
                    description: 'Low spend ads with minimal returns but showing some engagement potential',
                    size: 253,
                    percentage: 16.6,
                    totalSpend: 37544.26,
                    avgCPC: 0.03,
                    conversionRate: 0.17,
                    avgCTR: 3.60,
                    avgROAS: 0.08,
                    avgCost: 148.40,
                    avgConversions: 9
                },
                {
                    id: 1,
                    name: 'Inactive Ads',
                    description: 'Ads with zero spend and no performance metrics - candidates for removal or reactivation',
                    size: 294,
                    percentage: 19.3,
                    totalSpend: 0.00,
                    avgCPC: 0.00,
                    conversionRate: 0.00,
                    avgCTR: 0.00,
                    avgROAS: 0.00,
                    avgCost: 0.00,
                    avgConversions: 0
                },
                {
                    id: 2,
                    name: 'Non-Converting Low Spend',
                    description: 'Ads with modest spend but failing to generate any conversions',
                    size: 48,
                    percentage: 3.2,
                    totalSpend: 11093.75,
                    avgCPC: 0.39,
                    conversionRate: 0.00,
                    avgCTR: 2.87,
                    avgROAS: 0.00,
                    avgCost: 231.12,
                    avgConversions: 0
                },
                {
                    id: 3,
                    name: 'Premium Performers',
                    description: 'Highest performing ads accounting for 99.6% of total spend with excellent ROAS and conversion rates',
                    size: 899,
                    percentage: 59.0,
                    totalSpend: 21975583.57,
                    avgCPC: 1.40,
                    conversionRate: 42.71,
                    avgCTR: 5.74,
                    avgROAS: 1.49,
                    avgCost: 24444.48,
                    avgConversions: 11718
                },
                {
                    id: 4,
                    name: 'Low Engagement',
                    description: 'Ads with minimal engagement and no conversions despite moderate spend',
                    size: 29,
                    percentage: 1.9,
                    totalSpend: 31508.46,
                    avgCPC: 0.65,
                    conversionRate: 0.00,
                    avgCTR: 0.69,
                    avgROAS: 0.00,
                    avgCost: 1086.50,
                    avgConversions: 0
                }
            ];

            const formattedClusters = clusterData.map(cluster => ({
                name: cluster.name,
                description: cluster.description,
                campaigns: [],
                characteristics: [
                    `Total Ads: ${cluster.size.toLocaleString('en-US')} (${cluster.percentage}%)`,
                    `Total Spend: $${cluster.totalSpend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    `Average CPC: $${cluster.avgCPC.toFixed(2)}`,
                    `Conversion Rate: ${cluster.conversionRate.toFixed(2)}%`,
                    `Average CTR: ${cluster.avgCTR.toFixed(2)}%`,
                    `Average ROAS: ${cluster.avgROAS.toFixed(2)}x`,
                    `Average Cost per Ad: $${cluster.avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    `Average Conversions: ${cluster.avgConversions.toLocaleString('en-US')}`
                ]
            }));

            setClusters(formattedClusters);
            setInsightsLoaded(true);
        } catch (error) {
            console.error('Error loading clusters:', error);
            setClusters([]);
            setInsightsLoaded(true);
        } finally {
            setClusteringLoading(false);
        }
    };

    useEffect(() => {
        if (filteredAds.length > 0 && !insightsLoaded) {
            handleClustering();
        }
    }, [filteredAds]);

    useEffect(() => {
        loadRepresentativeSamples();
    }, []);

    const loadRepresentativeSamples = async () => {
        setSamplesLoading(true);
        const data = await loadCSV('/data/Kexamples/ad_epresentative_samples.csv');
        setRepresentativeSamples(data);
        setSamplesLoading(false);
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
                <div className="control-buttons">
                    <button className="btn-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <Filter size={18} />
                        Filters
                    </button>
                    {(selectedSheetTypes.length > 0 || searchTerm) && (
                        <button className="btn-secondary" onClick={clearFilters}>
                            <X size={18} />
                            Clear
                        </button>
                    )}
                </div>
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search ads, campaigns, or ad groups..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {showFilters && (
                <div className="filter-panel">
                    <div className="filter-group">
                        <label>Metric Type:</label>
                        <div className="checkbox-group">
                            {sheetTypes.map(type => (
                                <label key={type} className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={selectedSheetTypes.includes(type)}
                                        onChange={() => toggleSheetType(type)}
                                    />
                                    <span>{formatSheetTypeName(type)}</span>
                                </label>
                            ))}
                        </div>
                    </div>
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

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Ad Insights</h3>
                </div>

                {clusteringLoading ? (
                    <div className="clustering-loading">
                        <div className="spinner"></div>
                        <p>Analyzing ads and creating clusters...</p>
                    </div>
                ) : clusters.length > 0 ? (
                    <div className="clusters-grid">
                        {clusters.map((cluster, index) => {
                            const clusterClass = cluster.name.toLowerCase().replace(/ /g, '-');
                            const isExpanded = expandedCluster === index;
                            return (
                                <div key={index} className={`cluster-card ${clusterClass}`}>
                                    <div className="cluster-header">
                                        <div className="cluster-title-group">
                                            <h4>{cluster.name}</h4>
                                            <button
                                                className={`info-toggle-button ${isExpanded ? 'expanded' : ''}`}
                                                onClick={() => setExpandedCluster(isExpanded ? null : index)}
                                                aria-label="Toggle cluster information"
                                            >
                                                <Info size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="cluster-body">
                                        <div className={`cluster-details ${isExpanded ? 'expanded' : ''}`}>
                                            <div className="cluster-details-content">
                                                <div className="detail-section">
                                                    <div className="detail-header">What this cluster means</div>
                                                    <div className="detail-content">{cluster.description}</div>
                                                </div>
                                                <div className="detail-section">
                                                    <div className="detail-header">Key characteristics</div>
                                                    <div className="detail-content">
                                                        <ul>
                                                            {cluster.characteristics.map((char, i) => (
                                                                <li key={i}>{char}</li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </div>
                                                {cluster.recommendation && (
                                                    <div className="detail-section">
                                                        <div className="detail-header">Recommended action</div>
                                                        <div className="detail-content">{cluster.recommendation}</div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <p className="cluster-description">{cluster.description}</p>

                                        <div className="cluster-characteristics">
                                            <div className="cluster-section-header">
                                                <strong>Key Metrics:</strong>
                                            </div>
                                            <ul>
                                                {cluster.characteristics.map((char, i) => (
                                                    <li key={i}>{char}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    insightsLoaded && (
                        <div className="clustering-empty">
                            <p>No insights available at this time.</p>
                        </div>
                    )
                )}
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Representative Insights</h3>
                    <p>Sample ads showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
                </div>

                {samplesLoading ? (
                    <div className="clustering-loading">
                        <div className="spinner"></div>
                        <p>Loading representative samples...</p>
                    </div>
                ) : representativeSamples.length > 0 ? (
                    <div className="representative-samples">
                        <div className="samples-table-container">
                            <table className="samples-table">
                                <thead>
                                    <tr>
                                        <th>Campaign</th>
                                        <th>Ad Group</th>
                                        <th>Clicks</th>
                                        <th>CTR</th>
                                        <th>Cost</th>
                                        <th>Conversions</th>
                                        <th>ROAS</th>
                                        <th>CPC</th>
                                        <th>Conv Rate</th>
                                        <th>Insights</th>
                                        <th>Type</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {representativeSamples.map((sample, index) => (
                                        <tr key={index}>
                                            <td className="campaign-cell" title={sample.Campaign}>{sample.Campaign}</td>
                                            <td title={sample.Ad_group_D}>{sample.Ad_group_D}</td>
                                            <td>{formatValue(sample.Clicks_D, 'integer')}</td>
                                            <td>{sample.CTR_D}</td>
                                            <td>{formatValue(sample.Total_Cost, 'currency')}</td>
                                            <td>{formatValue(sample.Total_Conversions, 'number')}</td>
                                            <td className="highlight-cell">{formatValue(sample.ROAS, 'number', 4)}</td>
                                            <td>{formatValue(sample.CPC, 'currency', 4)}</td>
                                            <td>{formatValue(sample.Conversion_Rate, 'number', 4)}</td>
                                            <td><span className="cluster-badge">{Number(sample.Cluster) + 1}</span></td>
                                            <td><span className="cluster-type-badge">{sample.Cluster_Type}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

export default AdView;
