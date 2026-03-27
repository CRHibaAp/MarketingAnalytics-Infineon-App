import { useState, useEffect } from 'react';
import { fetchCompetitors } from '../lib/api';
import { Search, TrendingUp, TrendingDown, ExternalLink, Target, Globe, DollarSign, Users, X } from 'lucide-react';
import { formatNumber, formatCurrency } from '../utils/formatters';
import './CompetitorView.css';

export default function CompetitorView({ selectedFilter, onClearFilter }) {
    const [competitors, setCompetitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('competitor_relevance');
    const [sortOrder, setSortOrder] = useState('desc');
    const [stats, setStats] = useState(null);

    useEffect(() => {
        loadCompetitors();
    }, [sortBy, sortOrder]);

    useEffect(() => {
        if (selectedFilter && selectedFilter.type === 'competitor' && selectedFilter.value) {
            setSearchTerm(selectedFilter.value);
        }
    }, [selectedFilter]);

    const loadCompetitors = async () => {
        setLoading(true);
        try {
            const data = await fetchCompetitors({ limit: 100 });

            // Client-side sort
            const sorted = (data || []).sort((a, b) => {
                const aVal = a[sortBy] ?? 0;
                const bVal = b[sortBy] ?? 0;
                return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
            });

            setCompetitors(sorted);
            calculateStats(sorted);
        } catch (error) {
            console.error('Error fetching competitors:', error);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (data) => {
        if (data.length === 0) return;

        const totalOrganicTraffic = data.reduce((sum, c) => sum + (c.organic_traffic || 0), 0);
        const totalOrganicCost = data.reduce((sum, c) => sum + parseFloat(c.organic_cost || 0), 0);
        const totalKeywords = data.reduce((sum, c) => sum + (c.organic_keywords || 0), 0);
        const topCompetitor = data.reduce((top, c) =>
            c.competitor_relevance > top.competitor_relevance ? c : top, data[0]);

        setStats({
            totalCompetitors: data.length,
            totalOrganicTraffic,
            totalOrganicCost,
            totalKeywords,
            topCompetitor: topCompetitor?.domain || 'N/A',
            topRelevance: topCompetitor?.competitor_relevance || 0
        });
    };

    const filteredCompetitors = competitors.filter(comp =>
        comp.domain.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleSort = (field) => {
        if (sortBy === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortBy(field);
            setSortOrder('desc');
        }
    };

    const getRelevanceColor = (relevance) => {
        if (relevance >= 0.08) return 'high';
        if (relevance >= 0.05) return 'medium';
        return 'low';
    };

    const getMetricIcon = (metric) => {
        switch (metric) {
            case 'organic_traffic': return <TrendingUp size={16} />;
            case 'organic_cost': return <DollarSign size={16} />;
            case 'organic_keywords': return <Target size={16} />;
            case 'adwords_keywords': return <Users size={16} />;
            default: return <Globe size={16} />;
        }
    };

    const getTrafficTrendColor = (traffic) => {
        return traffic >= 50000 ? 'trend-positive' : 'trend-negative';
    };

    if (loading) {
        return (
            <div className="competitor-view">
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading competitive intelligence...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="competitor-view">
            <div className="competitor-header">
                <div className="header-content">
                    <h1>Competitive Intelligence</h1>
                    <div className="subtitle-row">
                        <p className="subtitle">Benchmark your performance against competitors. Discover their top keywords, traffic sources, and market positioning to identify gaps and opportunities</p>
                        <div className="search-box">
                            <Search size={20} />
                            <input
                                type="text"
                                placeholder="Search competitors by domain..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {stats && (
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-icon competitors">
                            <Globe size={24} />
                        </div>
                        <div className="stat-content">
                            <span className="stat-label">Total Competitors</span>
                            <span className="stat-value">{formatNumber(stats.totalCompetitors)}</span>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon traffic">
                            <TrendingUp size={24} />
                        </div>
                        <div className="stat-content">
                            <span className="stat-label">Combined Traffic</span>
                            <span className="stat-value">{formatNumber(stats.totalOrganicTraffic)}</span>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon cost">
                            <DollarSign size={24} />
                        </div>
                        <div className="stat-content">
                            <span className="stat-label">Market Value</span>
                            <span className="stat-value">{formatCurrency(stats.totalOrganicCost)}</span>
                        </div>
                    </div>

                    <div className="stat-card">
                        <div className="stat-icon keywords">
                            <Target size={24} />
                        </div>
                        <div className="stat-content">
                            <span className="stat-label">Total Keywords</span>
                            <span className="stat-value">{formatNumber(stats.totalKeywords)}</span>
                        </div>
                    </div>
                </div>
            )}

            {selectedFilter && selectedFilter.type === 'competitor' && (
                <div className="active-filter-badge">
                    <span className="filter-badge-label">Filtered by competitor:</span>
                    <span className="filter-badge-value">{selectedFilter.value}</span>
                    <button
                        className="filter-badge-clear"
                        onClick={() => {
                            setSearchTerm('');
                            if (onClearFilter) onClearFilter();
                        }}
                        title="Clear filter"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <>
                <div className="competitor-table-container">
                    <div className="competitor-table-wrapper">
                        <table className="competitor-table">
                            <thead>
                                <tr>
                                    <th>Relevance</th>
                                    <th>Competitor</th>
                                    <th>Organic Traffic</th>
                                    <th>Organic Value</th>
                                    <th>Keywords</th>
                                    <th>Common</th>
                                    <th>Paid Ads</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredCompetitors.map((competitor) => (
                                    <tr key={competitor.id} className="competitor-row">
                                        <td>
                                            <div className={`relevance-badge ${getRelevanceColor(competitor.competitor_relevance)}`}>
                                                {(competitor.competitor_relevance * 100).toFixed(1)}%
                                            </div>
                                        </td>
                                        <td className="domain-cell">
                                            <div className="domain-info">
                                                <Globe size={16} className="domain-icon" />
                                                <span className="domain-name">{competitor.domain}</span>
                                            </div>
                                        </td>
                                        <td className="metric-cell">
                                            <div className={`metric-value ${getTrafficTrendColor(competitor.organic_traffic)}`}>
                                                {competitor.organic_traffic >= 50000 ? (
                                                    <TrendingUp size={14} />
                                                ) : (
                                                    <TrendingDown size={14} />
                                                )}
                                                {formatNumber(competitor.organic_traffic)}
                                            </div>
                                        </td>
                                        <td className="metric-cell">
                                            <div className="metric-value">
                                                <DollarSign size={14} />
                                                {formatCurrency(competitor.organic_cost)}
                                            </div>
                                        </td>
                                        <td className="text-center">{formatNumber(competitor.organic_keywords)}</td>
                                        <td className="text-center">
                                            <span className="common-keywords">{formatNumber(competitor.common_keywords)}</span>
                                        </td>
                                        <td className="text-center">
                                            {competitor.adwords_keywords > 0 ? (
                                                <span className="paid-badge">{formatNumber(competitor.adwords_keywords)}</span>
                                            ) : (
                                                <span className="no-ads">-</span>
                                            )}
                                        </td>
                                        <td>
                                            <a
                                                href={`https://${competitor.domain}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="visit-link"
                                                title={`Visit ${competitor.domain}`}
                                            >
                                                <ExternalLink size={16} />
                                            </a>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {filteredCompetitors.length === 0 && (
                            <div className="no-results">
                                <Globe size={48} />
                                <p>No competitors found matching your search.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="competitor-insights">
                    <div className="insight-card">
                        <h3>Market Overview</h3>
                        <p>
                            Monitoring <strong>{stats?.totalCompetitors}</strong> competitors in your market space.
                            Top competitor <strong>{stats?.topCompetitor}</strong> has a relevance score of{' '}
                            <strong>{(stats?.topRelevance * 100).toFixed(1)}%</strong>.
                        </p>
                    </div>

                    <div className="insight-card">
                        <h3>Traffic Insights</h3>
                        <p>
                            Combined organic traffic across competitors: <strong>{formatNumber(stats?.totalOrganicTraffic)}</strong> visits/month,
                            valued at <strong>{formatCurrency(stats?.totalOrganicCost)}</strong>.
                        </p>
                    </div>

                    <div className="insight-card">
                        <h3>Keyword Opportunities</h3>
                        <p>
                            Competitors collectively rank for <strong>{formatNumber(stats?.totalKeywords)}</strong> organic keywords.
                            Identify common keywords to find content gaps and opportunities.
                        </p>
                    </div>
                </div>
            </>
        </div>
    );
}
