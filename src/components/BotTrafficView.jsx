import { useState, useEffect } from 'react';
import { AlertTriangle, AlertOctagon, ShieldAlert, Search, Download, Filter, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import './BotTrafficView.css';

function BotTrafficView() {
    const [activeTab, setActiveTab] = useState('campaigns');
    const [campaignsData, setCampaignsData] = useState([]);
    const [keywordsData, setKeywordsData] = useState([]);
    const [locationsData, setLocationsData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [severityFilter, setSeverityFilter] = useState('all');
    const [sortConfig, setSortConfig] = useState({ key: 'difference', direction: 'desc' });
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        const checkDarkMode = () => {
            setIsDarkMode(document.documentElement.classList.contains('dark'));
        };
        checkDarkMode();
        const observer = new MutationObserver(checkDarkMode);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        setLoading(true);
        setError(null);

        try {
            // Fetch all data and filter in JavaScript since Supabase .gt() compares column to value, not two columns
            const [campaignsResult, keywordsResult, locationsResult] = await Promise.all([
                supabase.from('campaigns').select('*'),
                supabase.from('keywords').select('*'),
                supabase.from('locations').select('*')
            ]);

            if (campaignsResult.error) throw campaignsResult.error;
            if (keywordsResult.error) throw keywordsResult.error;
            if (locationsResult.error) throw locationsResult.error;

            // Filter for records where conversions > clicks
            const filteredCampaigns = (campaignsResult.data || []).filter(item => {
                const conversions = parseFloat(item.conversions) || 0;
                const clicks = parseFloat(item.clicks) || 0;
                return conversions > clicks;
            });

            const filteredKeywords = (keywordsResult.data || []).filter(item => {
                const conversions = parseFloat(item.conversions) || 0;
                const clicks = parseFloat(item.clicks) || 0;
                return conversions > clicks;
            });

            const filteredLocations = (locationsResult.data || []).filter(item => {
                const conversions = parseFloat(item.conversions) || 0;
                const clicks = parseFloat(item.clicks) || 0;
                return conversions > clicks;
            });

            setCampaignsData(filteredCampaigns);
            setKeywordsData(filteredKeywords);
            setLocationsData(filteredLocations);
        } catch (err) {
            console.error('Error fetching bot traffic data:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const calculateMetrics = (data) => {
        const totalRecords = data.length;
        const wastedSpend = data.reduce((sum, item) => {
            const conversions = parseFloat(item.conversions) || 0;
            const clicks = parseFloat(item.clicks) || 0;
            const cost = parseFloat(item.cost) || 0;
            const difference = conversions - clicks;
            if (conversions > 0) {
                return sum + (cost * (difference / conversions));
            }
            return sum;
        }, 0);
        
        const totalRatio = data.reduce((sum, item) => {
            const conversions = parseFloat(item.conversions) || 0;
            const clicks = parseFloat(item.clicks) || 0;
            if (clicks > 0) {
                return sum + (conversions / clicks);
            }
            return sum;
        }, 0);
        const avgRatio = totalRecords > 0 ? totalRatio / totalRecords : 0;

        const mostAffected = data.length > 0 
            ? data.reduce((max, item) => {
                const diff = (parseFloat(item.conversions) || 0) - (parseFloat(item.clicks) || 0);
                const maxDiff = (parseFloat(max.conversions) || 0) - (parseFloat(max.clicks) || 0);
                return diff > maxDiff ? item : max;
            }, data[0])
            : null;

        return { totalRecords, wastedSpend, avgRatio, mostAffected };
    };

    const getSeverity = (difference) => {
        if (difference > 50) return 'High';
        if (difference > 10) return 'Medium';
        return 'Low';
    };

    const getSeverityBadge = (severity) => {
        const color = severity === 'High' ? '#ef4444' : severity === 'Medium' ? '#f59e0b' : '#10b981';
        return (
            <span className="severity-badge" style={{ backgroundColor: `${color}20`, color, borderColor: `${color}40` }}>
                {severity === 'High' && '🔴'}
                {severity === 'Medium' && '🟡'}
                {severity === 'Low' && '🟢'}
                {severity}
            </span>
        );
    };

    const filterAndSortData = (data) => {
        let filtered = [...data];

        // Apply search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(item => {
                const name = (item.campaigns || item.keywords || item.locations || '').toLowerCase();
                return name.includes(query);
            });
        }

        // Apply severity filter
        if (severityFilter !== 'all') {
            filtered = filtered.filter(item => {
                const conversions = parseFloat(item.conversions) || 0;
                const clicks = parseFloat(item.clicks) || 0;
                const difference = conversions - clicks;
                return getSeverity(difference) === severityFilter;
            });
        }

        // Apply sorting
        filtered.sort((a, b) => {
            let aValue, bValue;
            
            switch (sortConfig.key) {
                case 'difference':
                    aValue = (parseFloat(a.conversions) || 0) - (parseFloat(a.clicks) || 0);
                    bValue = (parseFloat(b.conversions) || 0) - (parseFloat(b.clicks) || 0);
                    break;
                case 'cost':
                    aValue = parseFloat(a.cost) || 0;
                    bValue = parseFloat(b.cost) || 0;
                    break;
                case 'severity':
                    const aDiff = (parseFloat(a.conversions) || 0) - (parseFloat(a.clicks) || 0);
                    const bDiff = (parseFloat(b.conversions) || 0) - (parseFloat(b.clicks) || 0);
                    aValue = aDiff > 50 ? 3 : aDiff > 10 ? 2 : 1;
                    bValue = bDiff > 50 ? 3 : bDiff > 10 ? 2 : 1;
                    break;
                case 'ratio':
                    const aClicks = parseFloat(a.clicks) || 0;
                    const bClicks = parseFloat(b.clicks) || 0;
                    aValue = aClicks > 0 ? (parseFloat(a.conversions) || 0) / aClicks : 0;
                    bValue = bClicks > 0 ? (parseFloat(b.conversions) || 0) / bClicks : 0;
                    break;
                case 'campaigns':
                case 'keywords':
                case 'locations':
                    aValue = (a[sortConfig.key] || '').toLowerCase();
                    bValue = (b[sortConfig.key] || '').toLowerCase();
                    break;
                default:
                    aValue = a[sortConfig.key] || '';
                    bValue = b[sortConfig.key] || '';
            }

            if (typeof aValue === 'string') {
                return sortConfig.direction === 'asc' 
                    ? aValue.localeCompare(bValue)
                    : bValue.localeCompare(aValue);
            }

            return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
        });

        return filtered;
    };

    const handleSort = (key) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
        }));
    };

    const exportToCSV = (data, filename) => {
        const headers = activeTab === 'campaigns' 
            ? ['Campaign', 'Clicks', 'Conversions', 'Difference', 'Severity', 'Ratio', 'Cost', 'Revenue', 'Wasted $$']
            : activeTab === 'keywords'
            ? ['Keyword', 'Campaign', 'Clicks', 'Conversions', 'Difference', 'Severity', 'Cost', 'Revenue']
            : ['Location', 'Campaign', 'Clicks', 'Conversions', 'Difference', 'Severity', 'Cost', 'Revenue'];

        const rows = data.map(item => {
            const conversions = parseFloat(item.conversions) || 0;
            const clicks = parseFloat(item.clicks) || 0;
            const difference = conversions - clicks;
            const ratio = clicks > 0 ? (conversions / clicks * 100).toFixed(1) + '%' : 'N/A';
            const cost = parseFloat(item.cost) || 0;
            const wasted = conversions > 0 ? (cost * (difference / conversions)).toFixed(2) : '0.00';

            if (activeTab === 'campaigns') {
                return [
                    item.campaigns || '',
                    clicks,
                    conversions,
                    difference,
                    getSeverity(difference),
                    ratio,
                    cost.toFixed(2),
                    (parseFloat(item.revenue) || 0).toFixed(2),
                    wasted
                ];
            } else if (activeTab === 'keywords') {
                return [
                    item.keywords || '',
                    item.campaigns || '',
                    clicks,
                    conversions,
                    difference,
                    getSeverity(difference),
                    cost.toFixed(2),
                    (parseFloat(item.revenue) || 0).toFixed(2)
                ];
            } else {
                return [
                    item.locations || '',
                    item.campaigns || '',
                    clicks,
                    conversions,
                    difference,
                    getSeverity(difference),
                    cost.toFixed(2),
                    (parseFloat(item.revenue) || 0).toFixed(2)
                ];
            }
        });

        const csvContent = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    };

    const getCurrentData = () => {
        switch (activeTab) {
            case 'campaigns': return campaignsData;
            case 'keywords': return keywordsData;
            case 'locations': return locationsData;
            default: return [];
        }
    };

    const currentData = filterAndSortData(getCurrentData());
    const metrics = calculateMetrics(getCurrentData());

    if (loading) {
        return (
            <div className="bot-traffic-view">
                <div className="bot-traffic-loading">
                    <div className="bot-traffic-spinner"></div>
                    <p>Analyzing traffic data for bot activity...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bot-traffic-view">
                <div className="bot-traffic-error">
                    <AlertOctagon size={64} />
                    <h3>Failed to load bot traffic data</h3>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`bot-traffic-view ${isDarkMode ? 'dark' : ''}`}>
            <div className="bot-traffic-header">
                <div className="bot-traffic-title-section">
                    <ShieldAlert size={32} />
                    <div>
                        <h2>Bot Traffic Detection</h2>
                        <p>Identify suspicious advertising data where conversion volume exceeds click volume - an anomaly indicating bot activity or tracking issues</p>
                    </div>
                </div>
            </div>

            {/* Summary Metrics */}
            <div className="bot-traffic-metrics-grid">
                <div className="bot-traffic-metric-card">
                    <div className="bot-traffic-metric-header">
                        <AlertTriangle size={20} />
                        <span>Total Suspicious Records</span>
                    </div>
                    <div className="bot-traffic-metric-value">{formatNumber(metrics.totalRecords)}</div>
                </div>
                <div className="bot-traffic-metric-card">
                    <div className="bot-traffic-metric-header">
                        <AlertOctagon size={20} />
                        <span>Estimated Wasted Spend</span>
                    </div>
                    <div className="bot-traffic-metric-value">{formatCurrency(metrics.wastedSpend)}</div>
                </div>
                <div className="bot-traffic-metric-card">
                    <div className="bot-traffic-metric-header">
                        <ShieldAlert size={20} />
                        <span>Avg Conv/Click Ratio</span>
                    </div>
                    <div className="bot-traffic-metric-value">{metrics.avgRatio.toFixed(2)}x</div>
                </div>
                <div className="bot-traffic-metric-card">
                    <div className="bot-traffic-metric-header">
                        <AlertTriangle size={20} />
                        <span>Most Affected</span>
                    </div>
                    <div className="bot-traffic-metric-value">
                        {metrics.mostAffected 
                            ? (metrics.mostAffected.campaigns || metrics.mostAffected.keywords || metrics.mostAffected.locations || 'N/A').substring(0, 30)
                            : 'N/A'}
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="bot-traffic-tabs">
                <button
                    className={`bot-traffic-tab ${activeTab === 'campaigns' ? 'active' : ''}`}
                    onClick={() => setActiveTab('campaigns')}
                >
                    Campaigns
                </button>
                <button
                    className={`bot-traffic-tab ${activeTab === 'keywords' ? 'active' : ''}`}
                    onClick={() => setActiveTab('keywords')}
                >
                    Keywords
                </button>
                <button
                    className={`bot-traffic-tab ${activeTab === 'locations' ? 'active' : ''}`}
                    onClick={() => setActiveTab('locations')}
                >
                    Locations
                </button>
            </div>

            {/* Controls */}
            <div className="bot-traffic-controls">
                <div className="bot-traffic-search">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search by name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button className="clear-search" onClick={() => setSearchQuery('')}>
                            <X size={16} />
                        </button>
                    )}
                </div>
                <div className="bot-traffic-filters">
                    <Filter size={18} />
                    <select
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                    >
                        <option value="all">All Severities</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                    </select>
                </div>
                <button
                    className="bot-traffic-export"
                    onClick={() => exportToCSV(currentData, `bot-traffic-${activeTab}`)}
                >
                    <Download size={18} />
                    Export CSV
                </button>
            </div>

            {/* Table */}
            {currentData.length === 0 ? (
                <div className="bot-traffic-empty">
                    <ShieldAlert size={64} />
                    <h3>✓ No bot traffic detected</h3>
                    <p>Data integrity looks good! No records found where conversions exceed clicks.</p>
                </div>
            ) : (
                <div className="bot-traffic-table-card">
                    <div className="bot-traffic-table-stats">
                        <span>{formatNumber(currentData.length)} suspicious records found</span>
                    </div>
                    <div className="bot-traffic-table-container">
                        <table className="bot-traffic-table">
                            <thead>
                                <tr>
                                    {activeTab === 'campaigns' && (
                                        <>
                                            <th onClick={() => handleSort('campaigns')}>Campaign</th>
                                            <th onClick={() => handleSort('clicks')}>Clicks</th>
                                            <th onClick={() => handleSort('conversions')}>Conversions</th>
                                            <th onClick={() => handleSort('difference')}>Difference</th>
                                            <th onClick={() => handleSort('severity')}>Severity</th>
                                            <th onClick={() => handleSort('ratio')}>Ratio</th>
                                            <th onClick={() => handleSort('cost')}>Cost</th>
                                            <th onClick={() => handleSort('revenue')}>Revenue</th>
                                            <th>Wasted $$</th>
                                        </>
                                    )}
                                    {activeTab === 'keywords' && (
                                        <>
                                            <th onClick={() => handleSort('keywords')}>Keyword</th>
                                            <th onClick={() => handleSort('campaigns')}>Campaign</th>
                                            <th onClick={() => handleSort('clicks')}>Clicks</th>
                                            <th onClick={() => handleSort('conversions')}>Conversions</th>
                                            <th onClick={() => handleSort('difference')}>Difference</th>
                                            <th onClick={() => handleSort('severity')}>Severity</th>
                                            <th onClick={() => handleSort('cost')}>Cost</th>
                                            <th onClick={() => handleSort('revenue')}>Revenue</th>
                                        </>
                                    )}
                                    {activeTab === 'locations' && (
                                        <>
                                            <th onClick={() => handleSort('locations')}>Location</th>
                                            <th onClick={() => handleSort('campaigns')}>Campaign</th>
                                            <th onClick={() => handleSort('clicks')}>Clicks</th>
                                            <th onClick={() => handleSort('conversions')}>Conversions</th>
                                            <th onClick={() => handleSort('difference')}>Difference</th>
                                            <th onClick={() => handleSort('severity')}>Severity</th>
                                            <th onClick={() => handleSort('cost')}>Cost</th>
                                            <th onClick={() => handleSort('revenue')}>Revenue</th>
                                        </>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {currentData.map((item, index) => {
                                    const conversions = parseFloat(item.conversions) || 0;
                                    const clicks = parseFloat(item.clicks) || 0;
                                    const difference = conversions - clicks;
                                    const severity = getSeverity(difference);
                                    const ratio = clicks > 0 ? (conversions / clicks * 100).toFixed(1) + '%' : 'N/A';
                                    const cost = parseFloat(item.cost) || 0;
                                    const revenue = parseFloat(item.revenue) || 0;
                                    const wasted = conversions > 0 ? cost * (difference / conversions) : 0;

                                    return (
                                        <tr key={item.id || index}>
                                            {activeTab === 'campaigns' && (
                                                <>
                                                    <td className="name-cell">{item.campaigns || 'N/A'}</td>
                                                    <td className="numeric">{formatNumber(clicks)}</td>
                                                    <td className="numeric">{formatNumber(conversions)}</td>
                                                    <td className="numeric highlight-cell">{formatNumber(difference)}</td>
                                                    <td>{getSeverityBadge(severity)}</td>
                                                    <td className="numeric">{ratio}</td>
                                                    <td className="numeric">{formatCurrency(cost)}</td>
                                                    <td className="numeric revenue-cell">{formatCurrency(revenue)}</td>
                                                    <td className="numeric highlight-cell">{formatCurrency(wasted)}</td>
                                                </>
                                            )}
                                            {activeTab === 'keywords' && (
                                                <>
                                                    <td className="name-cell">{item.keywords || 'N/A'}</td>
                                                    <td className="name-cell">{item.campaigns || 'N/A'}</td>
                                                    <td className="numeric">{formatNumber(clicks)}</td>
                                                    <td className="numeric">{formatNumber(conversions)}</td>
                                                    <td className="numeric highlight-cell">{formatNumber(difference)}</td>
                                                    <td>{getSeverityBadge(severity)}</td>
                                                    <td className="numeric">{formatCurrency(cost)}</td>
                                                    <td className="numeric revenue-cell">{formatCurrency(revenue)}</td>
                                                </>
                                            )}
                                            {activeTab === 'locations' && (
                                                <>
                                                    <td className="name-cell">{item.locations || 'N/A'}</td>
                                                    <td className="name-cell">{item.campaigns || 'N/A'}</td>
                                                    <td className="numeric">{formatNumber(clicks)}</td>
                                                    <td className="numeric">{formatNumber(conversions)}</td>
                                                    <td className="numeric highlight-cell">{formatNumber(difference)}</td>
                                                    <td>{getSeverityBadge(severity)}</td>
                                                    <td className="numeric">{formatCurrency(cost)}</td>
                                                    <td className="numeric revenue-cell">{formatCurrency(revenue)}</td>
                                                </>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

export default BotTrafficView;
