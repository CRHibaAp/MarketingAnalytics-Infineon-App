import { useState, useEffect } from 'react';
import { fetchKeywordRankings } from '../lib/api';
import { Search, TrendingUp, TrendingDown, Award, Crown, Trophy, Target, ExternalLink, Filter, Eye, Sparkles, X } from 'lucide-react';
import { formatNumber, formatCurrency } from '../utils/formatters';
import './KeywordRankingView.css';

export default function KeywordRankingView({ selectedFilter, onClearFilter }) {
    const [keywords, setKeywords] = useState([]);
    const [filteredKeywords, setFilteredKeywords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('search_volume');
    const [sortOrder, setSortOrder] = useState('desc');
    const [positionFilter, setPositionFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [difficultyFilter, setDifficultyFilter] = useState('all');
    const [stats, setStats] = useState(null);

    useEffect(() => {
        loadKeywordRankings();
    }, [sortBy, sortOrder]);

    useEffect(() => {
        if (selectedFilter && selectedFilter.type === 'keyword' && selectedFilter.value) {
            setSearchTerm(selectedFilter.value);
        }
    }, [selectedFilter]);

    useEffect(() => {
        applyFilters();
    }, [keywords, searchTerm, positionFilter, typeFilter, difficultyFilter]);

    const loadKeywordRankings = async () => {
        setLoading(true);
        try {
            const data = await fetchKeywordRankings();

            // Client-side sort
            const sorted = (data || []).sort((a, b) => {
                const aVal = a[sortBy] ?? 0;
                const bVal = b[sortBy] ?? 0;
                return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
            });

            setKeywords(sorted);
            calculateStats(sorted);
        } catch (error) {
            console.error('Error fetching keyword rankings:', error);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (data) => {
        if (data.length === 0) return;

        const position1 = data.filter(k => k.position === 1).length;
        const top3 = data.filter(k => k.position <= 3).length;
        const top10 = data.filter(k => k.position <= 10).length;
        const totalTraffic = data.reduce((sum, k) => sum + (k.traffic || 0), 0);
        const totalValue = data.reduce((sum, k) => sum + parseFloat(k.traffic_cost || 0), 0);
        const avgPosition = data.reduce((sum, k) => sum + (k.position || 0), 0) / data.length;
        const organicCount = data.filter(k => k.position_type === 'Organic').length;
        const aiOverviewCount = data.filter(k => k.position_type === 'AI overview').length;

        setStats({
            total: data.length,
            position1,
            top3,
            top10,
            totalTraffic,
            totalValue,
            avgPosition,
            organicCount,
            aiOverviewCount
        });
    };

    const applyFilters = () => {
        let filtered = keywords;

        if (searchTerm) {
            filtered = filtered.filter(kw =>
                kw.keyword.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (positionFilter !== 'all') {
            switch (positionFilter) {
                case 'top1':
                    filtered = filtered.filter(kw => kw.position === 1);
                    break;
                case 'top3':
                    filtered = filtered.filter(kw => kw.position <= 3);
                    break;
                case 'top10':
                    filtered = filtered.filter(kw => kw.position <= 10);
                    break;
                case 'top20':
                    filtered = filtered.filter(kw => kw.position <= 20);
                    break;
            }
        }

        if (typeFilter !== 'all') {
            filtered = filtered.filter(kw =>
                typeFilter === 'organic' ? kw.position_type === 'Organic' : kw.position_type === 'AI overview'
            );
        }

        if (difficultyFilter !== 'all') {
            filtered = filtered.filter(kw => {
                if (difficultyFilter === 'easy') return kw.keyword_difficulty <= 30;
                if (difficultyFilter === 'medium') return kw.keyword_difficulty > 30 && kw.keyword_difficulty <= 60;
                if (difficultyFilter === 'hard') return kw.keyword_difficulty > 60;
                return true;
            });
        }

        setFilteredKeywords(filtered);
    };


    const getPositionBadgeClass = (position) => {
        if (position === 1) return 'position-1';
        if (position <= 3) return 'position-top3';
        if (position <= 10) return 'position-top10';
        return 'position-other';
    };

    const getPositionChange = (current, previous) => {
        if (previous === 0) return null;
        const change = previous - current;
        return change;
    };

    const getDifficultyClass = (difficulty) => {
        if (difficulty <= 30) return 'easy';
        if (difficulty <= 60) return 'medium';
        return 'hard';
    };

    if (loading) {
        return (
            <div className="keyword-ranking-view">
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading keyword rankings...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="keyword-ranking-view">
            <div className="ranking-header">
                <div className="header-content">
                    <div className="header-title-group">
                        <div className="title-icon">
                            <Trophy size={32} />
                        </div>
                        <div>
                            <h1>Keyword Rankings</h1>
                            <p className="subtitle">Monitor your search engine rankings across thousands of keywords. Track position changes, search volume, and competition levels to prioritize optimization efforts</p>
                        </div>
                    </div>
                </div>
            </div>

            {stats && (
                <div className="stats-showcase">
                    <div className="stat-card-large primary">
                        <div className="stat-icon-wrapper">
                            <Crown size={28} />
                        </div>
                        <div className="stat-details">
                            <span className="stat-label">Position #1 Rankings</span>
                            <span className="stat-value-large">{formatNumber(stats.position1)}</span>
                            <span className="stat-percentage">{((stats.position1 / stats.total) * 100).toFixed(1)}% of keywords</span>
                        </div>
                    </div>

                    <div className="stat-card-large secondary">
                        <div className="stat-icon-wrapper">
                            <Target size={28} />
                        </div>
                        <div className="stat-details">
                            <span className="stat-label">Top 3 Rankings</span>
                            <span className="stat-value-large">{formatNumber(stats.top3)}</span>
                            <span className="stat-percentage">{((stats.top3 / stats.total) * 100).toFixed(1)}% of keywords</span>
                        </div>
                    </div>

                    <div className="stat-card-large accent">
                        <div className="stat-icon-wrapper">
                            <Eye size={28} />
                        </div>
                        <div className="stat-details">
                            <span className="stat-label">Monthly Traffic</span>
                            <span className="stat-value-large">{formatNumber(stats.totalTraffic)}</span>
                            <span className="stat-percentage">{formatCurrency(stats.totalValue)} value</span>
                        </div>
                    </div>

                    <div className="stat-card-large success">
                        <div className="stat-icon-wrapper">
                            <Award size={28} />
                        </div>
                        <div className="stat-details">
                            <span className="stat-label">Avg. Position</span>
                            <span className="stat-value-large">{stats.avgPosition.toFixed(1)}</span>
                            <span className="stat-percentage">{stats.top10} in top 10</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="filter-controls-modern">
                <div className="filter-card search-card">
                    <div className="filter-label-modern">
                        <Search size={16} />
                        <span>Search</span>
                    </div>
                    <input
                        type="text"
                        placeholder="Find keywords..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="modern-search-input"
                    />
                </div>

                <div className="filter-card">
                    <div className="filter-label-modern">
                        <Target size={16} />
                        <span>Position</span>
                    </div>
                    <select
                        className="modern-select"
                        value={positionFilter}
                        onChange={(e) => setPositionFilter(e.target.value)}
                    >
                        <option value="all">All Positions</option>
                        <option value="top1">#1 Only</option>
                        <option value="top3">Top 3</option>
                        <option value="top10">Top 10</option>
                        <option value="top20">Top 20</option>
                    </select>
                </div>

                <div className="filter-card">
                    <div className="filter-label-modern">
                        <Sparkles size={16} />
                        <span>Type</span>
                    </div>
                    <select
                        className="modern-select"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                    >
                        <option value="all">All Types</option>
                        <option value="organic">Organic</option>
                        <option value="ai">AI Overview</option>
                    </select>
                </div>

                <div className="filter-card">
                    <div className="filter-label-modern">
                        <Filter size={16} />
                        <span>Difficulty</span>
                    </div>
                    <select
                        className="modern-select"
                        value={difficultyFilter}
                        onChange={(e) => setDifficultyFilter(e.target.value)}
                    >
                        <option value="all">All Levels</option>
                        <option value="easy">Easy (0-30)</option>
                        <option value="medium">Medium (31-60)</option>
                        <option value="hard">Hard (61+)</option>
                    </select>
                </div>
            </div>

            {selectedFilter && selectedFilter.type === 'keyword' && (
                <div className="active-filter-badge">
                    <span className="filter-badge-label">Filtered by keyword:</span>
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

            <div className="ranking-table-container">
                <div className="table-header-row">
                    <h3>Rankings Overview</h3>
                </div>

                <div className="ranking-table-wrapper">
                    <table className="ranking-table">
                        <thead>
                            <tr>
                                <th className="sticky-col">Position</th>
                                <th className="keyword-col">Keyword</th>
                                <th className="text-center">Trend</th>
                                <th className="text-center">Search Volume</th>
                                <th className="text-center">Traffic</th>
                                <th className="text-center">Traffic %</th>
                                <th className="text-center">Traffic Cost</th>
                                <th className="text-center">CPC</th>
                                <th className="text-center">Difficulty</th>
                                <th className="text-center">Competition</th>
                                <th className="text-center">Results</th>
                                <th className="text-center">Type</th>
                                <th className="text-center">URL</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredKeywords.slice(0, 50).map((kw) => {
                                const positionChange = getPositionChange(kw.position, kw.previous_position);
                                return (
                                    <tr key={kw.id} className="ranking-row">
                                        <td className="sticky-col">
                                            <div className={`position-badge ${getPositionBadgeClass(kw.position)}`}>
                                                {kw.position === 1 && <Crown size={12} className="crown-icon" />}
                                                {kw.position}
                                            </div>
                                        </td>
                                        <td className="keyword-cell">
                                            <div className="keyword-content">
                                                <strong className="keyword-text">{kw.keyword}</strong>
                                                {kw.keyword_intents && (
                                                    <span className="keyword-intent">{kw.keyword_intents.split(',')[0].trim()}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="text-center">
                                            {positionChange !== null && positionChange !== 0 ? (
                                                <span className={`trend-indicator ${positionChange > 0 ? 'up' : 'down'}`}>
                                                    {positionChange > 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                                    <span className="trend-value">{Math.abs(positionChange)}</span>
                                                </span>
                                            ) : (
                                                <span className="trend-indicator neutral">-</span>
                                            )}
                                        </td>
                                        <td className="text-center metric-cell">
                                            <span className="volume-badge">{formatNumber(kw.search_volume)}</span>
                                        </td>
                                        <td className="text-center metric-cell">
                                            <span className="traffic-value">{formatNumber(kw.traffic)}</span>
                                        </td>
                                        <td className="text-center metric-cell">
                                            <span className="percentage-value">{kw.traffic_percentage ? `${parseFloat(kw.traffic_percentage).toFixed(2)}%` : '-'}</span>
                                        </td>
                                        <td className="text-center metric-cell">
                                            <span className="cost-value">{formatCurrency(kw.traffic_cost || 0)}</span>
                                        </td>
                                        <td className="text-center metric-cell">
                                            <span className="cpc-value">{formatCurrency(kw.cpc)}</span>
                                        </td>
                                        <td className="text-center">
                                            <span className={`difficulty-badge ${getDifficultyClass(kw.keyword_difficulty)}`}>
                                                {kw.keyword_difficulty}
                                            </span>
                                        </td>
                                        <td className="text-center metric-cell">
                                            <span className="competition-value">{kw.competition ? parseFloat(kw.competition).toFixed(2) : '-'}</span>
                                        </td>
                                        <td className="text-center metric-cell">
                                            <span className="results-value">{formatNumber(kw.number_of_results || 0)}</span>
                                        </td>
                                        <td className="text-center">
                                            <span className={`type-badge ${kw.position_type === 'AI overview' ? 'ai-overview' : 'organic'}`}>
                                                {kw.position_type === 'AI overview' ? 'AI' : 'Organic'}
                                            </span>
                                        </td>
                                        <td className="text-center">
                                            <a
                                                href={kw.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="url-link"
                                                title={kw.url}
                                            >
                                                <ExternalLink size={16} />
                                            </a>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    {filteredKeywords.length === 0 && (
                        <div className="no-results">
                            <Trophy size={48} />
                            <p>No keywords found matching your filters.</p>
                            <button className="clear-filters-btn" onClick={() => {
                                setSearchTerm('');
                                setPositionFilter('all');
                                setTypeFilter('all');
                                setDifficultyFilter('all');
                            }}>
                                Clear All Filters
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="ranking-insights">
                <div className="insight-card highlight">
                    <h3>
                        <Crown size={20} />
                        Top Performing Keywords
                    </h3>
                    <p>
                        You rank #1 for <strong>{stats?.position1}</strong> keywords, driving{' '}
                        <strong>{formatNumber(keywords.filter(k => k.position === 1).reduce((sum, k) => sum + (k.traffic || 0), 0))}</strong>{' '}
                        monthly visits. Focus on maintaining these positions through quality content and optimization.
                    </p>
                </div>

                <div className="insight-card">
                    <h3>
                        <Target size={20} />
                        Opportunity Analysis
                    </h3>
                    <p>
                        <strong>{keywords.filter(k => k.position > 3 && k.position <= 10).length}</strong> keywords are in positions 4-10.
                        These are prime opportunities to improve with targeted optimization efforts for quick wins.
                    </p>
                </div>

                <div className="insight-card">
                    <h3>
                        <Sparkles size={20} />
                        AI Overview Presence
                    </h3>
                    <p>
                        Appearing in <strong>{stats?.aiOverviewCount}</strong> AI overviews out of <strong>{stats?.total}</strong> tracked keywords.
                        AI overviews are becoming increasingly important for visibility in modern search.
                    </p>
                </div>

                <div className="insight-card">
                    <h3>
                        <TrendingUp size={20} />
                        Improving Low-Performing Keywords with Synonyms
                    </h3>
                    <p>
                        Low-ranking keywords often struggle due to high competition, low search volume, or poor content relevance. 
                        These positions indicate that competitors have stronger optimization for these terms.
                    </p>
                    <p>
                        <strong>Solution:</strong> Research and implement better keyword synonyms with similar search intent but lower difficulty. 
                        Use keyword research tools to find related terms that your content can rank for more easily, potentially improving positions through targeted content optimization and semantic SEO strategies.
                    </p>
                </div>
            </div>
        </div>
    );
}
