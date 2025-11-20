import { useState, useEffect } from 'react';
import { Lightbulb, TrendingUp, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import './ActionableInsights.css';

function ActionableInsights() {
    const [insights, setInsights] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [dataStats, setDataStats] = useState(null);

    useEffect(() => {
        fetchInsights();
    }, []);

    const fetchInsights = async () => {
        setLoading(true);
        setError(null);

        try {
            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/actionable-insights`;

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Failed to fetch insights');
            }

            const result = await response.json();

            if (result.success) {
                setInsights(result.data);
                setDataStats(result.dataStats);
            } else {
                throw new Error(result.error || 'Failed to generate insights');
            }
        } catch (err) {
            console.error('Error fetching insights:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const getImpactColor = (impact) => {
        switch (impact) {
            case 'high':
                return '#ef4444';
            case 'medium':
                return '#f59e0b';
            case 'low':
                return '#10b981';
            default:
                return '#6b7280';
        }
    };

    const getImpactIcon = (impact) => {
        switch (impact) {
            case 'high':
                return AlertCircle;
            case 'medium':
                return TrendingUp;
            case 'low':
                return CheckCircle;
            default:
                return Lightbulb;
        }
    };

    const getCategoryColor = (category) => {
        switch (category) {
            case 'cost-optimization':
                return '#10b981';
            case 'engagement':
                return '#3b82f6';
            case 'roas':
                return '#8b5cf6';
            case 'geographic':
                return '#f59e0b';
            case 'keyword-performance':
                return '#ec4899';
            default:
                return '#6b7280';
        }
    };

    if (loading) {
        return (
            <div className="actionable-insights">
                <div className="insights-header">
                    <div className="insights-title-section">
                        <Lightbulb size={32} />
                        <div>
                            <h2>Actionable Insights</h2>
                            <p>AI-powered recommendations based on your data</p>
                        </div>
                    </div>
                </div>
                <div className="insights-loading">
                    <div className="loading-spinner"></div>
                    <p>Analyzing your campaign data...</p>
                    <p className="loading-subtext">This may take 10-15 seconds</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="actionable-insights">
                <div className="insights-header">
                    <div className="insights-title-section">
                        <Lightbulb size={32} />
                        <div>
                            <h2>Actionable Insights</h2>
                            <p>AI-powered recommendations based on your data</p>
                        </div>
                    </div>
                </div>
                <div className="insights-error">
                    <AlertCircle size={48} />
                    <h3>Failed to load insights</h3>
                    <p>{error}</p>
                    <button onClick={fetchInsights} className="retry-button">
                        <RefreshCw size={16} />
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="actionable-insights">
            <div className="insights-header">
                <div className="insights-title-section">
                    <Lightbulb size={32} />
                    <div>
                        <h2>Top 10 Actionable Insights</h2>
                        <p>AI-powered recommendations based on annual campaign performance</p>
                    </div>
                </div>
                <button onClick={fetchInsights} className="refresh-button" title="Refresh insights">
                    <RefreshCw size={18} />
                    Refresh
                </button>
            </div>

            {insights?.summary && (
                <div className="insights-summary">
                    <h3>Executive Summary</h3>
                    <p>{insights.summary}</p>
                </div>
            )}

            <div className="insights-grid">
                {insights?.insights?.slice(0, 10).map((insight, index) => {
                    const ImpactIcon = getImpactIcon(insight.impact);
                    return (
                        <div
                            key={index}
                            className="insight-card"
                            style={{
                                '--impact-color': getImpactColor(insight.impact),
                                '--category-color': getCategoryColor(insight.category)
                            }}
                        >
                            <div className="insight-header">
                                <div className="insight-priority">#{insight.priority}</div>
                                <div className="insight-impact">
                                    <ImpactIcon size={16} />
                                    <span>{insight.impact}</span>
                                </div>
                            </div>

                            <h3 className="insight-title">{insight.title}</h3>

                            <div className="insight-category">
                                {insight.category.replace(/-/g, ' ')}
                            </div>

                            <p className="insight-description">{insight.description}</p>

                            <div className="insight-action">
                                <strong>Action:</strong> {insight.action}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default ActionableInsights;
