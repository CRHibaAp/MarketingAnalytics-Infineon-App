import { useState, useEffect } from 'react';
import { Search, Filter, Download, MapPin, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import { loadCSV } from '../utils/csvLoader';
import './TableView.css';

function LocationView({ selectedFilter, onClearFilter }) {
    const [locations, setLocations] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);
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
        loadLocations();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadLocations();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, [selectedFilter]);

    useEffect(() => {
        if (selectedFilter && selectedFilter.type === 'location') {
            setSearchTerm(selectedFilter.value);
        }
    }, [selectedFilter]);

    useEffect(() => {
        filterLocations();
    }, [searchTerm, locations]);

    const loadLocations = async () => {
        try {
            let query = supabase
                .from('locations')
                .select('*')
                .order('cost', { ascending: false })
                .limit(50);

            if (selectedFilter && selectedFilter.type === 'location') {
                query = query.ilike('locations', `%${selectedFilter.value}%`);
            }

            const { data } = await query;

            const locationArray = data?.map(l => ({
                location: l.locations || '',
                campaign: l.campaigns || '',
                cost: l.cost ? parseFloat(l.cost) : 0,
                avgCost: l.avg_cost ? parseFloat(l.avg_cost) : 0,
                conversions: l.conversions ? parseFloat(l.conversions) : 0,
                conversionValue: l.conversion_value ? parseFloat(l.conversion_value) : 0,
                interactions: l.interactions ? parseFloat(l.interactions) : 0,
                interactionsRate: l.interactions_rate ? parseFloat(l.interactions_rate) : 0,
                ctr: l.ctr ? parseFloat(l.ctr) : 0,
                clicks: l.clicks ? parseFloat(l.clicks) : 0,
                avgCpc: l.avg_cpc ? parseFloat(l.avg_cpc) : 0,
                roas: l.roas ? parseFloat(l.roas) : 0
            })) || [];

            setLocations(locationArray);
            setFilteredLocations(locationArray);
            setSheetTypes([]);
        } catch (error) {
            console.error('Error loading locations:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterLocations = () => {
        let filtered = locations;

        if (searchTerm) {
            filtered = filtered.filter(location =>
                location.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (location.campaign && location.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        setFilteredLocations(filtered.slice(0, 50));
    };

    const handleExportCSV = () => {
        const headers = getColumnMetadata().map(col => col.label);
        const rows = filteredLocations.map(location => [
            location.location || '',
            location.campaign || '',
            location.cost || 0,
            location.avgCost || 0,
            location.avgCpc || 0,
            location.conversions || 0,
            location.ctr || 0,
            location.interactions || 0,
            location.interactionsRate || 0,
            location.clicks || 0
        ]);

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `locations_${new Date().toISOString().split('T')[0]}.csv`);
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
            const csvUrl = `${window.location.origin}/data/Clustering/locations_original_with_clusters.csv`;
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
                    name: "High-Performing Locations",
                    description: "Locations with strong ROAS and significant investment",
                    characteristics: ["High ROAS", "Above-median budget allocation", "Proven revenue generators", "Scale-ready markets"],
                    recommendation: "Increase budget allocation to these locations"
                },
                "1": {
                    name: "Efficient Markets",
                    description: "Cost-effective locations with solid returns",
                    characteristics: ["Above-median ROAS", "Below-median spend levels", "Cost-efficient performance", "Growth opportunities"],
                    recommendation: "Test increased budgets in these locations"
                },
                "2": {
                    name: "Needs Optimization",
                    description: "Locations with significant spend but underperforming returns",
                    characteristics: ["Above-median budget allocation", "ROAS below threshold", "Potential efficiency issues", "Requires immediate attention"],
                    recommendation: "Review targeting, ad creative, and bidding strategies"
                }
            };

            Object.keys(clusterData).forEach(clusterId => {
                const locations = clusterData[clusterId];
                
                // Calculate aggregate metrics
                const validRoas = locations.map(l => parseFloat(l['conv_value___cost'])).filter(r => !isNaN(r));
                const validCosts = locations.map(l => parseFloat(l.cost)).filter(c => !isNaN(c) && c > 0);
                const validImpr = locations.map(l => parseFloat(l.impr)).filter(i => !isNaN(i) && i > 0);
                const validConversions = locations.map(l => {
                    const convValue = l.conversions || l.Conversions || l.Total_Conversions || l.total_conversions || l['Total Conversions'] || 0;
                    return parseFloat(convValue);
                }).filter(c => !isNaN(c));
                
                const avgRoas = validRoas.length > 0 ? (validRoas.reduce((a, b) => a + b, 0) / validRoas.length).toFixed(2) : 'N/A';
                const avgCost = validCosts.length > 0 ? (validCosts.reduce((a, b) => a + b, 0) / validCosts.length).toFixed(2) : 'N/A';
                const avgImpr = validImpr.length > 0 ? Math.round(validImpr.reduce((a, b) => a + b, 0) / validImpr.length) : 'N/A';
                const totalConversions = validConversions.length > 0 ? validConversions.reduce((a, b) => a + b, 0).toFixed(2) : 'N/A';
                
                const clusterInfo = clusterNames[clusterId] || {
                    name: `Cluster ${clusterId}`,
                    description: `${locations.length} locations in this cluster`,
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
                    explanations.push(`Average cost per location in this cluster`);
                } else {
                    metrics.push("Average cost: N/A");
                    explanations.push("No valid cost data available for this cluster");
                }

                if (avgImpr !== 'N/A') {
                    metrics.push(`Average impressions: ${avgImpr}`);
                    explanations.push(`Average impressions per location in this cluster`);
                } else {
                    metrics.push("Average impressions: N/A");
                    explanations.push("No valid impression data available for this cluster");
                }

                if (totalConversions !== 'N/A') {
                    metrics.push(`Total Conversions: ${totalConversions}`);
                    explanations.push(`Total number of completed conversion actions from all locations in this cluster`);
                } else {
                    metrics.push(`Total Conversions: N/A`);
                    explanations.push(`Conversion data not available for this cluster`);
                }

                // Add top location names to metrics
                const topLocationNames = locations.slice(0, 5).map(l => l.location || l.city || 'Unknown').filter(name => name !== 'Unknown');
                if (topLocationNames.length > 0) {
                    // Combine all locations into one metric with bullet points
                    const locationsList = topLocationNames.map(name => `• ${name}`).join(' ');
                    metrics.push(`Top locations: ${locationsList}`);
                    explanations.push(`Key locations in this cluster that contribute to the overall performance metrics`);
                    
                    // Calculate total cost of top locations (only those mentioned in the list)
                    const topLocations = locations.slice(0, 5)
                        .filter(l => {
                            const locationName = l.location || l.city || 'Unknown';
                            return locationName !== 'Unknown' && topLocationNames.includes(locationName);
                        });
                    const topLocationsCost = topLocations
                        .map(l => {
                            // Try multiple possible cost field names
                            const costValue = l.cost || l.Cost || l.Total_Cost || l.total_cost || l['Total Cost'] || 0;
                            return parseFloat(costValue);
                        })
                        .filter(c => !isNaN(c))
                        .reduce((sum, cost) => sum + cost, 0);
                    
                    if (topLocationsCost > 0) {
                        metrics.push(`Total Cost by Location mention: €${topLocationsCost.toFixed(2)}`);
                        explanations.push(`Combined advertising spend for the top locations listed above, showing the total investment in these key geographic markets`);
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
        if (filteredLocations.length > 0 && !insightsLoaded) {
            handleClustering();
        }
    }, [filteredLocations]);

    useEffect(() => {
        loadRepresentativeSamples();
    }, []);

    const loadRepresentativeSamples = async () => {
        setSamplesLoading(true);
        const data = await loadCSV('/data/Kexamples/location_representative_samples_with_names.csv');
        setRepresentativeSamples(data);
        setSamplesLoading(false);
    };

    const getColumnMetadata = () => [
        {
            key: 'location',
            label: 'Location',
            description: 'Geographic targeting location where ads are displayed (country, region, or city level)',
            aggregation: 'Grouped by unique location identifier',
            analysis: 'Geographic Performance'
        },
        {
            key: 'campaign',
            label: 'Campaign',
            description: 'Parent campaign name that this location performance data belongs to',
            aggregation: 'Grouped by campaign name',
            analysis: 'Campaign Attribution'
        },
        {
            key: 'cost',
            label: 'Cost',
            description: 'Total advertising spend for this specific location across all campaigns and ad groups',
            aggregation: 'Sum of all costs for this location',
            analysis: 'Geographic Cost Distribution'
        },
        {
            key: 'avgCost',
            label: 'Avg Cost',
            description: 'Average cost per conversion or action for this location, calculated by dividing total cost by conversions',
            aggregation: 'Average across all transactions',
            analysis: 'Location Cost Efficiency'
        },
        {
            key: 'avgCpc',
            label: 'Avg CPC',
            description: 'Average cost per click for this location, showing how much you pay per user click (total cost / total clicks)',
            aggregation: 'Weighted average based on clicks',
            analysis: 'Geographic Click Cost Efficiency'
        },
        {
            key: 'conversions',
            label: 'Conversions',
            description: 'Total number of completed conversion actions (purchases, sign-ups, downloads) from users in this location',
            aggregation: 'Sum of all conversion events',
            analysis: 'Geographic Conversion Volume'
        },
        {
            key: 'ctr',
            label: 'CTR',
            description: 'Click-through rate: percentage of ad impressions that received clicks in this location (clicks / impressions)',
            aggregation: 'Weighted average based on impressions',
            analysis: 'Geographic Ad Relevance'
        },
        {
            key: 'interactions',
            label: 'Interactions',
            description: 'Total number of user engagements with ads in this location (clicks, views, form submissions, etc.)',
            aggregation: 'Sum of all interaction events',
            analysis: 'Geographic Engagement Volume'
        },
        {
            key: 'interactionsRate',
            label: 'Interactions Rate',
            description: 'Percentage of ad impressions that resulted in user interactions for this location (interactions / impressions)',
            aggregation: 'Weighted average based on impressions',
            analysis: 'Geographic Engagement Quality'
        },
        {
            key: 'clicks',
            label: 'Clicks',
            description: 'Total number of clicks on ads from users in this geographic location',
            aggregation: 'Sum of all click events',
            analysis: 'Geographic Traffic Volume'
        },
    ];

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading locations...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Location Performance</h2>
                    <p>Compare results across geographic markets. Identify high-value regions, understand local performance differences, and allocate budget to areas with the strongest returns</p>
                    {selectedFilter && selectedFilter.type === 'location' && (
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
                        placeholder="Search locations or campaigns..."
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
                            {filteredLocations.map((location, index) => (
                                <tr key={index}>
                                    <td className="location-cell">
                                        <MapPin size={14} />
                                        {location.location}
                                    </td>
                                    <td className="campaign-cell">{location.campaign}</td>
                                    <td className="highlight-cell">{formatValue(location.cost, 'currency')}</td>
                                    <td>{formatValue(location.avgCost, 'currency')}</td>
                                    <td>{formatValue(location.avgCpc, 'currency')}</td>
                                    <td>{formatValue(location.conversions, 'number', 2)}</td>
                                    <td>{formatValue(location.ctr, 'percent')}</td>
                                    <td>{formatValue(location.interactions, 'integer')}</td>
                                    <td>{formatValue(location.interactionsRate, 'percent')}</td>
                                    <td>{formatValue(location.clicks, 'integer')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="clustering-panel">
                <div className="clustering-header">
                    <h3>Location Insights</h3>
                </div>

                {clusteringLoading ? (
                    <div className="clustering-loading">
                        <div className="spinner"></div>
                        <p>Analyzing locations and creating clusters...</p>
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
                    <p>Sample locations showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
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
                                        <th>Location</th>
                                        <th>Total Cost</th>
                                        <th>CPC</th>
                                        <th>Insights</th>
                                        <th>Insight Name</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {representativeSamples.map((sample, index) => (
                                        <tr key={index}>
                                            <td className="location-cell">
                                                <MapPin size={14} />
                                                {sample.Location_C}
                                            </td>
                                            <td>{formatValue(sample.Total_Cost, 'currency')}</td>
                                            <td>{formatValue(sample.CPC, 'currency')}</td>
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

export default LocationView;
