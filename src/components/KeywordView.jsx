import { useState, useEffect } from 'react';
import { Search, Filter, Download, Hash, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import { loadCSV } from '../utils/csvLoader';
import './TableView.css';

function KeywordView({ selectedFilter, onClearFilter }) {
    const [keywords, setKeywords] = useState([]);
    const [filteredKeywords, setFilteredKeywords] = useState([]);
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
            let query = supabase
                .from('keywords')
                .select('*')
                .order('cost', { ascending: false })
                .limit(50);

            if (selectedFilter && selectedFilter.type === 'keyword') {
                query = query.ilike('keywords', `%${selectedFilter.value}%`);
            }

            const { data } = await query;

            const keywordArray = data?.map(k => ({
                keyword: k.keywords || '',
                keywordId: k.keywords_id || '',
                campaign: k.campaigns || '',
                cost: k.cost ? parseFloat(k.cost) : 0,
                avgCost: k.avg_cost ? parseFloat(k.avg_cost) : 0,
                avgCpc: k.avgcpc ? parseFloat(k.avgcpc) : 0,
                conversions: k.conversions ? parseFloat(k.conversions) : 0,
                conversionValue: k.conversion_value ? parseFloat(k.conversion_value) : 0,
                interactions: k.interactions ? parseFloat(k.interactions) : 0,
                interactionsRate: k.interactions_rate ? parseFloat(k.interactions_rate) : 0,
                engagements: k.engagements ? parseFloat(k.engagements) : 0,
                engagementsRate: k.engagements_rate ? parseFloat(k.engagements_rate) : 0,
                ctr: k.ctr ? parseFloat(k.ctr) : 0,
                revenue: k.revenue ? parseFloat(k.revenue) : 0,
                clicks: k.clicks ? parseFloat(k.clicks) : 0,
                roas: k.roas ? parseFloat(k.roas) : 0,
                roi: k.roi ? parseFloat(k.roi) : 0
            })) || [];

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

    const handleClustering = async () => {
        setClusteringLoading(true);

        try {
            const csvUrl = `${window.location.origin}/data/Clustering/keywords_original_with_clusters.csv`;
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
                    name: "High-Value Keywords",
                    description: "Top-performing keywords with proven revenue generation",
                    characteristics: ["High ROAS", "Above-median budget allocation", "Proven revenue generators", "Scalable performance"],
                    recommendation: "Maintain or increase bids on these keywords"
                },
                "1": {
                    name: "Rising Stars",
                    description: "Efficient keywords with growth potential and high engagement",
                    characteristics: ["Above-median ROAS", "Below-median spend levels", "High engagement rates", "Expansion opportunities"],
                    recommendation: "Gradually increase budgets for these keywords"
                },
                "2": {
                    name: "Volume Drivers",
                    description: "Keywords generating substantial conversion volume",
                    characteristics: ["High conversion volume", "Substantial click traffic", "Reliable performance", "Core business terms"],
                    recommendation: "Protect these keywords with competitive bids"
                }
            };

            Object.keys(clusterData).forEach(clusterId => {
                const keywords = clusterData[clusterId];
                
                // Calculate aggregate metrics
                const validRoas = keywords.map(k => parseFloat(k['conv_value___cost'])).filter(r => !isNaN(r));
                const validCosts = keywords.map(k => parseFloat(k.cost)).filter(c => !isNaN(c) && c > 0);
                const validCtr = keywords.map(k => parseFloat(k.ctr)).filter(c => !isNaN(c) && c > 0);
                const validConversions = keywords.map(k => {
                    const convValue = k.conversions || k.Conversions || k.Total_Conversions || k.total_conversions || k['Total Conversions'] || 0;
                    return parseFloat(convValue);
                }).filter(c => !isNaN(c));
                
                const avgRoas = validRoas.length > 0 ? (validRoas.reduce((a, b) => a + b, 0) / validRoas.length).toFixed(2) : 'N/A';
                const avgCost = validCosts.length > 0 ? (validCosts.reduce((a, b) => a + b, 0) / validCosts.length).toFixed(2) : 'N/A';
                const avgCtr = validCtr.length > 0 ? (validCtr.reduce((a, b) => a + b, 0) / validCtr.length * 100).toFixed(2) : 'N/A';
                const totalConversions = validConversions.length > 0 ? validConversions.reduce((a, b) => a + b, 0).toFixed(2) : 'N/A';
                
                const clusterInfo = clusterNames[clusterId] || {
                    name: `Cluster ${clusterId}`,
                    description: `${keywords.length} keywords in this cluster`,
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
                    explanations.push(`Average cost per keyword in this cluster`);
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
                    explanations.push(`Total number of completed conversion actions from all keywords in this cluster`);
                } else {
                    metrics.push(`Total Conversions: N/A`);
                    explanations.push(`Conversion data not available for this cluster`);
                }

                // Add top keyword names to metrics
                const topKeywordNames = keywords.slice(0, 5).map(k => k.keyword || k.criteria || 'Unknown').filter(name => name !== 'Unknown');
                if (topKeywordNames.length > 0) {
                    // Combine all keywords into one metric with bullet points
                    const keywordsList = topKeywordNames.map(name => `• ${name}`).join(' ');
                    metrics.push(`Top keywords: ${keywordsList}`);
                    explanations.push(`Key keywords in this cluster that contribute to the overall performance metrics`);
                    
                    // Calculate total cost of top keywords (only those mentioned in the list)
                    const topKeywords = keywords.slice(0, 5)
                        .filter(k => {
                            const keywordName = k.keyword || k.criteria || 'Unknown';
                            return keywordName !== 'Unknown' && topKeywordNames.includes(keywordName);
                        });
                    const topKeywordsCost = topKeywords
                        .map(k => {
                            // Try multiple possible cost field names
                            const costValue = k.cost || k.Cost || k.Total_Cost || k.total_cost || k['Total Cost'] || 0;
                            return parseFloat(costValue);
                        })
                        .filter(c => !isNaN(c))
                        .reduce((sum, cost) => sum + cost, 0);
                    
                    if (topKeywordsCost > 0) {
                        metrics.push(`Total Cost by Keyword mention: €${topKeywordsCost.toFixed(2)}`);
                        explanations.push(`Combined advertising spend for the top keywords listed above, showing the total investment in these key search terms`);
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
        if (filteredKeywords.length > 0 && !insightsLoaded) {
            handleClustering();
        }
    }, [filteredKeywords]);

    useEffect(() => {
        loadRepresentativeSamples();
    }, []);

    const loadRepresentativeSamples = async () => {
        setSamplesLoading(true);
        const data = await loadCSV('/data/Kexamples/keyword_representative_samples_with_names.csv');
        setRepresentativeSamples(data);
        setSamplesLoading(false);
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

                {clusteringLoading ? (
                    <div className="clustering-loading">
                        <div className="spinner"></div>
                        <p>Analyzing keywords and creating clusters...</p>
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
                    <p>Sample keywords showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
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
                                        <th>Keyword</th>
                                        <th>ROAS</th>
                                        <th>CPC</th>
                                        <th>Insights</th>
                                        <th>Insight Name</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {representativeSamples.map((sample, index) => (
                                        <tr key={index}>
                                            <td className="keyword-cell">{sample.Keyword_A}</td>
                                            <td className="highlight-cell">{formatValue(sample.ROAS, 'number', 4)}</td>
                                            <td>{formatValue(sample.CPC, 'currency', 4)}</td>
                                            <td><span className="cluster-badge">{Number(sample.Cluster) + 1}</span></td>
                                            <td className="cluster-name-cell">{sample.Cluster_Name}</td>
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

export default KeywordView;
