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
    }, [searchTerm, locations, selectedSheetTypes]);

    const loadLocations = async () => {
        try {
            let query = supabase
                .from('locations')
                .select('*')
                .order('cost', { ascending: false })
                .limit(1000);

            if (selectedFilter && selectedFilter.type === 'location') {
                if (selectedFilter.roas) {
                    query = query.eq('location', selectedFilter.value);
                } else {
                    query = query.ilike('location', `%${selectedFilter.value}%`);
                }
            }

            const { data } = await query;

            const sheetTypeSet = new Set();

            data?.forEach(loc => {
                if (loc.sheet_types && Array.isArray(loc.sheet_types)) {
                    loc.sheet_types.forEach(type => sheetTypeSet.add(type));
                }
            });

            setLocations(data || []);
            setFilteredLocations(data || []);
            setSheetTypes(Array.from(sheetTypeSet).sort());
        } catch (error) {
            console.error('Error loading locations:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterLocations = () => {
        let expandedLocations = [];

        locations.forEach(location => {
            if (location.sheet_types && location.sheet_types.length > 0) {
                location.sheet_types.forEach(sheetType => {
                    expandedLocations.push({
                        ...location,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedLocations.push({
                    ...location,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedLocations;

        if (searchTerm) {
            filtered = filtered.filter(location =>
                location.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (location.campaign && location.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (selectedSheetTypes.length > 0) {
            filtered = filtered.filter(location =>
                selectedSheetTypes.includes(location.sheet_type)
            );
        }

        const significantLocations = filtered.filter(loc => {
            const cost = parseFloat(loc.cost) || 0;
            const convValue = parseFloat(loc.convvalue) || 0;
            return cost >= 50 || convValue >= 50;
        });

        const locationsToSort = significantLocations.length >= 20 ? significantLocations : filtered;

        locationsToSort.sort((a, b) => {
            const roasA = parseFloat(a.roas) || 0;
            const roasB = parseFloat(b.roas) || 0;
            const costA = parseFloat(a.cost) || 0;
            const costB = parseFloat(b.cost) || 0;
            const convValueA = parseFloat(a.convvalue) || 0;
            const convValueB = parseFloat(b.convvalue) || 0;

            if (roasB !== roasA) {
                return roasB - roasA;
            }

            if (convValueB !== convValueA) {
                return convValueB - convValueA;
            }

            return costB - costA;
        });

        const top20 = locationsToSort.slice(0, 20);

        setFilteredLocations(top20);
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
                    name: 'High-Engagement Standard High-Converting',
                    description: 'Strong engagement and conversion rates with moderate costs, representing premium markets with excellent ROI potential',
                    size: 1862,
                    percentage: 6.9,
                    avgCTR: 31.38,
                    medianCTR: 27.27,
                    interactionRate: 43.93,
                    conversionRate: 44.84,
                    avgCPC: 1.59,
                    medianCPC: 0.95,
                    costPerConversion: 26.97,
                    avgCost: 1.37,
                    totalCost: 38257.86,
                    totalClicks: 149495,
                    totalInteractions: 10156736,
                    totalConversions: 1840,
                    interactionEfficiency: 52.14,
                    clickEfficiency: 6.43
                },
                {
                    id: 1,
                    name: 'Medium-Engagement Premium Moderate-Converting',
                    description: 'Largest cluster with balanced performance metrics, representing stable markets with consistent returns',
                    size: 20223,
                    percentage: 74.6,
                    avgCTR: 5.89,
                    medianCTR: 5.00,
                    interactionRate: 6.40,
                    conversionRate: 30.44,
                    avgCPC: 1.61,
                    medianCPC: 1.21,
                    costPerConversion: 14.39,
                    avgCost: 1.59,
                    totalCost: 904462.27,
                    totalClicks: 2068322,
                    totalInteractions: 2639523,
                    totalConversions: 26158,
                    interactionEfficiency: 5.19,
                    clickEfficiency: 4.35
                },
                {
                    id: 2,
                    name: 'Low-Engagement Budget Low-Converting',
                    description: 'Low engagement and conversion rates with minimal costs, representing budget markets requiring optimization or phase-out',
                    size: 5031,
                    percentage: 18.6,
                    avgCTR: 4.36,
                    medianCTR: 3.68,
                    interactionRate: 5.32,
                    conversionRate: 1.13,
                    avgCPC: 0.02,
                    medianCPC: 0.02,
                    costPerConversion: 10.97,
                    avgCost: 0.02,
                    totalCost: 117384.41,
                    totalClicks: 7131037,
                    totalInteractions: 7643521,
                    totalConversions: 6393,
                    interactionEfficiency: 71.75,
                    clickEfficiency: 62.99
                }
            ];

            const formattedClusters = clusterData.map(cluster => ({
                name: cluster.name,
                description: cluster.description,
                campaigns: [],
                characteristics: [
                    `Total Locations: ${cluster.size.toLocaleString('en-US')} (${cluster.percentage}%)`,
                    `CTR: ${cluster.avgCTR.toFixed(2)}% (Median: ${cluster.medianCTR.toFixed(2)}%)`,
                    `Interaction Rate: ${cluster.interactionRate.toFixed(2)}%`,
                    `Conversion Rate: ${cluster.conversionRate.toFixed(2)}%`,
                    `Average CPC: $${cluster.avgCPC.toFixed(2)} (Median: $${cluster.medianCPC.toFixed(2)})`,
                    `Cost per Conversion: $${cluster.costPerConversion.toFixed(2)}`,
                    `Average Cost: $${cluster.avgCost.toFixed(2)}`,
                    `Total Spend: $${cluster.totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    `Total Clicks: ${cluster.totalClicks.toLocaleString('en-US')}`,
                    `Total Interactions: ${cluster.totalInteractions.toLocaleString('en-US')}`,
                    `Total Conversions: ${cluster.totalConversions.toLocaleString('en-US')}`,
                    `Interaction Efficiency: ${cluster.interactionEfficiency.toFixed(2)} interactions/$`,
                    `Click Efficiency: ${cluster.clickEfficiency.toFixed(2)} clicks/$`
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
            key: 'adgroup',
            label: 'Adgroup',
            description: 'Specific ad group within the campaign targeting this location',
            aggregation: 'Grouped by ad group name',
            analysis: 'Ad Group Segmentation'
        },
        {
            key: 'cost',
            label: 'Cost',
            description: 'Total advertising spend for this specific location across all campaigns and ad groups',
            aggregation: 'Sum of all costs for this location',
            analysis: 'Geographic Cost Distribution'
        },
        {
            key: 'avgcost',
            label: 'Avg Cost',
            description: 'Average cost per conversion or action for this location, calculated by dividing total cost by conversions',
            aggregation: 'Average across all transactions',
            analysis: 'Location Cost Efficiency'
        },
        {
            key: 'convvalue',
            label: 'Conv Value',
            description: 'Total monetary value generated from conversions in this location (revenue or assigned conversion values)',
            aggregation: 'Sum of all conversion values',
            analysis: 'Geographic Revenue Performance'
        },
        {
            key: 'interactions',
            label: 'Interactions',
            description: 'Total number of user engagements with ads in this location (clicks, views, form submissions, etc.)',
            aggregation: 'Sum of all interaction events',
            analysis: 'Geographic Engagement Volume'
        },
        {
            key: 'interactionrate',
            label: 'Interaction Rate',
            description: 'Percentage of ad impressions that resulted in user interactions for this location (interactions / impressions)',
            aggregation: 'Weighted average based on impressions',
            analysis: 'Geographic Engagement Quality'
        },
        {
            key: 'ctr',
            label: 'CTR',
            description: 'Click-through rate: percentage of ad impressions that received clicks in this location (clicks / impressions)',
            aggregation: 'Weighted average based on impressions',
            analysis: 'Geographic Ad Relevance'
        },
        {
            key: 'conversions',
            label: 'Conversions',
            description: 'Total number of completed conversion actions (purchases, sign-ups, downloads) from users in this location',
            aggregation: 'Sum of all conversion events',
            analysis: 'Geographic Conversion Volume'
        },
        {
            key: 'clicks',
            label: 'Clicks',
            description: 'Total number of clicks on ads from users in this geographic location',
            aggregation: 'Sum of all click events',
            analysis: 'Geographic Traffic Volume'
        },
        {
            key: 'avgcpc',
            label: 'Avg CPC',
            description: 'Average cost per click for this location, showing how much you pay per user click (total cost / total clicks)',
            aggregation: 'Weighted average based on clicks',
            analysis: 'Geographic Click Cost Efficiency'
        },
        {
            key: 'roas',
            label: 'ROAS',
            description: 'Return on Ad Spend: ratio of conversion value to cost for this location (conv value / cost), showing profitability',
            aggregation: 'Calculated ratio from totals',
            analysis: 'Geographic ROI Performance'
        },
        {
            key: 'global_average',
            label: 'Global Average',
            description: 'Account-wide average metric value used as a benchmark for comparing this location\'s performance',
            aggregation: 'Calculated from all locations',
            analysis: 'Performance Benchmarking'
        },
        {
            key: 'global_avg_cost',
            label: 'Global Avg Cost',
            description: 'Boolean indicator showing if this location\'s average cost exceeds the global average (Yes = above average cost)',
            aggregation: 'Comparison flag (Yes/No)',
            analysis: 'Cost Benchmark Alert'
        },
        {
            key: 'min_expenseindex',
            label: 'Min ExpenseIndex',
            description: 'Lowest expense trend index value for this location over time, indicating the minimum spending intensity period',
            aggregation: 'Minimum value from time series',
            analysis: 'Cost Trend Floor'
        },
        {
            key: 'max_expenseindex',
            label: 'Max ExpenseIndex',
            description: 'Highest expense trend index value for this location over time, indicating the maximum spending intensity period',
            aggregation: 'Maximum value from time series',
            analysis: 'Cost Trend Ceiling'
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
                        placeholder="Search locations or campaigns..."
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
                    <span className="table-total">Total Spend: €{filteredLocations.reduce((sum, l) => sum + (parseFloat(l.cost) || 0), 0).toFixed(2)}</span>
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
                            {filteredLocations.map((location, index) => (
                                <tr key={index}>
                                    <td className="location-cell">
                                        <MapPin size={14} />
                                        {location.location}
                                    </td>
                                    <td className="campaign-cell">{location.campaign}</td>
                                    <td>{location.adgroup || 'N/A'}</td>
                                    <td className="highlight-cell">{formatValue(location.cost, 'currency')}</td>
                                    <td>{formatValue(location.avgcost, 'currency')}</td>
                                    <td>{formatValue(location.convvalue, 'currency')}</td>
                                    <td>{formatValue(location.interactions, 'integer')}</td>
                                    <td>{formatValue(location.interactionrate, 'percent')}</td>
                                    <td>{formatValue(location.ctr, 'percent')}</td>
                                    <td>{formatValue(location.conversions, 'number')}</td>
                                    <td>{formatValue(location.clicks, 'integer')}</td>
                                    <td>{formatValue(location.avgcpc, 'currency')}</td>
                                    <td className="highlight-cell">{formatValue(location.roas, 'number', 2)}</td>
                                    <td>{formatValue(location.global_average, 'number')}</td>
                                    <td>{formatBoolean(location.global_avg_cost)}</td>
                                    <td>{formatValue(location.min_expenseindex, 'number')}</td>
                                    <td>{formatValue(location.max_expenseindex, 'number')}</td>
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
