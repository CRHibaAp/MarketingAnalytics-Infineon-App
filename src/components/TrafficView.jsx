import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, BarChart3, DollarSign, MousePointer, Hash, AlertCircle } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import { formatNumber, formatCurrency } from '../utils/formatters';
import './TrafficView.css';

function TrafficView() {
    const [trafficData, setTrafficData] = useState([]);
    const [summaryData, setSummaryData] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedMetric, setSelectedMetric] = useState('all');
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
        fetchTrafficData();
    }, []);

    const fetchTrafficData = async () => {
        setLoading(true);
        setError(null);

        try {
            const { data, error } = await supabase
                .from('traffic_analytics')
                .select('*')
                .order('month', { ascending: true });

            if (error) throw error;

            setTrafficData(data || []);
            calculateSummaries(data || []);
        } catch (err) {
            console.error('Error fetching traffic data:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const calculateSummaries = (data) => {
        const metrics = {
            'Organic Traffic': 0,
            'Organic Keywords': 0,
            'Organic Traffic Cost': 0,
            'Paid Traffic': 0,
            'Paid Keywords': 0,
            'Paid Traffic Cost': 0
        };

        data.forEach(record => {
            if (metrics.hasOwnProperty(record.metric)) {
                metrics[record.metric] += parseFloat(record.value) || 0;
            }
        });

        setSummaryData(metrics);
    };

    const getChartData = () => {
        const monthlyData = {};

        trafficData.forEach(record => {
            if (!monthlyData[record.month]) {
                monthlyData[record.month] = { month: record.month };
            }
            monthlyData[record.month][record.metric] = parseFloat(record.value) || 0;
        });

        return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
    };

    const getMetricConfig = () => {
        switch (selectedMetric) {
            case 'all':
                return {
                    title: 'All Metrics Overview',
                    metrics: [
                        { key: 'Organic Traffic', color: '#10b981', name: 'Organic Traffic' },
                        { key: 'Organic Keywords', color: '#3b82f6', name: 'Organic Keywords' },
                        { key: 'Organic Traffic Cost', color: '#f59e0b', name: 'Organic Cost' }
                    ]
                };
            case 'traffic':
                return {
                    title: 'Traffic Trends',
                    metrics: [
                        { key: 'Organic Traffic', color: '#10b981', name: 'Organic' },
                        { key: 'Paid Traffic', color: '#f59e0b', name: 'Paid' }
                    ]
                };
            case 'keywords':
                return {
                    title: 'Keyword Trends',
                    metrics: [
                        { key: 'Organic Keywords', color: '#10b981', name: 'Organic' },
                        { key: 'Paid Keywords', color: '#f59e0b', name: 'Paid' }
                    ]
                };
            case 'cost':
                return {
                    title: 'Cost Trends',
                    metrics: [
                        { key: 'Organic Traffic Cost', color: '#3b82f6', name: 'Organic' },
                        { key: 'Paid Traffic Cost', color: '#f59e0b', name: 'Paid' }
                    ]
                };
            default:
                return { title: '', metrics: [] };
        }
    };

    const formatTooltipValue = (value, name) => {
        if (selectedMetric === 'cost' || selectedMetric === 'all') {
            if (name.includes('Cost')) {
                return formatCurrency(value);
            }
        }
        return formatNumber(value);
    };

    const calculateChange = (metricName) => {
        const monthlyData = trafficData.filter(d => d.metric === metricName);
        if (monthlyData.length < 2) return { percent: 0, direction: 'neutral' };

        const sortedData = monthlyData.sort((a, b) => a.month.localeCompare(b.month));
        const latest = parseFloat(sortedData[sortedData.length - 1]?.value) || 0;
        const previous = parseFloat(sortedData[sortedData.length - 2]?.value) || 0;

        if (previous === 0) return { percent: 0, direction: 'neutral' };

        const percent = ((latest - previous) / previous) * 100;
        const direction = percent > 0 ? 'positive' : percent < 0 ? 'negative' : 'neutral';

        return { percent: Math.abs(percent), direction };
    };

    if (loading) {
        return (
            <div className="traffic-view">
                <div className="traffic-loading">
                    <div className="traffic-loading-spinner"></div>
                    <p>Loading traffic analytics...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="traffic-view">
                <div className="traffic-error">
                    <AlertCircle size={64} />
                    <h3>Failed to load traffic data</h3>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    const chartData = getChartData();
    const config = getMetricConfig();

    const organicTrafficChange = calculateChange('Organic Traffic');
    const organicKeywordsChange = calculateChange('Organic Keywords');
    const organicCostChange = calculateChange('Organic Traffic Cost');
    const paidTrafficChange = calculateChange('Paid Traffic');

    return (
        <div className={`traffic-view ${isDarkMode ? 'dark' : ''}`}>
            <div className="traffic-header">
                <div className="traffic-title-section">
                    <BarChart3 size={32} />
                    <div>
                        <h2>Traffic Analytics</h2>
                        <p>Track organic and paid traffic trends over time. Monitor visitor volume, keyword rankings, and estimated traffic value to identify growth opportunities</p>
                    </div>
                </div>
            </div>

            <div className="traffic-metrics-grid">
                <div className="traffic-metric-card">
                    <div className="traffic-metric-header">
                        <div className="traffic-metric-label">
                            <div className="traffic-metric-icon organic">
                                <MousePointer size={20} />
                            </div>
                            Organic Traffic
                        </div>
                    </div>
                    <div className="traffic-metric-value">
                        {formatNumber(summaryData['Organic Traffic'])}
                    </div>
                    <div className={`traffic-metric-change ${organicTrafficChange.direction}`}>
                        {organicTrafficChange.direction === 'positive' ? (
                            <TrendingUp size={16} />
                        ) : organicTrafficChange.direction === 'negative' ? (
                            <TrendingDown size={16} />
                        ) : null}
                        <span>{organicTrafficChange.percent.toFixed(1)}% from last month</span>
                    </div>
                </div>

                <div className="traffic-metric-card">
                    <div className="traffic-metric-header">
                        <div className="traffic-metric-label">
                            <div className="traffic-metric-icon organic">
                                <Hash size={20} />
                            </div>
                            Organic Keywords
                        </div>
                    </div>
                    <div className="traffic-metric-value">
                        {formatNumber(summaryData['Organic Keywords'])}
                    </div>
                    <div className={`traffic-metric-change ${organicKeywordsChange.direction}`}>
                        {organicKeywordsChange.direction === 'positive' ? (
                            <TrendingUp size={16} />
                        ) : organicKeywordsChange.direction === 'negative' ? (
                            <TrendingDown size={16} />
                        ) : null}
                        <span>{organicKeywordsChange.percent.toFixed(1)}% from last month</span>
                    </div>
                </div>

                <div className="traffic-metric-card">
                    <div className="traffic-metric-header">
                        <div className="traffic-metric-label">
                            <div className="traffic-metric-icon cost">
                                <DollarSign size={20} />
                            </div>
                            Organic Cost
                        </div>
                    </div>
                    <div className="traffic-metric-value">
                        {formatCurrency(summaryData['Organic Traffic Cost'])}
                    </div>
                    <div className={`traffic-metric-change ${organicCostChange.direction}`}>
                        {organicCostChange.direction === 'positive' ? (
                            <TrendingUp size={16} />
                        ) : organicCostChange.direction === 'negative' ? (
                            <TrendingDown size={16} />
                        ) : null}
                        <span>{organicCostChange.percent.toFixed(1)}% from last month</span>
                    </div>
                </div>

                <div className="traffic-metric-card">
                    <div className="traffic-metric-header">
                        <div className="traffic-metric-label">
                            <div className="traffic-metric-icon paid">
                                <MousePointer size={20} />
                            </div>
                            Paid Traffic
                        </div>
                    </div>
                    <div className="traffic-metric-value">
                        {formatNumber(summaryData['Paid Traffic'])}
                    </div>
                    <div className={`traffic-metric-change ${paidTrafficChange.direction}`}>
                        {paidTrafficChange.direction === 'positive' ? (
                            <TrendingUp size={16} />
                        ) : paidTrafficChange.direction === 'negative' ? (
                            <TrendingDown size={16} />
                        ) : null}
                        <span>{paidTrafficChange.percent.toFixed(1)}% from last month</span>
                    </div>
                </div>
            </div>

            <div className="traffic-charts-section">
                <div className="traffic-chart-header">
                    <h3 className="traffic-chart-title">{config.title}</h3>
                    <div className="traffic-chart-filters">
                        <button
                            className={`traffic-filter-button ${selectedMetric === 'all' ? 'active' : ''}`}
                            onClick={() => setSelectedMetric('all')}
                        >
                            All
                        </button>
                        <button
                            className={`traffic-filter-button ${selectedMetric === 'traffic' ? 'active' : ''}`}
                            onClick={() => setSelectedMetric('traffic')}
                        >
                            Traffic
                        </button>
                        <button
                            className={`traffic-filter-button ${selectedMetric === 'keywords' ? 'active' : ''}`}
                            onClick={() => setSelectedMetric('keywords')}
                        >
                            Keywords
                        </button>
                        <button
                            className={`traffic-filter-button ${selectedMetric === 'cost' ? 'active' : ''}`}
                            onClick={() => setSelectedMetric('cost')}
                        >
                            Cost
                        </button>
                    </div>
                </div>

                <div className="traffic-chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <defs>
                                {config.metrics.map((metric, index) => (
                                    <linearGradient key={metric.key} id={`gradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={metric.color} stopOpacity={0.3} />
                                        <stop offset="95%" stopColor={metric.color} stopOpacity={0} />
                                    </linearGradient>
                                ))}
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#334155' : '#e2e8f0'} />
                            <XAxis
                                dataKey="month"
                                stroke={isDarkMode ? '#94a3b8' : '#64748b'}
                                tick={{ fontSize: 12, fill: isDarkMode ? '#94a3b8' : '#64748b' }}
                                tickFormatter={(value) => {
                                    const [year, month] = value.split('-');
                                    return `${month}/${year.slice(2)}`;
                                }}
                            />
                            <YAxis
                                stroke={isDarkMode ? '#94a3b8' : '#64748b'}
                                tick={{ fontSize: 12, fill: isDarkMode ? '#94a3b8' : '#64748b' }}
                                tickFormatter={(value) => {
                                    if (selectedMetric === 'cost') {
                                        return `$${(value / 1000).toFixed(0)}k`;
                                    }
                                    return (value / 1000).toFixed(0) + 'k';
                                }}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: isDarkMode ? '#1e293b' : 'white',
                                    border: isDarkMode ? '1px solid #334155' : '1px solid #e2e8f0',
                                    borderRadius: '8px',
                                    padding: '12px',
                                    color: isDarkMode ? '#f1f5f9' : '#1e293b'
                                }}
                                formatter={formatTooltipValue}
                            />
                            <Legend
                                wrapperStyle={{ paddingTop: '20px' }}
                                iconType="circle"
                            />
                            {config.metrics.map((metric, index) => (
                                <Area
                                    key={metric.key}
                                    type="monotone"
                                    dataKey={metric.key}
                                    name={metric.name}
                                    stroke={metric.color}
                                    strokeWidth={2}
                                    fill={`url(#gradient-${index})`}
                                    dot={{ fill: metric.color, r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            ))}
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}

export default TrafficView;
