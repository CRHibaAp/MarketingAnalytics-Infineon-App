import { useState, useEffect } from 'react';
import { Search, Filter, Download, MapPin, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import ViewSuggestions from './ViewSuggestions';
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

        setFilteredLocations(filtered);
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
            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/location-clustering`;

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
        { key: 'location', label: 'Location', description: 'Geographic location', aggregation: 'None', analysis: 'Identification' },
        { key: 'campaign', label: 'Campaign', description: 'Campaign name identifier', aggregation: 'None', analysis: 'Identification' },
        { key: 'adgroup', label: 'Adgroup', description: 'Ad group name', aggregation: 'None', analysis: 'Identification' },
        { key: 'cost', label: 'Cost', description: 'Total location spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avgcost', label: 'Avg Cost', description: 'Average cost per action', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'convvalue', label: 'Conv Value', description: 'Total conversion value', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'interactions', label: 'Interactions', description: 'Total user interactions', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interactionrate', label: 'Interaction Rate', description: 'Percentage of interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'conversions', label: 'Conversions', description: 'Total conversions achieved', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'clicks', label: 'Clicks', description: 'Total clicks from location', aggregation: 'SUM', analysis: 'Traffic Metrics' },
        { key: 'avgcpc', label: 'Avg CPC', description: 'Average cost per click', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'roas', label: 'ROAS', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
        { key: 'global_average', label: 'Global Average', description: 'Global benchmark average', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'global_avg_cost', label: 'Global Avg Cost', description: 'Above global average cost', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'min_expenseindex', label: 'Min ExpenseIndex', description: 'Minimum expense trend index', aggregation: 'MIN', analysis: 'Trend Analysis' },
        { key: 'max_expenseindex', label: 'Max ExpenseIndex', description: 'Maximum expense trend index', aggregation: 'MAX', analysis: 'Trend Analysis' },
    ];

    const handleSuggestionClick = (suggestion) => {
        window.dispatchEvent(new CustomEvent('openChatWithQuery', { detail: suggestion }));
    };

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
                    <p>Geographic insights with sheet types and trends</p>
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

            <ViewSuggestions viewType="location" onSuggestionClick={handleSuggestionClick} />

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
                                            <div className="info-icon-wrapper">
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
                                                    <strong>Recommendation:</strong> Actionable insights and suggested optimization strategies for locations in this cluster
                                                </div>
                                            </div>
                                        </div>
                                        <p>{cluster.recommendation}</p>
                                    </div>

                                    <div className="cluster-campaigns">
                                        <div className="cluster-section-header">
                                            <strong>Locations in this cluster:</strong>
                                            <div className="info-icon-wrapper">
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
                    <span className="table-total">Total Spend: ${filteredLocations.reduce((sum, l) => sum + (parseFloat(l.cost) || 0), 0).toFixed(2)}</span>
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
