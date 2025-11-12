import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Activity, BarChart3, Globe } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './AnalysisCategories.css';

function AnalysisCategories({ onCategoryClick }) {
    const [categoryData, setCategoryData] = useState({
        roas: [],
        expenseTrend: { higher: [], lower: [] },
        aggregated: [],
        globalAverage: [],
        globalEngagement: { above: 0, below: 0 },
        globalCost: { efficient: 0, inefficient: 0 }
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadCategoryData();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadCategoryData();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, []);

    const loadCategoryData = async () => {
        try {
            const [
                campaignsRoas,
                keywordsRoas,
                locationsRoas,
                adsRoas,
                campaignsExpense,
                keywordsExpense,
                locationsExpense,
                adsExpense,
                campaignsGlobal,
                keywordsGlobal,
                locationsGlobal,
                adsGlobal
            ] = await Promise.all([
                supabase.from('campaigns').select('*').not('roas', 'is', null).gt('roas', 0).order('roas', { ascending: false }).limit(500),
                supabase.from('keywords').select('*').not('roas', 'is', null).gt('roas', 0).order('roas', { ascending: false }).limit(500),
                supabase.from('locations').select('*').not('roas', 'is', null).gt('roas', 0).order('roas', { ascending: false }).limit(500),
                supabase.from('ads').select('*').not('roas', 'is', null).gt('roas', 0).order('roas', { ascending: false }).limit(500),
                supabase.from('campaigns').select('*').or('max_expenseindex.gt.0,min_expenseindex.gt.0').limit(500),
                supabase.from('keywords').select('*').or('max_expenseindex.gt.0,min_expenseindex.gt.0').limit(500),
                supabase.from('locations').select('*').or('max_expenseindex.gt.0,min_expenseindex.gt.0').limit(500),
                supabase.from('ads').select('*').or('max_expenseindex.gt.0,min_expenseindex.gt.0').limit(500),
                supabase.from('campaigns').select('*').not('global_average', 'is', null).gt('global_average', 0).order('global_average', { ascending: false }).limit(500),
                supabase.from('keywords').select('*').not('global_average', 'is', null).gt('global_average', 0).order('global_average', { ascending: false }).limit(500),
                supabase.from('locations').select('*').not('global_average', 'is', null).gt('global_average', 0).order('global_average', { ascending: false }).limit(500),
                supabase.from('ads').select('*').not('global_average', 'is', null).gt('global_average', 0).order('global_average', { ascending: false }).limit(500)
            ]);

            const allData = [
                ...(campaignsRoas.data || []).map(d => ({ ...d, type: 'campaign' })),
                ...(keywordsRoas.data || []).map(d => ({ ...d, type: 'keyword' })),
                ...(locationsRoas.data || []).map(d => ({ ...d, type: 'location' })),
                ...(adsRoas.data || []).map(d => ({ ...d, type: 'ad' })),
                ...(campaignsExpense.data || []).map(d => ({ ...d, type: 'campaign' })),
                ...(keywordsExpense.data || []).map(d => ({ ...d, type: 'keyword' })),
                ...(locationsExpense.data || []).map(d => ({ ...d, type: 'location' })),
                ...(adsExpense.data || []).map(d => ({ ...d, type: 'ad' })),
                ...(campaignsGlobal.data || []).map(d => ({ ...d, type: 'campaign' })),
                ...(keywordsGlobal.data || []).map(d => ({ ...d, type: 'keyword' })),
                ...(locationsGlobal.data || []).map(d => ({ ...d, type: 'location' })),
                ...(adsGlobal.data || []).map(d => ({ ...d, type: 'ad' }))
            ];

            const getTopROASByType = () => {
                const topByType = [];
                const types = ['campaign', 'ad', 'keyword', 'location'];

                types.forEach(type => {
                    const topItem = allData
                        .filter(d => d.type === type && d.roas && d.roas > 0)
                        .sort((a, b) => (b.roas || 0) - (a.roas || 0))[0];
                    if (topItem) topByType.push(topItem);
                });

                return topByType.sort((a, b) => (b.roas || 0) - (a.roas || 0));
            };

            const topROAS = getTopROASByType();

            const higherExpense = allData
                .filter(d => d.max_expenseindex && d.max_expenseindex > 0)
                .sort((a, b) => (b.max_expenseindex || 0) - (a.max_expenseindex || 0));

            const lowerExpense = allData
                .filter(d => d.min_expenseindex && d.min_expenseindex > 0)
                .sort((a, b) => (a.min_expenseindex || 0) - (b.min_expenseindex || 0));

            const topAggregated = allData
                .filter(d => d.global_average && d.global_average > 0)
                .sort((a, b) => (b.global_average || 0) - (a.global_average || 0));

            const aboveEngagement = allData
                .filter(d => d.global_avg_engagement_rate === true || d.global_avg_engagement === true || d.global_avg_engagements === true)
                .sort((a, b) => {
                    const aRate = a.engagementrate || a.engagement_rate || 0;
                    const bRate = b.engagementrate || b.engagement_rate || 0;
                    return bRate - aRate;
                });

            const belowEngagement = allData
                .filter(d => d.global_avg_engagement_rate === false || d.global_avg_engagement === false || d.global_avg_engagements === false)
                .sort((a, b) => {
                    const aRate = a.engagementrate || a.engagement_rate || 0;
                    const bRate = b.engagementrate || b.engagement_rate || 0;
                    return aRate - bRate;
                });

            const efficientCost = allData.filter(d => d.global_avg_cost === true).length;
            const inefficientCost = allData.filter(d => d.global_avg_cost === false).length;

            setCategoryData({
                roas: topROAS,
                expenseTrend: { higher: higherExpense, lower: lowerExpense },
                aggregated: topAggregated,
                globalAverage: topAggregated,
                globalEngagement: { above: aboveEngagement.length, below: belowEngagement.length },
                globalCost: { efficient: efficientCost, inefficient: inefficientCost }
            });

            setLoading(false);
        } catch (error) {
            console.error('Error loading category data:', error);
            setLoading(false);
        }
    };

    const getItemName = (item) => {
        return item.campaign || item.keyword || item.location || item.ad_name || 'Unknown';
    };

    const categories = [
        {
            id: 'roas',
            title: 'ROAS Analysis',
            subtitle: 'Return on Ad Spend',
            icon: DollarSign,
            color: '#10b981',
            data: categoryData.roas,
            renderContent: () => (
                <div className="category-list">
                    {categoryData.roas.slice(0, 4).map((item, idx) => (
                        <div key={idx} className="category-item">
                            <div className="category-item-info">
                                <span className="category-item-name" title={getItemName(item)}>{getItemName(item)}</span>
                                <span className="category-item-type">{item.type}</span>
                            </div>
                            <div className="category-item-value">
                                <span className="roas-value">{item.roas?.toFixed(2) || '0.00'}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )
        },
        {
            id: 'expense',
            title: 'Expense Trend',
            subtitle: 'Higher/Lower Performance',
            icon: TrendingUp,
            color: '#f59e0b',
            data: categoryData.expenseTrend,
            renderContent: () => (
                <div className="expense-trend-container">
                    <div className="expense-metric-box">
                        <div className="expense-icon">
                            <TrendingUp size={20} />
                        </div>
                        <div className="expense-content">
                            <div className="expense-label">Higher Expense</div>
                            <div className="expense-number">{categoryData.expenseTrend.higher.length}</div>
                            <div className="expense-sublabel">items</div>
                        </div>
                    </div>
                    <div className="expense-metric-box lower-expense">
                        <div className="expense-icon">
                            <TrendingDown size={20} />
                        </div>
                        <div className="expense-content">
                            <div className="expense-label">Lower Expense</div>
                            <div className="expense-number">{categoryData.expenseTrend.lower.length}</div>
                            <div className="expense-sublabel">items</div>
                        </div>
                    </div>
                </div>
            )
        },
        {
            id: 'aggregated',
            title: 'Aggregated Performance',
            subtitle: 'Campaign-level metrics',
            icon: BarChart3,
            color: '#8b5cf6',
            data: categoryData.aggregated,
            renderContent: () => (
                <div className="category-list">
                    {categoryData.aggregated.slice(0, 4).map((item, idx) => (
                        <div key={idx} className="category-item">
                            <div className="category-item-info">
                                <span className="category-item-name" title={getItemName(item)}>{getItemName(item)}</span>
                                <span className="category-item-type">{item.type}</span>
                            </div>
                            <div className="category-item-value">
                                <span className="global-avg-value">{item.global_average?.toFixed(2) || '0.00'}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )
        },
        {
            id: 'global-metrics',
            title: 'Global Average Metrics',
            subtitle: 'Benchmark comparisons',
            icon: Globe,
            color: '#34d399',
            data: categoryData.globalAverage,
            renderContent: () => (
                <div className="global-metrics-grid">
                    <div className="global-metric-box">
                        <div className="metric-label">Above Average</div>
                        <div className="metric-number">{categoryData.globalAverage.filter(d => d.global_average > 3).length}</div>
                    </div>
                    <div className="global-metric-box">
                        <div className="metric-label">Below Average</div>
                        <div className="metric-number">{categoryData.globalAverage.filter(d => d.global_average <= 3).length}</div>
                    </div>
                </div>
            )
        },
        {
            id: 'engagement',
            title: 'Global Engagement Rate',
            subtitle: 'Engagement benchmarks',
            icon: Activity,
            color: '#ef4444',
            data: categoryData.globalEngagement,
            renderContent: () => (
                <div className="global-metrics-grid">
                    <div className="global-metric-box success">
                        <div className="metric-label">Above Average</div>
                        <div className="metric-number">{categoryData.globalEngagement.above}</div>
                    </div>
                    <div className="global-metric-box warning">
                        <div className="metric-label">Below Average</div>
                        <div className="metric-number">{categoryData.globalEngagement.below}</div>
                    </div>
                </div>
            )
        },
        {
            id: 'cost-rate',
            title: 'Global Cost Rate',
            subtitle: 'Cost efficiency analysis',
            icon: DollarSign,
            color: '#6ee7b7',
            data: categoryData.globalCost,
            renderContent: () => (
                <div className="global-metrics-grid">
                    <div className="global-metric-box success">
                        <div className="metric-label">Cost Efficient</div>
                        <div className="metric-number">{categoryData.globalCost.efficient}</div>
                    </div>
                    <div className="global-metric-box warning">
                        <div className="metric-label">Inefficient</div>
                        <div className="metric-number">{categoryData.globalCost.inefficient}</div>
                    </div>
                </div>
            )
        }
    ];

    if (loading) {
        return (
            <div className="analysis-categories">
                <div className="loading-state">Loading analysis categories...</div>
            </div>
        );
    }

    return (
        <div className="analysis-categories">
            <div className="categories-header">
                <h2>Analysis Categories</h2>
                <p>Comprehensive performance insights across all metrics</p>
            </div>

            <div className="categories-grid">
                {categories.map((category) => {
                    const Icon = category.icon;
                    return (
                        <div
                            key={category.id}
                            className="category-card"
                            onClick={() => onCategoryClick && onCategoryClick(category.id)}
                            style={{
                                '--card-color': category.color,
                                '--card-color-light': category.color + '40'
                            }}
                        >
                            <div className="category-header">
                                <div className="category-icon" style={{ backgroundColor: category.color }}>
                                    <Icon size={24} />
                                </div>
                                <div className="category-title">
                                    <h3>{category.title}</h3>
                                    <p>{category.subtitle}</p>
                                </div>
                            </div>
                            <div className="category-content">
                                {category.renderContent()}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default AnalysisCategories;
