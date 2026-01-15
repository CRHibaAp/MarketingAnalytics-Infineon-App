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
            .replace(/AvgEngagement Highest GlobalAvg False/g, 'Highest Average Engagement (Below Global Average)')
            .replace(/AvgEngagement Highest GlobalAvg True/g, 'Highest Average Engagement (Above Global Average)')
            .replace(/Highest Expense Trend Than500/g, 'Highest Expense Trend (Above €500)')
            .replace(/Lowest Expense Trend Than500/g, 'Lowest Expense Trend (Below €500)')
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
    }, [searchTerm, keywords, selectedSheetTypes]);

    const loadKeywords = async () => {
        try {
            // Hardcode all known sheet types for Keywords
            const allSheetTypes = [
                'AvgCost_Highest_GlobalAvg_False',
                'AvgCost_Highest_GlobalAvg_True',
                'AvgEngagement_Highest_GlobalAvg_False',
                'AvgEngagement_Highest_GlobalAvg_True',
                'Highest_Expense_Trend_Than500',
                'Lowest_Expense_Trend_Than500',
                'ROAS'
            ];

            // Get the filtered data for display
            let query = supabase
                .from('keywords')
                .select('*')
                .order('cost', { ascending: false })
                .limit(1000);

            if (selectedFilter && selectedFilter.type === 'keyword') {
                if (selectedFilter.roas) {
                    query = query.eq('keyword', selectedFilter.value);
                } else {
                    query = query.ilike('keyword', `%${selectedFilter.value}%`);
                }
            }

            const { data } = await query;

            setKeywords(data || []);
            setFilteredKeywords(data || []);
            setSheetTypes(allSheetTypes);
        } catch (error) {
            console.error('Error loading keywords:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterKeywords = () => {
        let expandedKeywords = [];

        keywords.forEach(keyword => {
            if (keyword.sheet_types && keyword.sheet_types.length > 0) {
                keyword.sheet_types.forEach(sheetType => {
                    expandedKeywords.push({
                        ...keyword,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedKeywords.push({
                    ...keyword,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedKeywords;

        if (searchTerm) {
            filtered = filtered.filter(keyword =>
                (keyword.keyword_id && keyword.keyword_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.keyword && keyword.keyword.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.campaign_id && keyword.campaign_id.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.campaign && keyword.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (selectedSheetTypes.length > 0) {
            filtered = filtered.filter(keyword =>
                selectedSheetTypes.includes(keyword.sheet_type)
            );
        }

        const significantKeywords = filtered.filter(kw => {
            const cost = parseFloat(kw.cost) || 0;
            const convValue = parseFloat(kw.convvalue) || 0;
            return cost >= 50 || convValue >= 50;
        });

        const keywordsToSort = significantKeywords.length >= 20 ? significantKeywords : filtered;

        keywordsToSort.sort((a, b) => {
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

        const top20 = keywordsToSort.slice(0, 20);

        setFilteredKeywords(top20);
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
                    name: 'Moderate-Performance High-Spend',
                    description: 'Keywords with moderate ROAS and high engagement, representing solid performers with room for optimization',
                    size: 442,
                    percentage: 9.4,
                    avgROAS: 5.11,
                    medianROAS: 0.80,
                    avgCTR: 8.38,
                    conversionRate: 215.14,
                    avgCPC: 2.21,
                    costPerConversion: 1.57,
                    totalCost: 5848774.38,
                    totalRevenue: 0.00,
                    totalClicks: 43845740,
                    totalConversions: 3311356,
                    interactionRate: 8.38
                },
                {
                    id: 1,
                    name: 'Low-Performance High-Spend',
                    description: 'Largest cluster with minimal ROAS and engagement, requiring immediate optimization or budget reallocation',
                    size: 4090,
                    percentage: 86.8,
                    avgROAS: 0.03,
                    medianROAS: 0.00,
                    avgCTR: 4.57,
                    conversionRate: 4.91,
                    avgCPC: 0.65,
                    costPerConversion: 36.42,
                    totalCost: 468040.85,
                    totalRevenue: 0.00,
                    totalClicks: 591985,
                    totalConversions: 75367,
                    interactionRate: 4.57
                },
                {
                    id: 2,
                    name: 'Low-Performance High-Spend',
                    description: 'Small cluster with high engagement but poor conversion efficiency, indicating targeting or landing page issues',
                    size: 181,
                    percentage: 3.8,
                    avgROAS: 0.11,
                    medianROAS: 0.00,
                    avgCTR: 27.94,
                    conversionRate: 13.33,
                    avgCPC: 1.52,
                    costPerConversion: 89.58,
                    totalCost: 248770.01,
                    totalRevenue: 0.00,
                    totalClicks: 871033,
                    totalConversions: 111419,
                    interactionRate: 28.18
                }
            ];

            const formattedClusters = clusterData.map(cluster => ({
                name: cluster.name,
                description: cluster.description,
                campaigns: [],
                characteristics: [
                    `Total Keywords: ${cluster.size.toLocaleString('en-US')} (${cluster.percentage}%)`,
                    `ROAS: ${cluster.avgROAS.toFixed(2)}x (Median: ${cluster.medianROAS.toFixed(2)}x)`,
                    `CTR: ${cluster.avgCTR.toFixed(2)}%`,
                    `Conversion Rate: ${cluster.conversionRate.toFixed(2)}%`,
                    `Average CPC: $${cluster.avgCPC.toFixed(2)}`,
                    `Cost per Conversion: $${cluster.costPerConversion.toFixed(2)}`,
                    `Total Spend: $${cluster.totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                    `Total Clicks: ${cluster.totalClicks.toLocaleString('en-US')}`,
                    `Total Conversions: ${cluster.totalConversions.toLocaleString('en-US')}`,
                    `Interaction Rate: ${cluster.interactionRate.toFixed(2)}%`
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
        { key: 'campaign', label: 'Campaign', description: 'Associated campaign name', aggregation: 'None', analysis: 'Identification' },
        { key: 'cost', label: 'Cost', description: 'Total keyword advertising spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
        { key: 'avgcost', label: 'Avg Cost', description: 'Average cost per action', aggregation: 'AVG', analysis: 'Cost Efficiency' },
        { key: 'convvalue', label: 'Conv Value', description: 'Total conversion value', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'interactions', label: 'Interactions', description: 'Total user interactions', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'interactionrate', label: 'Interaction Rate', description: 'Percentage of interactions', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'engagements', label: 'Engagements', description: 'User engagement count', aggregation: 'SUM', analysis: 'Engagement Analysis' },
        { key: 'engagementrate', label: 'Engagement Rate', description: 'User engagement percentage', aggregation: 'AVG', analysis: 'Engagement Analysis' },
        { key: 'ctr', label: 'CTR', description: 'Click-through rate', aggregation: 'AVG', analysis: 'Performance Metrics' },
        { key: 'conversions', label: 'Conversions', description: 'Total conversions achieved', aggregation: 'SUM', analysis: 'Performance Metrics' },
        { key: 'revenue', label: 'Revenue', description: 'Total revenue generated', aggregation: 'SUM', analysis: 'Revenue Analysis' },
        { key: 'clicks', label: 'Clicks', description: 'Total clicks on keyword', aggregation: 'SUM', analysis: 'Traffic Metrics' },
        { key: 'roas', label: 'ROAS', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
        { key: 'global_average', label: 'Global Average', description: 'Global benchmark average', aggregation: 'AVG', analysis: 'Benchmark Comparison' },
        { key: 'global_avg_cost', label: 'Global Avg Cost', description: 'Above global average cost', aggregation: 'Boolean', analysis: 'Benchmark Comparison' },
        { key: 'min_expenseindex', label: 'Min ExpenseIndex', description: 'Minimum expense trend index', aggregation: 'MIN', analysis: 'Trend Analysis' },
        { key: 'max_expenseindex', label: 'Max ExpenseIndex', description: 'Maximum expense trend index', aggregation: 'MAX', analysis: 'Trend Analysis' },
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
                        placeholder="Search keywords, keyword IDs, campaigns..."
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
                    <span className="table-total">Total Spend: €{filteredKeywords.reduce((sum, k) => sum + (parseFloat(k.cost) || 0), 0).toFixed(2)}</span>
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
                            {filteredKeywords.map((keyword, index) => (
                                <tr key={index}>
                                    <td className="campaign-cell">{keyword.keyword || 'N/A'}</td>
                                    <td className="campaign-cell">{keyword.campaign || 'N/A'}</td>
                                    <td className="highlight-cell">{formatValue(keyword.cost, 'currency')}</td>
                                    <td>{formatValue(keyword.avgcost, 'currency')}</td>
                                    <td>{formatValue(keyword.convvalue, 'currency')}</td>
                                    <td>{formatValue(keyword.interactions, 'integer')}</td>
                                    <td>{formatValue(keyword.interactionrate, 'percent')}</td>
                                    <td>{formatValue(keyword.engagements, 'integer')}</td>
                                    <td>{formatValue(keyword.engagementrate, 'percent')}</td>
                                    <td>{formatValue(keyword.ctr, 'percent')}</td>
                                    <td>{formatValue(keyword.conversions, 'number')}</td>
                                    <td className="revenue-cell">{formatValue(keyword.revenue, 'currency')}</td>
                                    <td>{formatValue(keyword.clicks, 'integer')}</td>
                                    <td className="highlight-cell">{formatValue(keyword.roas, 'number', 2)}</td>
                                    <td>{formatValue(keyword.global_average, 'number')}</td>
                                    <td>{formatBoolean(keyword.global_avg_cost)}</td>
                                    <td>{formatValue(keyword.min_expenseindex, 'number')}</td>
                                    <td>{formatValue(keyword.max_expenseindex, 'number')}</td>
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
