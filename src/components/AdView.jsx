import { useState, useEffect } from 'react';
import { Search, Download, ExternalLink, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import { loadCSV } from '../utils/csvLoader';
import './TableView.css';

function AdView({ selectedFilter, onClearFilter }) {
    const [ads, setAds] = useState([]);
    const [filteredAds, setFilteredAds] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [clusters, setClusters] = useState([]);
    const [clusteringLoading, setClusteringLoading] = useState(false);
    const [expandedCluster, setExpandedCluster] = useState(null);
    const [insightsLoaded, setInsightsLoaded] = useState(false);
    const [representativeSamples, setRepresentativeSamples] = useState([]);
    const [samplesLoading, setSamplesLoading] = useState(false);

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
            let query = supabase
                .from('ads')
                .select('*')
                .order('cost', { ascending: false })
                .limit(50);

            if (selectedFilter && selectedFilter.type === 'ad') {
                query = query.or(`ad_name.ilike.%${selectedFilter.value}%,ad_group.ilike.%${selectedFilter.value}%`);
            }

            const { data } = await query;

            const adArray = data?.map(a => ({
                adName: a.ad_name || '',
                adGroup: a.ad_group || '',
                campaign: a.campaign || '',
                cost: a.cost ? parseFloat(a.cost) : 0,
                avgCost: a.avg_cost ? parseFloat(a.avg_cost) : 0,
                conversion: a.conversion ? parseFloat(a.conversion) : 0,
                conversionValue: a.conversion_value ? parseFloat(a.conversion_value) : 0,
                interactions: a.interactions ? parseFloat(a.interactions) : 0,
                interactionsRate: a.interactions_rate ? parseFloat(a.interactions_rate) : 0,
                engagements: a.engagements ? parseFloat(a.engagements) : 0,
                engagementsRate: a.engagements_rate ? parseFloat(a.engagements_rate) : 0,
                ctr: a.ctr ? parseFloat(a.ctr) : 0,
                revenue: a.revenue ? parseFloat(a.revenue) : 0,
                roas: a.roas ? parseFloat(a.roas) : 0,
                roi: a.roi ? parseFloat(a.roi) : 0
            })) || [];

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

    const handleClustering = async () => {
        setClusteringLoading(true);

        try {
            const csvUrl = `${window.location.origin}/data/Clustering/ads_original_with_clusters.csv`;
            const records = await loadCSV(csvUrl);

            if (records.length === 0) {
                throw new Error('No data loaded');
            }

            const headers = Object.keys(records[0]);
            const clusterIndex = headers.length - 1;
            const clusterKey = headers[clusterIndex];

            const clusterData = {};

            records.forEach(record => {
                const cluster = record[clusterKey];
                if (!clusterData[cluster]) {
                    clusterData[cluster] = [];
                }
                clusterData[cluster].push(record);
            });

            const clusters = [];

            const clusterNames = {
                "0": {
                    name: "Top Performing Ads",
                    description: "High-performing ads with exceptional ROAS",
                    characteristics: ["ROAS above threshold", "High returns", "Proven performance"],
                    recommendation: "Maintain and increase budget allocation"
                },
                "1": {
                    name: "High Click-Through Winners",
                    description: "Ads with strong engagement and high CTR",
                    characteristics: ["CTR above 2%", "Strong audience interest", "Compelling ad creative"],
                    recommendation: "Optimize landing pages and conversion funnels"
                },
                "2": {
                    name: "Efficient Performers",
                    description: "Cost-effective ads with solid returns",
                    characteristics: ["Above-median ROAS", "Below-average cost", "Scalable performance"],
                    recommendation: "Test budget increases"
                }
            };

            Object.keys(clusterData).forEach(clusterId => {
                const ads = clusterData[clusterId];
                
                // Calculate aggregate metrics
                const validRoas = ads.map(a => parseFloat(a['conv_value___cost'])).filter(r => !isNaN(r));
                const validCosts = ads.map(a => parseFloat(a.cost)).filter(c => !isNaN(c) && c > 0);
                const validCtr = ads.map(a => parseFloat(a.ctr)).filter(c => !isNaN(c) && c > 0);
                const validConversions = ads.map(a => {
                    const convValue = a.conversions || a.Conversions || a.Total_Conversions || a.total_conversions || a['Total Conversions'] || a.conversion || 0;
                    return parseFloat(convValue);
                }).filter(c => !isNaN(c));
                
                const avgRoas = validRoas.length > 0 ? (validRoas.reduce((a, b) => a + b, 0) / validRoas.length).toFixed(2) : 'N/A';
                const avgCost = validCosts.length > 0 ? (validCosts.reduce((a, b) => a + b, 0) / validCosts.length).toFixed(2) : 'N/A';
                const avgCtr = validCtr.length > 0 ? (validCtr.reduce((a, b) => a + b, 0) / validCtr.length * 100).toFixed(2) : 'N/A';
                const totalConversions = validConversions.length > 0 ? validConversions.reduce((a, b) => a + b, 0).toFixed(2) : 'N/A';
                
                const clusterInfo = clusterNames[clusterId] || {
                    name: `Cluster ${clusterId}`,
                    description: `${ads.length} ads in this cluster`,
                    characteristics: ["TBD"],
                    recommendation: "Review performance"
                };

                // Create separate metrics and explanations
                const metrics = [];
                const explanations = [];

                if (avgRoas !== 'N/A') {
                    metrics.push(`Average ROAS: ${avgRoas}`);
                    explanations.push(`Every €1 spent returns €${avgRoas} in revenue, indicating return on ad spend performance`);
                } else {
                    metrics.push("Average ROAS: N/A");
                    explanations.push("No valid ROAS data available for this cluster");
                }

                if (avgCost !== 'N/A') {
                    metrics.push(`Average cost: €${avgCost}`);
                    explanations.push(`Average cost per ad in this cluster`);
                } else {
                    metrics.push("Average cost: N/A");
                    explanations.push("No valid cost data available for this cluster");
                }

                if (avgCtr !== 'N/A') {
                    metrics.push(`Average CTR: ${avgCtr}%`);
                    explanations.push(`Percentage of impressions that resulted in clicks`);
                } else {
                    metrics.push("Average CTR: N/A");
                    explanations.push("No valid CTR data available for this cluster");
                }

                if (totalConversions !== 'N/A') {
                    metrics.push(`Total Conversions: ${totalConversions}`);
                    explanations.push(`Total number of completed conversion actions from all ads in this cluster`);
                } else {
                    metrics.push(`Total Conversions: N/A`);
                    explanations.push(`Conversion data not available for this cluster`);
                }

                // Add top ad names to metrics
                const topAdNames = ads.slice(0, 5).map(a => a.ad_name || a.ad_group || 'Unknown').filter(name => name !== 'Unknown');
                if (topAdNames.length > 0) {
                    // Combine all ads into one metric with bullet points
                    const adsList = topAdNames.map(name => `• ${name}`).join(' ');
                    metrics.push(`Top ads: ${adsList}`);
                    explanations.push(`Key ads in this cluster that contribute to the overall performance metrics`);
                    
                    // Calculate total cost of top ads (only those mentioned in the list)
                    const topAds = ads.slice(0, 5)
                        .filter(a => {
                            const adName = a.ad_name || a.ad_group || 'Unknown';
                            return adName !== 'Unknown' && topAdNames.includes(adName);
                        });
                    const topAdsCost = topAds
                        .map(a => {
                            // Try multiple possible cost field names
                            const costValue = a.cost || a.Cost || a.Total_Cost || a.total_cost || a['Total Cost'] || 0;
                            return parseFloat(costValue);
                        })
                        .filter(c => !isNaN(c))
                        .reduce((sum, cost) => sum + cost, 0);
                    
                    if (topAdsCost > 0) {
                        metrics.push(`Total Cost by Ad mention: €${topAdsCost.toFixed(2)}`);
                        explanations.push(`Combined advertising spend for the top ads listed above, showing the total investment in these key ad creatives`);
                    }
                }

                clusters.push({
                    name: clusterInfo.name,
                    description: clusterInfo.description,
                    metrics: metrics,
                    explanations: explanations,
                    recommendation: clusterInfo.recommendation,
                });
            });

            setClusters(clusters);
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

                {clusteringLoading ? (
                    <div className="clustering-loading">
                        <div className="spinner"></div>
                        <p>Analyzing ads and creating clusters...</p>
                    </div>
                ) : clusters.length > 0 ? (
                    <div className="clusters-grid">
                        {clusters.map((cluster, index) => {
                            // Map cluster names to appropriate color classes based on their meaning
                            const getClusterColorClass = (name) => {
                                const lowerName = name.toLowerCase();
                                // Red/Warning - Bad performance, needs attention
                                if (lowerName.includes('needs improvement') || lowerName.includes('underperforming') || 
                                    lowerName.includes('needs optimization') || lowerName.includes('insufficient')) {
                                    return 'low-performers';
                                }
                                // Green - Good performance
                                if (lowerName.includes('top performing') || lowerName.includes('high-performing') || 
                                    lowerName.includes('high-value') || (lowerName.includes('efficient') && !lowerName.includes('needs')) ||
                                    lowerName.includes('high click-through') || lowerName.includes('rising stars') ||
                                    lowerName.includes('high click-through winners')) {
                                    return 'high-performers';
                                }
                                // Yellow - Moderate/Warning
                                if (lowerName.includes('moderate') || lowerName.includes('testing') || 
                                    lowerName.includes('high investment') || lowerName.includes('volume drivers') ||
                                    lowerName.includes('low budget')) {
                                    return 'moderate-performers';
                                }
                                // Default to moderate (yellow) for unknown clusters
                                return 'moderate-performers';
                            };
                            const clusterClass = getClusterColorClass(cluster.name);
                            const isExpanded = expandedCluster === index;
                            return (
                                <div key={index} className={`cluster-card ${clusterClass}`}>
                                    <div className="cluster-header">
                                        <div className="cluster-title-group">
                                            <h4>{cluster.name.replace(/\s*\(avg CTR: [\d.]+%\)/, '')}</h4>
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
                                                            {cluster.explanations.map((char, i) => (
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
                                                {cluster.metrics.map((char, i) => (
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
