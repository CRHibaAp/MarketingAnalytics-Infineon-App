import { useState, useEffect, useRef } from 'react';
import { AlertTriangle, AlertOctagon, ShieldAlert, Search, Download, Filter, X, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import './BotTrafficView.css';

function InfoTooltip({ description }) {
    const [isVisible, setIsVisible] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const iconRef = useRef(null);
    const tooltipRef = useRef(null);

    useEffect(() => {
        if (isVisible && iconRef.current && tooltipRef.current) {
            const iconRect = iconRef.current.getBoundingClientRect();
            const tooltipRect = tooltipRef.current.getBoundingClientRect();

            const margin = 20;
            const offset = 12;

            let top = iconRect.bottom + offset;
            let left = iconRect.left + (iconRect.width / 2) - (tooltipRect.width / 2);

            if (top + tooltipRect.height > window.innerHeight - margin) {
                top = iconRect.top - tooltipRect.height - offset;
            }

            if (left < margin) {
                left = margin;
            } else if (left + tooltipRect.width > window.innerWidth - margin) {
                left = window.innerWidth - tooltipRect.width - margin;
            }

            setPosition({ top, left });
        }
    }, [isVisible]);

    return (
        <div
            className="info-icon-wrapper"
            ref={iconRef}
            onMouseEnter={() => setIsVisible(true)}
            onMouseLeave={() => setIsVisible(false)}
        >
            <Info size={14} className="info-icon" />
            {isVisible && (
                <div
                    ref={tooltipRef}
                    className="metric-tooltip"
                    style={{
                        top: `${position.top}px`,
                        left: `${position.left}px`,
                        opacity: position.top ? 1 : 0,
                        visibility: position.top ? 'visible' : 'hidden'
                    }}
                >
                    <div className="tooltip-content">{description}</div>
                </div>
            )}
        </div>
    );
}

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
                let name = '';
                if (activeTab === 'campaigns') {
                    name = (item.campaigns || '').toLowerCase();
                } else if (activeTab === 'keywords') {
                    name = (item.keywords || '').toLowerCase();
                } else if (activeTab === 'locations') {
                    name = (item.locations || '').toLowerCase();
                }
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
            ? ['Campaign', 'Clicks', 'Conversions', 'Difference', 'Severity', 'Ratio', 'Cost', 'Revenue', 'At-Risk Spend €']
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

    // Get Top 10 Bot Traffic items (sorted by difference descending)
    const getTop10BotTraffic = () => {
        const data = getCurrentData();
        return [...data]
            .sort((a, b) => {
                const aDiff = (parseFloat(a.conversions) || 0) - (parseFloat(a.clicks) || 0);
                const bDiff = (parseFloat(b.conversions) || 0) - (parseFloat(b.clicks) || 0);
                return bDiff - aDiff;
            })
            .slice(0, 10);
    };

    const top10Data = getTop10BotTraffic();

    // For locations, filter to show only higher bot traffic (difference > 10)
    const getHigherBotTrafficLocations = () => {
        if (activeTab !== 'locations') return [];
        return currentData.filter(item => {
            const conversions = parseFloat(item.conversions) || 0;
            const clicks = parseFloat(item.clicks) || 0;
            const difference = conversions - clicks;
            return difference > 10; // Medium and High severity
        });
    };

    const higherBotTrafficLocations = getHigherBotTrafficLocations();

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
                    <div className="bot-traffic-title-content">
                        <h2><ShieldAlert size={30} className="title-icon" /> Bot Traffic Detection</h2>
                        <p>Identify suspicious advertising data where conversion volume exceeds click volume - an anomaly indicating bot activity or tracking issues</p>
                    </div>
                </div>
            </div>

            {/* Summary Metrics */}
            <div className="bot-traffic-metrics-grid bot-traffic-metrics-centered">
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
                        <span>At-Risk Spend</span>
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
                    <Filter size={18} className="filter-icon" />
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

            {/* Top 10 Bot Traffic Section */}
            {top10Data.length > 0 && (
                <div className="bot-traffic-top10-section">
                    <div className="top10-header">
                        <AlertTriangle size={24} />
                        <h3>Top 10 Bot Traffic - {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</h3>
                    </div>
                    <div className="top10-grid">
                        {top10Data.map((item, index) => {
                            const conversions = parseFloat(item.conversions) || 0;
                            const clicks = parseFloat(item.clicks) || 0;
                            const difference = conversions - clicks;
                            const severity = getSeverity(difference);
                            const cost = parseFloat(item.cost) || 0;
                            const name = item.campaigns || item.keywords || item.locations || 'N/A';
                            
                            return (
                                <div key={item.id || index} className="top10-card">
                                    <div className="top10-rank">#{index + 1}</div>
                                    <div className="top10-content">
                                        <div className="top10-name">{name.substring(0, 40)}{name.length > 40 ? '...' : ''}</div>
                                        <div className="top10-metrics">
                                            <span className="top10-difference">
                                                <strong>{formatNumber(difference)}</strong> difference
                                            </span>
                                            <span className="top10-severity">{getSeverityBadge(severity)}</span>
                                        </div>
                                        <div className="top10-cost">At-Risk: {formatCurrency(cost * (difference / (conversions || 1)))}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Higher Bot Traffic Locations Section */}
            {activeTab === 'locations' && higherBotTrafficLocations.length > 0 && (
                <div className="bot-traffic-higher-section">
                    <div className="higher-header">
                        <AlertOctagon size={24} />
                        <h3>Higher Bot Traffic Locations</h3>
                    </div>
                    <div className="higher-table-card">
                        <div className="bot-traffic-table-container">
                            <table className="bot-traffic-table">
                                <thead>
                                    <tr>
                                        <th>
                                            <div className="column-header">
                                                Location
                                                <InfoTooltip description="Geographic region showing bot traffic patterns" />
                                            </div>
                                        </th>
                                        <th>
                                            <div className="column-header">
                                                Campaign
                                                <InfoTooltip description="The parent campaign this location belongs to" />
                                            </div>
                                        </th>
                                        <th>
                                            <div className="column-header">
                                                Clicks
                                                <InfoTooltip description="Total clicks from users in this geographic location" />
                                            </div>
                                        </th>
                                        <th>
                                            <div className="column-header">
                                                Conversions
                                                <InfoTooltip description="Total conversions attributed to this location" />
                                            </div>
                                        </th>
                                        <th>
                                            <div className="column-header">
                                                Difference
                                                <InfoTooltip description="The anomaly value: conversions minus clicks. Positive values indicate bot traffic" />
                                            </div>
                                        </th>
                                        <th>
                                            <div className="column-header">
                                                Severity
                                                <InfoTooltip description="Risk level: High (difference >50), Medium (10-50), Low (1-10)" />
                                            </div>
                                        </th>
                                        <th>
                                            <div className="column-header">
                                                Cost
                                                <InfoTooltip description="Total amount spent targeting users in this location" />
                                            </div>
                                        </th>
                                        <th>
                                            <div className="column-header">
                                                Revenue
                                                <InfoTooltip description="Total revenue generated from this location" />
                                            </div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {higherBotTrafficLocations.map((item, index) => {
                                        const conversions = parseFloat(item.conversions) || 0;
                                        const clicks = parseFloat(item.clicks) || 0;
                                        const difference = conversions - clicks;
                                        const severity = getSeverity(difference);
                                        const cost = parseFloat(item.cost) || 0;
                                        const revenue = parseFloat(item.revenue) || 0;

                                        return (
                                            <tr key={item.id || index}>
                                                <td className="name-cell">{item.locations || 'N/A'}</td>
                                                <td className="name-cell">{item.campaigns || 'N/A'}</td>
                                                <td className="numeric">{formatNumber(clicks)}</td>
                                                <td className="numeric">{formatNumber(conversions)}</td>
                                                <td className="numeric highlight-cell">{formatNumber(difference)}</td>
                                                <td>{getSeverityBadge(severity)}</td>
                                                <td className="numeric">{formatCurrency(cost)}</td>
                                                <td className="numeric revenue-cell">{formatCurrency(revenue)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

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
                        <span className="stats-badge">
                            <AlertTriangle size={16} />
                            <strong>{formatNumber(currentData.length)}</strong> {activeTab === 'campaigns' ? 'campaigns flagged' : activeTab === 'keywords' ? 'keywords detected' : 'locations identified'} anomalous behavior
                        </span>
                    </div>
                    <div className="bot-traffic-table-container">
                        <table className="bot-traffic-table">
                            <thead>
                                <tr>
                                    {activeTab === 'campaigns' && (
                                        <>
                                            <th>
                                                <div className="column-header">
                                                    Campaign
                                                    <InfoTooltip description="The name of the marketing campaign showing bot traffic patterns" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Clicks
                                                    <InfoTooltip description="Total number of user clicks received on campaign ads" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Conversions
                                                    <InfoTooltip description="Total completed conversion actions attributed to this campaign" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Difference
                                                    <InfoTooltip description="The anomaly value: conversions minus clicks. Positive values indicate bot traffic or tracking issues" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Severity
                                                    <InfoTooltip description="Risk level: High (difference >50), Medium (10-50), Low (1-10)" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Ratio
                                                    <InfoTooltip description="Conversion to click ratio percentage. Values over 100% indicate anomalies" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Cost
                                                    <InfoTooltip description="Total amount spent on this campaign" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Revenue
                                                    <InfoTooltip description="Total revenue directly attributed to this campaign" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    At-Risk Spend €
                                                    <InfoTooltip description="Estimated budget at risk due to bot traffic, calculated from the difference ratio" />
                                                </div>
                                            </th>
                                        </>
                                    )}
                                    {activeTab === 'keywords' && (
                                        <>
                                            <th>
                                                <div className="column-header">
                                                    Keyword
                                                    <InfoTooltip description="The search term or phrase showing bot traffic patterns" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Campaign
                                                    <InfoTooltip description="The parent campaign this keyword belongs to" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Clicks
                                                    <InfoTooltip description="Total number of clicks generated from this keyword" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Conversions
                                                    <InfoTooltip description="Total conversions attributed to this keyword" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Difference
                                                    <InfoTooltip description="The anomaly value: conversions minus clicks. Positive values indicate bot traffic" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Severity
                                                    <InfoTooltip description="Risk level: High (difference >50), Medium (10-50), Low (1-10)" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Cost
                                                    <InfoTooltip description="Total amount spent bidding on this keyword" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Revenue
                                                    <InfoTooltip description="Total revenue generated from this keyword" />
                                                </div>
                                            </th>
                                        </>
                                    )}
                                    {activeTab === 'locations' && (
                                        <>
                                            <th>
                                                <div className="column-header">
                                                    Location
                                                    <InfoTooltip description="Geographic region showing bot traffic patterns" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Campaign
                                                    <InfoTooltip description="The parent campaign this location belongs to" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Clicks
                                                    <InfoTooltip description="Total clicks from users in this geographic location" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Conversions
                                                    <InfoTooltip description="Total conversions attributed to this location" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Difference
                                                    <InfoTooltip description="The anomaly value: conversions minus clicks. Positive values indicate bot traffic" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Severity
                                                    <InfoTooltip description="Risk level: High (difference >50), Medium (10-50), Low (1-10)" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Cost
                                                    <InfoTooltip description="Total amount spent targeting users in this location" />
                                                </div>
                                            </th>
                                            <th>
                                                <div className="column-header">
                                                    Revenue
                                                    <InfoTooltip description="Total revenue generated from this location" />
                                                </div>
                                            </th>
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

            {/* Informational Cards */}
            {currentData.length > 0 && (
                <div className="bot-traffic-info-cards">
                    {activeTab === 'campaigns' && (
                        <>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <AlertTriangle size={24} />
                                    <h3>Why Campaign Bot Traffic Happens</h3>
                                </div>
                                <div className="info-card-content">
                                    <p>Campaign-level bot traffic typically occurs when:</p>
                                    <ul>
                                        <li><strong>Automated Click Farms:</strong> Bots targeting entire campaigns to generate fake engagement metrics</li>
                                        <li><strong>Campaign-Level Tracking Issues:</strong> Conversion pixels firing multiple times per campaign impression</li>
                                        <li><strong>Attribution Window Problems:</strong> Conversions from other sources incorrectly attributed to campaigns</li>
                                        <li><strong>Data Aggregation Errors:</strong> Campaign-level data imports double-counting conversion events</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <ShieldAlert size={24} />
                                    <h3>Campaign Solutions</h3>
                                </div>
                                <div className="info-card-content">
                                    <ul>
                                        <li><strong>Pause Affected Campaigns:</strong> Immediately pause high-severity campaigns showing bot patterns</li>
                                        <li><strong>Review Campaign Settings:</strong> Check targeting, bidding, and conversion tracking configurations</li>
                                        <li><strong>Implement Campaign-Level Filters:</strong> Use platform-specific bot filtering at the campaign level</li>
                                        <li><strong>Audit Campaign Attribution:</strong> Verify conversion attribution models aren't causing double-counting</li>
                                        <li><strong>Monitor Campaign Performance:</strong> Set up alerts for campaigns with abnormal conversion/click ratios</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <AlertOctagon size={24} />
                                    <h3>Campaign Recommendations</h3>
                                </div>
                                <div className="info-card-content">
                                    <ul>
                                        <li><strong>Prioritize High-Impact Campaigns:</strong> Focus on campaigns with highest "At-Risk Spend" first</li>
                                        <li><strong>Review Campaign Structure:</strong> Examine if campaign organization is contributing to tracking issues</li>
                                        <li><strong>Reallocate Budget:</strong> Move budget from bot-affected campaigns to verified legitimate traffic sources</li>
                                        <li><strong>Document Campaign Issues:</strong> Keep records of affected campaigns for platform dispute resolution</li>
                                        <li><strong>Regular Campaign Audits:</strong> Weekly reviews of campaign-level bot traffic patterns</li>
                                    </ul>
                                </div>
                            </div>
                        </>
                    )}
                    {activeTab === 'keywords' && (
                        <>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <AlertTriangle size={24} />
                                    <h3>Why Keyword Bot Traffic Happens</h3>
                                </div>
                                <div className="info-card-content">
                                    <p>Keyword-level bot traffic typically occurs when:</p>
                                    <ul>
                                        <li><strong>Keyword Targeting Abuse:</strong> Bots specifically targeting high-value keywords to inflate metrics</li>
                                        <li><strong>Keyword-Level Conversion Tracking:</strong> Multiple conversion events attributed to single keyword clicks</li>
                                        <li><strong>Search Query Manipulation:</strong> Automated searches triggering keyword matches without real intent</li>
                                        <li><strong>Keyword Data Sync Issues:</strong> Keyword performance data incorrectly aggregated from multiple sources</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <ShieldAlert size={24} />
                                    <h3>Keyword Solutions</h3>
                                </div>
                                <div className="info-card-content">
                                    <ul>
                                        <li><strong>Exclude Problematic Keywords:</strong> Add high-severity keywords to negative keyword lists</li>
                                        <li><strong>Review Keyword Match Types:</strong> Tighten match types to reduce bot keyword matching</li>
                                        <li><strong>Implement Keyword-Level Filters:</strong> Use search query reports to identify and block bot patterns</li>
                                        <li><strong>Audit Keyword Bidding:</strong> Check if automated bidding is attracting bot traffic to specific keywords</li>
                                        <li><strong>Monitor Keyword Performance:</strong> Track conversion/click ratios at the keyword level daily</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <AlertOctagon size={24} />
                                    <h3>Keyword Recommendations</h3>
                                </div>
                                <div className="info-card-content">
                                    <ul>
                                        <li><strong>Focus on High-Cost Keywords:</strong> Prioritize keywords with highest "At-Risk Spend" for immediate action</li>
                                        <li><strong>Review Keyword Strategy:</strong> Evaluate if keyword selection is attracting bot traffic patterns</li>
                                        <li><strong>Adjust Keyword Bids:</strong> Lower bids on bot-affected keywords or pause them entirely</li>
                                        <li><strong>Build Negative Keyword Lists:</strong> Create lists of bot-affected keywords to prevent future targeting</li>
                                        <li><strong>Keyword Performance Tracking:</strong> Weekly analysis of keyword-level bot traffic trends</li>
                                    </ul>
                                </div>
                            </div>
                        </>
                    )}
                    {activeTab === 'locations' && (
                        <>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <AlertTriangle size={24} />
                                    <h3>Why Location Bot Traffic Happens</h3>
                                </div>
                                <div className="info-card-content">
                                    <p>Location-level bot traffic typically occurs when:</p>
                                    <ul>
                                        <li><strong>Geographic Targeting Abuse:</strong> Bots using VPNs or proxies to appear from specific locations</li>
                                        <li><strong>Location-Based Conversion Tracking:</strong> Conversions incorrectly attributed to location targeting</li>
                                        <li><strong>Regional Data Aggregation Issues:</strong> Location data incorrectly merged from multiple reporting sources</li>
                                        <li><strong>Location Targeting Misconfiguration:</strong> Overly broad location targeting attracting bot traffic</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <ShieldAlert size={24} />
                                    <h3>Location Solutions</h3>
                                </div>
                                <div className="info-card-content">
                                    <ul>
                                        <li><strong>Exclude Problematic Locations:</strong> Remove high-severity locations from targeting lists</li>
                                        <li><strong>Review Location Targeting Settings:</strong> Tighten geographic targeting to known legitimate markets</li>
                                        <li><strong>Implement Location-Based Filters:</strong> Use IP-based filtering to block known bot-heavy regions</li>
                                        <li><strong>Audit Location Data Sources:</strong> Verify location attribution isn't causing conversion double-counting</li>
                                        <li><strong>Monitor Location Performance:</strong> Track conversion/click ratios by location weekly</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bot-traffic-info-card">
                                <div className="info-card-header">
                                    <AlertOctagon size={24} />
                                    <h3>Location Recommendations</h3>
                                </div>
                                <div className="info-card-content">
                                    <ul>
                                        <li><strong>Prioritize High-Spend Locations:</strong> Focus on locations with highest "At-Risk Spend" first</li>
                                        <li><strong>Review Geographic Strategy:</strong> Evaluate if location targeting strategy is attracting bots</li>
                                        <li><strong>Refine Location Targeting:</strong> Narrow targeting to verified legitimate traffic regions</li>
                                        <li><strong>Build Location Exclusion Lists:</strong> Maintain lists of bot-affected locations for future campaigns</li>
                                        <li><strong>Location Performance Analysis:</strong> Monthly reviews of location-level bot traffic patterns</li>
                                    </ul>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export default BotTrafficView;
