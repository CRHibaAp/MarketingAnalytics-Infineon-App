import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, MousePointerClick, Target, MapPin, Hash, Users, Trophy, Award, Crown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { supabase } from '../lib/supabase';
import AnalysisCategories from './AnalysisCategories';
import ActionableInsights from './ActionableInsights';
import './Dashboard.css';

function Dashboard({ stats, onNavigate }) {
    const [topCampaigns, setTopCampaigns] = useState([]);
    const [topLocations, setTopLocations] = useState([]);
    const [topKeywords, setTopKeywords] = useState([]);
    const [topAds, setTopAds] = useState([]);
    const [topCompetitors, setTopCompetitors] = useState([]);
    const [topKeywordRankings, setTopKeywordRankings] = useState([]);
    const [trends, setTrends] = useState({
        costTrend: 0,
        clicksTrend: 0,
        conversionsTrend: 0,
        ctrTrend: 0,
        costTrendData: [],
        clicksTrendData: [],
        conversionsTrendData: [],
        ctrTrendData: []
    });

    useEffect(() => {
        loadDashboardData();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadDashboardData();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, []);

    const loadDashboardData = async () => {
        try {
            const { data: campaignsData } = await supabase
                .from('campaigns')
                .select('*')
                .order('cost', { ascending: false });


            // Group campaigns into buckets for trend visualization
            const bucketSize = Math.ceil(campaignsData.length / 12);
            const buckets = [];

            for (let i = 0; i < campaignsData.length; i += bucketSize) {
                const bucket = campaignsData.slice(i, i + bucketSize);
                buckets.push({
                    cost: bucket.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0) / bucket.length,
                    clicks: bucket.reduce((sum, c) => sum + (parseInt(c.clicks) || 0), 0) / bucket.length,
                    conversions: bucket.reduce((sum, c) => sum + (parseFloat(c.conversions) || 0), 0) / bucket.length,
                    ctr: bucket.reduce((sum, c) => sum + (parseFloat(c.ctr) || 0), 0) / bucket.length
                });
            }

            const costTrendData = buckets.map((b, idx) => ({ value: b.cost, index: idx }));
            const clicksTrendData = buckets.map((b, idx) => ({ value: b.clicks, index: idx }));
            const conversionsTrendData = buckets.map((b, idx) => ({ value: b.conversions, index: idx }));
            const ctrTrendData = buckets.map((b, idx) => ({ value: b.ctr, index: idx }));

            const calculateTrend = (data) => {
                if (data.length < 2) return 0;

                // Use linear regression for more accurate trend
                let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
                const n = data.length;

                data.forEach((point, idx) => {
                    sumX += idx;
                    sumY += point.value;
                    sumXY += idx * point.value;
                    sumX2 += idx * idx;
                });

                const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
                const avgY = sumY / n;

                // Convert slope to percentage change
                return avgY !== 0 ? (slope / avgY) * 100 * n : 0;
            };

            setTrends({
                costTrend: calculateTrend(costTrendData),
                clicksTrend: calculateTrend(clicksTrendData),
                conversionsTrend: calculateTrend(conversionsTrendData),
                ctrTrend: calculateTrend(ctrTrendData),
                costTrendData,
                clicksTrendData,
                conversionsTrendData,
                ctrTrendData
            });

            const campaignMap = {};
            campaignsData?.forEach(camp => {
                if (!camp.campaign || camp.campaign.trim() === '' || camp.campaign === '0') return;
                if (!campaignMap[camp.campaign]) {
                    campaignMap[camp.campaign] = {
                        name: camp.campaign,
                        cost: 0,
                        clicks: 0,
                        conversions: 0,
                        engagements: 0
                    };
                }
                campaignMap[camp.campaign].cost += parseFloat(camp.cost) || 0;
                campaignMap[camp.campaign].clicks += parseInt(camp.clicks) || 0;
                campaignMap[camp.campaign].engagements += parseInt(camp.engagements) || 0;
            });

            const campaignArray = Object.values(campaignMap)
                .sort((a, b) => b.cost - a.cost);

            setTopCampaigns(campaignArray);

            const { data: locationsData } = await supabase
                .from('locations')
                .select('*')
                .order('cost', { ascending: false });

            const locationMap = {};
            locationsData?.forEach(loc => {
                if (!loc.location || loc.location.trim() === '' || loc.location === '0') return;
                if (!locationMap[loc.location]) {
                    locationMap[loc.location] = {
                        name: loc.location,
                        cost: 0,
                        clicks: 0
                    };
                }
                locationMap[loc.location].cost += parseFloat(loc.cost) || 0;
                locationMap[loc.location].clicks += parseInt(loc.clicks) || 0;
            });

            const locationArray = Object.values(locationMap)
                .sort((a, b) => b.cost - a.cost);

            setTopLocations(locationArray);

            const { data: keywordsData } = await supabase
                .from('keywords')
                .select('*')
                .order('cost', { ascending: false });

            const keywordMap = {};
            keywordsData?.forEach(kw => {
                if (!kw.keyword || kw.keyword.trim() === '' || kw.keyword === '0') return;
                if (!keywordMap[kw.keyword]) {
                    keywordMap[kw.keyword] = {
                        name: kw.keyword,
                        cost: 0,
                        clicks: 0
                    };
                }
                keywordMap[kw.keyword].cost += parseFloat(kw.cost) || 0;
                keywordMap[kw.keyword].clicks += parseInt(kw.clicks) || 0;
            });

            const keywordArray = Object.values(keywordMap)
                .sort((a, b) => b.cost - a.cost);

            setTopKeywords(keywordArray);

            const { data: adsData } = await supabase
                .from('ads')
                .select('*')
                .order('cost', { ascending: false });

            const adMap = {};
            adsData?.forEach(ad => {
                // Use ad_group as identifier since most ads don't have ad_name
                const adIdentifier = ad.ad_group || ad.ad_name || ad.campaign || 'Unknown';
                if (!adIdentifier || adIdentifier.trim() === '' || adIdentifier === '--' || adIdentifier === '0') return;
                if (!adMap[adIdentifier]) {
                    adMap[adIdentifier] = {
                        name: adIdentifier,
                        cost: 0,
                        clicks: 0
                    };
                }
                adMap[adIdentifier].cost += parseFloat(ad.cost) || 0;
                adMap[adIdentifier].clicks += parseInt(ad.clicks) || 0;
            });

            const adArray = Object.values(adMap)
                .sort((a, b) => b.cost - a.cost);

            setTopAds(adArray);

            const { data: competitorsData } = await supabase
                .from('competitors')
                .select('*')
                .order('competitor_relevance', { ascending: false })
                .limit(5);

            setTopCompetitors(competitorsData || []);

            const { data: keywordRankingsData } = await supabase
                .from('keyword_positions')
                .select('*')
                .order('position', { ascending: true })
                .limit(5);

            setTopKeywordRankings(keywordRankingsData || []);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    };

    const statCards = [
        {
            title: 'Total Spend (Annual)',
            value: `€${parseFloat(stats.totalCost).toLocaleString()}`,
            icon: DollarSign,
            color: '#10b981',
            change: trends.costTrend,
            trendKey: 'costTrend'
        },
        {
            title: 'Total Clicks (Annual)',
            value: parseInt(stats.totalClicks).toLocaleString(),
            icon: MousePointerClick,
            color: '#34d399',
            change: trends.clicksTrend,
            trendKey: 'clicksTrend'
        },
        {
            title: 'Conversions (Annual)',
            value: parseFloat(stats.totalConversions).toLocaleString(),
            icon: Target,
            color: '#6ee7b7',
            change: trends.conversionsTrend,
            trendKey: 'conversionsTrend'
        },
        {
            title: 'Avg CTR (Annual)',
            value: `${stats.avgCTR}%`,
            icon: TrendingUp,
            color: '#f59e0b',
            change: trends.ctrTrend,
            trendKey: 'ctrTrend'
        }
    ];

    const COLORS = ['#10b981', '#34d399', '#6ee7b7', '#f59e0b', '#ef4444', '#8b5cf6'];

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h2>Campaign Performance Overview</h2>
                    <p className="data-period-notice">Annual Performance Data (12-Month Period)</p>
                    <p>Cross-dimensional performance analysis revealing spend efficiency patterns, engagement anomalies, and conversion opportunity clusters across your campaign ecosystem</p>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title-row">
                            <h3>Total Spend (Annual)</h3>
                            {trends.costTrend !== 0 && (
                                <span className={`trend-indicator ${trends.costTrend >= 0 ? 'trend-up' : 'trend-down'}`}>
                                    {trends.costTrend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                    {Math.abs(trends.costTrend).toFixed(1)}%
                                </span>
                            )}
                        </div>
                        <p className="stat-main-value">€{parseFloat(stats.totalCost).toLocaleString()}</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title-row">
                            <h3>Total Clicks (Annual)</h3>
                            {trends.clicksTrend !== 0 && (
                                <span className={`trend-indicator ${trends.clicksTrend >= 0 ? 'trend-up' : 'trend-down'}`}>
                                    {trends.clicksTrend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                    {Math.abs(trends.clicksTrend).toFixed(1)}%
                                </span>
                            )}
                        </div>
                        <p className="stat-main-value">{parseInt(stats.totalClicks).toLocaleString()}</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title-row">
                            <h3>Conversions (Annual)</h3>
                            {trends.conversionsTrend !== 0 && (
                                <span className={`trend-indicator ${trends.conversionsTrend >= 0 ? 'trend-up' : 'trend-down'}`}>
                                    {trends.conversionsTrend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                    {Math.abs(trends.conversionsTrend).toFixed(1)}%
                                </span>
                            )}
                        </div>
                        <p className="stat-main-value">{parseFloat(stats.totalConversions).toLocaleString()}</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-header">
                        <div className="stat-title-row">
                            <h3>Avg CTR (Annual)</h3>
                            {trends.ctrTrend !== 0 && (
                                <span className={`trend-indicator ${trends.ctrTrend >= 0 ? 'trend-up' : 'trend-down'}`}>
                                    {trends.ctrTrend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                                    {Math.abs(trends.ctrTrend).toFixed(1)}%
                                </span>
                            )}
                        </div>
                        <p className="stat-main-value">{stats.avgCTR}%</p>
                    </div>
                </div>
            </div>

            <ActionableInsights />

            <AnalysisCategories onCategoryClick={(categoryId) => console.log('Category clicked:', categoryId)} onNavigate={onNavigate} />

            <div className="competitors-section">
                <div className="competitors-header">
                    <div className="competitors-title-row">
                        <Users size={24} />
                        <div>
                            <h3>Competitors Analytics</h3>
                            <p className="competitors-description">Strategic intelligence mapping competitor traffic acquisition patterns, keyword portfolio overlap, and market share dynamics to expose defensible positioning opportunities</p>
                        </div>
                    </div>
                </div>
                <div className="competitors-grid">
                    {topCompetitors.map((competitor, index) => (
                        <div
                            key={index}
                            className="competitor-card"
                            onClick={() => onNavigate('competitors', { type: 'competitor', value: competitor.domain })}
                        >
                            <div className="competitor-rank">#{index + 1}</div>
                            <div className="competitor-info">
                                <h4 className="competitor-domain">{competitor.domain}</h4>
                                <div className="competitor-stats">
                                    <div className="competitor-stat">
                                        <span className="competitor-stat-label">Organic Traffic</span>
                                        <span className="competitor-stat-value">{parseInt(competitor.organic_traffic || 0).toLocaleString()}</span>
                                    </div>
                                    <div className="competitor-stat">
                                        <span className="competitor-stat-label">Keywords</span>
                                        <span className="competitor-stat-value">{parseInt(competitor.organic_keywords || 0).toLocaleString()}</span>
                                    </div>
                                    <div className="competitor-stat">
                                        <span className="competitor-stat-label">Relevance</span>
                                        <span className="competitor-stat-value">{(parseFloat(competitor.competitor_relevance || 0) * 100).toFixed(0)}%</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="keyword-rankings-section">
                <div className="keyword-rankings-header">
                    <div className="keyword-rankings-title-row">
                        <Trophy size={24} />
                        <div>
                            <h3>Top Keyword Rankings</h3>
                            <p className="keyword-rankings-description">High-intent keyword performance tracking quantifying search volume capture, traffic monetization efficiency, and AI-driven discovery pathway dominance</p>
                        </div>
                    </div>
                </div>
                <div className="keyword-rankings-podium">
                    {topKeywordRankings.slice(0, 3).map((keyword, index) => {
                        const position = keyword.position;
                        const medals = {
                            1: { icon: '🥇', color: 'gold', label: '1st Place' },
                            2: { icon: '🥈', color: 'silver', label: '2nd Place' },
                            3: { icon: '🥉', color: 'bronze', label: '3rd Place' }
                        };
                        const medal = medals[position] || medals[1];

                        return (
                            <div
                                key={index}
                                className={`podium-card podium-${medal.color} podium-position-${position}`}
                                onClick={() => onNavigate('keyword-rankings', { type: 'keyword', value: keyword.keyword })}
                            >
                                <div className="podium-rank-header">
                                    <div className="podium-medal">{medal.icon}</div>
                                    <div className="podium-rank-label">{medal.label}</div>
                                </div>
                                <div className="podium-content">
                                    <h4 className="podium-keyword-name">{keyword.keyword}</h4>
                                    <div className="podium-metrics-grid">
                                        <div className="podium-metric">
                                            <div className="podium-metric-value">{parseInt(keyword.search_volume || 0).toLocaleString()}</div>
                                            <div className="podium-metric-label">Search Volume</div>
                                        </div>
                                        <div className="podium-metric">
                                            <div className="podium-metric-value">{parseInt(keyword.traffic || 0).toLocaleString()}</div>
                                            <div className="podium-metric-label">Traffic</div>
                                        </div>
                                        <div className="podium-metric">
                                            <div className="podium-metric-value">€{parseFloat(keyword.traffic_cost || 0).toLocaleString()}</div>
                                            <div className="podium-metric-label">Traffic Value</div>
                                        </div>
                                    </div>
                                    <div className="podium-type-badge-wrapper">
                                        <span className={`podium-type-badge ${keyword.position_type === 'AI overview' ? 'ai' : 'organic'}`}>
                                            {keyword.position_type === 'AI overview' ? 'AI Overview' : 'Organic'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="performance-dimensions-section">
                <div className="performance-dimensions-header">
                    <div className="performance-dimensions-title-row">
                        <TrendingUp size={24} />
                        <div>
                            <h3>Performance Dimensions</h3>
                            <p className="performance-dimensions-description">Multi-layered spend and engagement analysis across campaigns, geographies, search terms, and creative executions revealing optimization leverage points and budget reallocation opportunities</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="tables-grid">
                <div className="table-card clickable-table">
                    <div className="table-header">
                        <h3>Campaigns</h3>
                        <Target size={20} />
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Campaign</th>
                                    <th>Spend</th>
                                    <th>Clicks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topCampaigns.slice(0, 10).map((campaign, index) => (
                                    <tr
                                        key={index}
                                        className="clickable-row"
                                        onClick={() => onNavigate('campaigns', { type: 'campaign', value: campaign.name })}
                                    >
                                        <td className="campaign-name">{campaign.name}</td>
                                        <td className="cost-cell">€{campaign.cost.toFixed(2)}</td>
                                        <td>{campaign.clicks.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="table-card clickable-table">
                    <div className="table-header">
                        <h3>Locations</h3>
                        <MapPin size={20} />
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Location</th>
                                    <th>Spend</th>
                                    <th>Clicks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topLocations.slice(0, 10).map((location, index) => (
                                    <tr
                                        key={index}
                                        className="clickable-row"
                                        onClick={() => onNavigate('locations', { type: 'location', value: location.name })}
                                    >
                                        <td className="location-name">{location.name}</td>
                                        <td className="cost-cell">€{location.cost.toFixed(2)}</td>
                                        <td>{location.clicks.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="table-card clickable-table">
                    <div className="table-header">
                        <h3>Keywords</h3>
                        <Hash size={20} />
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Keyword</th>
                                    <th>Spend</th>
                                    <th>Clicks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topKeywords.slice(0, 10).map((keyword, index) => (
                                    <tr
                                        key={index}
                                        className="clickable-row"
                                        onClick={() => onNavigate('keywords', { type: 'keyword', value: keyword.name })}
                                    >
                                        <td className="keyword-name">{keyword.name}</td>
                                        <td className="cost-cell">€{keyword.cost.toFixed(2)}</td>
                                        <td>{keyword.clicks.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="table-card clickable-table">
                    <div className="table-header">
                        <h3>Ads</h3>
                        <TrendingUp size={20} />
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Ad</th>
                                    <th>Spend</th>
                                    <th>Clicks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topAds.slice(0, 10).map((ad, index) => (
                                    <tr
                                        key={index}
                                        className="clickable-row"
                                        onClick={() => onNavigate('ads', { type: 'ad', value: ad.name })}
                                    >
                                        <td className="ad-name">{ad.name}</td>
                                        <td className="cost-cell">€{ad.cost.toFixed(2)}</td>
                                        <td>{ad.clicks.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
