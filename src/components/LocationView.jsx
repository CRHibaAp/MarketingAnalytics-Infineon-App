import { useState, useEffect } from 'react';
import { Search, Filter, Download, MapPin, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function LocationView({ selectedFilter, onClearFilter }) {
    const [locations, setLocations] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);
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
    }, [searchTerm, locations, selectedSheetType]);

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
            setSheetTypes(['All', ...Array.from(sheetTypeSet).sort()]);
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

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(location =>
                location.sheet_type === selectedSheetType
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
            const response = await fetch('/data/clustered_locations.csv');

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

                const line = lines[i];
                const match = line.match(/^"?([^",]+)"?,([^,]+),/);

                if (!match) continue;

                const location = match[1]?.trim();
                const values = line.split(',');

                const campaign = values[1]?.trim();
                const cost = parseFloat(values[2]) || 0;
                const clicks = parseInt(values[3]) || 0;
                const conversions = parseFloat(values[7]) || 0;
                const cpc = parseFloat(values[9]) || 0;
                const conversionRate = parseFloat(values[10]) || 0;
                const cluster = values[11]?.trim();

                if (!location || !cluster) continue;

                if (!clusterMap.has(cluster)) {
                    clusterMap.set(cluster, {
                        name: `Cluster ${cluster}`,
                        description: `Performance cluster ${cluster} for locations`,
                        characteristics: ['Data from CSV analysis'],
                        recommendation: 'Review locations in this cluster for optimization opportunities',
                        campaigns: []
                    });
                }

                clusterMap.get(cluster).campaigns.push({
                    name: location,
                    location: location,
                    campaign: campaign,
                    cost: cost,
                    convvalue: 0,
                    roas: null,
                    clicks: clicks,
                    conversions: conversions,
                    ctr: 0,
                    interactionRate: 0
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
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search locations or campaigns..."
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
                        <h3>Location Clusters</h3>
                        <button className="close-button" onClick={() => setShowClustering(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    {clusteringLoading ? (
                        <div className="clustering-loading">
                            <div className="spinner"></div>
                            <p>Analyzing locations and creating clusters...</p>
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
                                                    <strong>Cluster Name:</strong> A descriptive label grouping similar locations based on their performance patterns and metrics
                                                </div>
                                            </div>
                                        </div>
                                        <span className="cluster-count">{cluster.campaigns.length} locations</span>
                                    </div>
                                    <p className="cluster-description">{cluster.description}</p>

                                    <div className="cluster-characteristics">
                                        <div className="cluster-section-header">
                                            <strong>Characteristics:</strong>
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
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
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Recommendation:</strong> Actionable insights and suggested optimization strategies for locations in this cluster
                                                </div>
                                            </div>
                                        </div>
                                        <p>{cluster.recommendation}</p>
                                    </div>

                                    <div className="cluster-campaigns">
                                        <div className="cluster-section-header">
                                            <strong>Locations in this cluster:</strong>
                                            <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                                                <Info size={12} className="info-icon" />
                                                <div className="metric-tooltip">
                                                    <strong>Locations List:</strong> All locations belonging to this cluster, showing their cost and ROAS performance
                                                </div>
                                            </div>
                                        </div>
                                        <div className="campaign-list">
                                            {cluster.campaigns.slice(0, expandedClusters[index] || 5).map((loc, i) => (
                                                <div key={i} className="campaign-item">
                                                    <span className="campaign-name">{loc.name}</span>
                                                    <span className="campaign-metrics">
                                                        {formatValue(loc.cost, 'currency')} •
                                                        {loc.roas ? ` ROAS: ${formatValue(loc.roas, 'number', 2)}` : ' No ROAS'}
                                                    </span>
                                                </div>
                                            ))}
                                            {cluster.campaigns.length > (expandedClusters[index] || 5) && (
                                                <button
                                                    className="campaign-item more"
                                                    onClick={() => handleExpandCluster(index)}
                                                >
                                                    +{Math.min(5, cluster.campaigns.length - (expandedClusters[index] || 5))} more locations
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
        </div>
    );
}

export default LocationView;
