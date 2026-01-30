import { useState, useEffect, useRef } from 'react';
import { Database, TrendingUp, TrendingDown, AlertCircle, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import './DataExplorer.css';

function InfoTooltip({ description, aggregation, analysis }) {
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
                    <div className="tooltip-row">
                        <strong>Description:</strong> <span>{description}</span>
                    </div>
                    <div className="tooltip-row">
                        <strong>Aggregation:</strong> <span>{aggregation}</span>
                    </div>
                    <div className="tooltip-row">
                        <strong>Analysis Type:</strong> <span>{analysis}</span>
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
                    { key: 'campaigns', label: 'Campaign', type: 'name', description: 'Unique campaign name identifying the marketing initiative', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total amount spent on this campaign across all channels', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'clicks', label: 'Clicks', type: 'number', description: 'Total number of user clicks received on campaign ads', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'conversions', label: 'Conversions', type: 'number', description: 'Total completed conversion actions from campaign traffic', aggregation: 'SUM', analysis: 'Performance Metrics' },
                    { key: 'engagements_rate', label: 'Engagement Rate', type: 'percent', description: 'Percentage of users who actively engaged with campaign content', aggregation: 'AVG', analysis: 'Engagement Analysis' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend - revenue generated per dollar spent', aggregation: 'AVG', analysis: 'ROI Analysis' },
                    { key: 'revenue', label: 'Revenue', type: 'currency', description: 'Total revenue directly attributed to this campaign', aggregation: 'SUM', analysis: 'Revenue Analysis' },
                ];
            case 'keywords':
                return [
                    { key: 'keywords', label: 'Keyword', type: 'name', description: 'Search term or phrase targeted in paid search campaigns', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total amount spent bidding on this keyword across all campaigns', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'clicks', label: 'Clicks', type: 'number', description: 'Total number of clicks generated from this keyword', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'engagements', label: 'Engagement', type: 'number', description: 'Total user interactions triggered by this keyword', aggregation: 'SUM', analysis: 'Engagement Analysis' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend - revenue per dollar spent on this keyword', aggregation: 'AVG', analysis: 'ROI Analysis' },
                ];
            case 'ads':
                return [
                    { key: 'ad_name', label: 'Ad Name', type: 'name', description: 'Unique identifier for the ad creative or ad variation', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total amount spent on displaying this specific ad creative', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'interactions', label: 'Interactions', type: 'number', description: 'Total number of interactions this ad creative has received', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'engagements', label: 'Engagement', type: 'number', description: 'Total user interactions with this ad creative', aggregation: 'SUM', analysis: 'Engagement Analysis' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend - revenue per dollar spent on this ad', aggregation: 'AVG', analysis: 'ROI Analysis' },
                ];
            case 'locations':
                return [
                    { key: 'locations', label: 'Location', type: 'name', description: 'Geographic region or market where ads were displayed', aggregation: 'None', analysis: 'Identification' },
                    { key: 'cost', label: 'Cost', type: 'currency', description: 'Total amount spent targeting users in this location', aggregation: 'SUM', analysis: 'Cost Analysis' },
                    { key: 'clicks', label: 'Clicks', type: 'number', description: 'Total clicks from users in this geographic location', aggregation: 'SUM', analysis: 'Traffic Metrics' },
                    { key: 'roas', label: 'ROAS', type: 'number', description: 'Return on Ad Spend - revenue per dollar spent in this location', aggregation: 'AVG', analysis: 'ROI Analysis' },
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
                            <p>Deep dive into your top and bottom performers. Compare cost, engagement, and returns across your campaigns, keywords, ads, and locations</p>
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
                            <p>Deep dive into your top and bottom performers. Compare cost, engagement, and returns across your campaigns, keywords, ads, and locations</p>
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
                        <p>Deep dive into your top and bottom performers. Compare cost, engagement, and returns across your campaigns, keywords, ads, and locations</p>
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
