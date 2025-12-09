import { useState, useEffect, useRef } from 'react';
import { Database, TrendingUp, TrendingDown, AlertCircle, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import './DataExplorer.css';

function InfoTooltip({ description, aggregation, analysis }) {
    const [tooltipStyle, setTooltipStyle] = useState({});
    const [isVisible, setIsVisible] = useState(false);
    const iconRef = useRef(null);
    const tooltipRef = useRef(null);

    const handleMouseEnter = () => {
        setIsVisible(true);
        setTimeout(() => {
            if (iconRef.current && tooltipRef.current) {
                const iconRect = iconRef.current.getBoundingClientRect();
                const tooltipRect = tooltipRef.current.getBoundingClientRect();

                const margin = 20;
                const offset = 12;

                let top;
                let left;

                const spaceBelow = window.innerHeight - iconRect.bottom;
                const spaceAbove = iconRect.top;
                const spaceRight = window.innerWidth - iconRect.right;
                const spaceLeft = iconRect.left;

                if (spaceBelow >= tooltipRect.height + offset) {
                    top = iconRect.bottom + offset;
                    left = iconRect.right - tooltipRect.width;
                } else if (spaceAbove >= tooltipRect.height + offset) {
                    top = iconRect.top - tooltipRect.height - offset;
                    left = iconRect.right - tooltipRect.width;
                } else if (spaceRight >= tooltipRect.width + offset) {
                    top = iconRect.top + (iconRect.height / 2) - (tooltipRect.height / 2);
                    left = iconRect.right + offset;
                } else {
                    top = iconRect.top + (iconRect.height / 2) - (tooltipRect.height / 2);
                    left = iconRect.left - tooltipRect.width - offset;
                }

                if (left < margin) {
                    left = margin;
                }
                if (left + tooltipRect.width > window.innerWidth - margin) {
                    left = window.innerWidth - tooltipRect.width - margin;
                }

                if (top < margin) {
                    top = margin;
                }
                if (top + tooltipRect.height > window.innerHeight - margin) {
                    top = window.innerHeight - tooltipRect.height - margin;
                }

                setTooltipStyle({
                    top: `${top}px`,
                    left: `${left}px`,
                    opacity: 1,
                    visibility: 'visible'
                });
            }
        }, 0);
    };

    const handleMouseLeave = () => {
        setIsVisible(false);
        setTooltipStyle({});
    };

    return (
        <div
            className="info-icon-wrapper"
            ref={iconRef}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            <Info size={14} className="info-icon" />
            {isVisible && (
                <div
                    ref={tooltipRef}
                    className="metric-tooltip"
                    style={tooltipStyle}
                >
                    <div className="tooltip-row">
                        <strong>Description:</strong> {description}
                    </div>
                    <div className="tooltip-row">
                        <strong>Aggregation:</strong> {aggregation}
                    </div>
                    <div className="tooltip-row">
                        <strong>Analysis Type:</strong> {analysis}
                    </div>
                </div>
            )}
        </div>
    );
}

function DataExplorer() {
    const [dataType, setDataType] = useState('campaigns');
    const [topData, setTopData] = useState([]);
    const [bottomData, setBottomData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchData();
    }, [dataType]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);

        try {
            const [topResult, bottomResult] = await Promise.all([
                supabase
                    .from(dataType)
                    .select('*')
                    .not('cost', 'is', null)
                    .order('cost', { ascending: false, nullsFirst: false })
                    .limit(20),
                supabase
                    .from(dataType)
                    .select('*')
                    .not('cost', 'is', null)
                    .gt('cost', 0)
                    .order('cost', { ascending: true, nullsFirst: false })
                    .limit(20),
            ]);

            if (topResult.error) throw topResult.error;
            if (bottomResult.error) throw bottomResult.error;

            setTopData(topResult.data || []);
            setBottomData(bottomResult.data || []);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const getColumns = () => {
        switch (dataType) {
            case 'campaigns':
                return [
                    { key: 'campaign', label: 'Campaign', type: 'name', description: 'Campaign identifier', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total advertising spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'clicks', label: 'Clicks', type: 'number', description: 'Total number of clicks received', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'conversions', label: 'Conversions', type: 'number', description: 'Total conversions achieved', aggregation: 'SUM', analysis: 'Performance Metrics' },
                    { key: 'engagementrate', label: 'Engagement Rate', type: 'percent', description: 'User engagement percentage', aggregation: 'AVG', analysis: 'Engagement Analysis' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
                    { key: 'revenue', label: 'Revenue', type: 'currency', description: 'Total revenue generated', aggregation: 'SUM', analysis: 'Revenue Analysis' },
                ];
            case 'keywords':
                return [
                    { key: 'keyword', label: 'Keyword', type: 'name', description: 'Search keyword used', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total keyword advertising spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'clicks', label: 'Clicks', type: 'number', description: 'Total clicks on keyword', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'engagements', label: 'Engagement', type: 'number', description: 'User engagement count', aggregation: 'SUM', analysis: 'Engagement Analysis' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
                ];
            case 'ads':
                return [
                    { key: 'ad_name', label: 'Ad Name', type: 'name', description: 'Ad creative identifier', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total ad spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'clicks', label: 'Clicks', type: 'number', description: 'Total clicks received', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'engagements', label: 'Engagement', type: 'number', description: 'User engagement count', aggregation: 'SUM', analysis: 'Engagement Analysis' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
                ];
            case 'locations':
                return [
                    { key: 'location', label: 'Location', type: 'name', description: 'Geographic location', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total location spend', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'clicks', label: 'Clicks', type: 'number', description: 'Total clicks from location', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend ratio', aggregation: 'AVG', analysis: 'ROI Analysis' },
                ];
            default:
                return [];
        }
    };

    const formatValue = (value, type) => {
        if (value === null || value === undefined) return '-';

        switch (type) {
            case 'currency':
                return formatCurrency(value);
            case 'number':
                return formatNumber(value);
            case 'percent':
                return formatPercent(value);
            default:
                return value;
        }
    };

    const renderTable = (data, title, icon) => {
        if (data.length === 0) {
            return (
                <div className="no-data">
                    <AlertCircle size={32} />
                    <p>No data available</p>
                </div>
            );
        }

        const columns = getColumns();

        return (
            <div className={`data-section ${title.toLowerCase()}`}>
                <div className={`section-header ${title.toLowerCase()}`}>
                    {icon}
                    <h3>{title} 20 by Cost</h3>
                    <span className="record-count">{data.length} records</span>
                </div>
                <div className="data-table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                {columns.map((col) => (
                                    <th key={col.key}>
                                        <div className="column-header">
                                            <span>{col.label}</span>
                                            {col.description && (
                                                <InfoTooltip
                                                    description={col.description}
                                                    aggregation={col.aggregation}
                                                    analysis={col.analysis}
                                                />
                                            )}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((row, index) => (
                                <tr key={row.id || index}>
                                    <td className="numeric">{index + 1}</td>
                                    {columns.map((col) => (
                                        <td
                                            key={col.key}
                                            className={col.type === 'name' ? 'name-cell' : 'numeric'}
                                        >
                                            {formatValue(row[col.key], col.type)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="data-explorer">
                <div className="explorer-header">
                    <div className="explorer-title-section">
                        <Database size={32} />
                        <div>
                            <h2>Data Explorer</h2>
                            <p>View top 20 and bottom 20 records by cost with engagement metrics</p>
                        </div>
                    </div>
                </div>
                <div className="explorer-loading">
                    <div className="loading-spinner"></div>
                    <p>Loading data...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="data-explorer">
                <div className="explorer-header">
                    <div className="explorer-title-section">
                        <Database size={32} />
                        <div>
                            <h2>Data Explorer</h2>
                            <p>View top 20 and bottom 20 records by cost with engagement metrics</p>
                        </div>
                    </div>
                </div>
                <div className="explorer-error">
                    <AlertCircle size={48} />
                    <h3>Failed to load data</h3>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="data-explorer">
            <div className="explorer-header">
                <div className="explorer-title-section">
                    <Database size={32} />
                    <div>
                        <h2>Data Explorer</h2>
                        <p>View top 20 and bottom 20 records by cost with engagement metrics</p>
                    </div>
                </div>
                <div className="data-type-selector">
                    <button
                        className={`data-type-button ${dataType === 'campaigns' ? 'active' : ''}`}
                        onClick={() => setDataType('campaigns')}
                    >
                        Campaigns
                    </button>
                    <button
                        className={`data-type-button ${dataType === 'keywords' ? 'active' : ''}`}
                        onClick={() => setDataType('keywords')}
                    >
                        Keywords
                    </button>
                    <button
                        className={`data-type-button ${dataType === 'ads' ? 'active' : ''}`}
                        onClick={() => setDataType('ads')}
                    >
                        Ads
                    </button>
                    <button
                        className={`data-type-button ${dataType === 'locations' ? 'active' : ''}`}
                        onClick={() => setDataType('locations')}
                    >
                        Locations
                    </button>
                </div>
            </div>

            <div className="data-sections">
                {renderTable(topData, 'Top', <TrendingUp size={24} />)}
                {renderTable(bottomData, 'Bottom', <TrendingDown size={24} />)}
            </div>
        </div>
    );
}

export default DataExplorer;
