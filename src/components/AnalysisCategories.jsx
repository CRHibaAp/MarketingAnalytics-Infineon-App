import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Activity, BarChart3, Globe } from 'lucide-react';
import { fetchCampaigns, fetchKeywords, fetchLocations, fetchAds } from '../lib/api';
import './AnalysisCategories.css';

function AnalysisCategories({ onCategoryClick, onNavigate }) {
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
    }, []);

    const loadCategoryData = async () => {
        try {
            // Fetch all entity data in parallel
            const [campaignsAll, keywordsAll, locationsAll, adsAll] = await Promise.all([
                fetchCampaigns(),
                fetchKeywords(),
                fetchLocations(),
                fetchAds()
            ]);

            // Helper: pick top-1 by ROAS
            const topByRoas = (arr, type) => {
                const sorted = (arr || [])
                    .filter(d => d.roas != null && parseFloat(d.roas) > 0)
                    .sort((a, b) => parseFloat(b.roas) - parseFloat(a.roas));
                return sorted.length > 0 ? [{ ...sorted[0], type }] : [];
            };

            const topROAS = [
                ...topByRoas(campaignsAll, 'campaign'),
                ...topByRoas(keywordsAll, 'keyword'),
                ...topByRoas(locationsAll, 'location'),
                ...topByRoas(adsAll, 'ad')
            ].sort((a, b) => (parseFloat(b.roas) || 0) - (parseFloat(a.roas) || 0));

            // Helper: filter records with expense index > 0 OR global_average > 0
            const withExpense = (arr, type) =>
                (arr || []).filter(d => (d.max_expenseindex && d.max_expenseindex > 0) || (d.min_expenseindex && d.min_expenseindex > 0))
                    .map(d => ({ ...d, type }));

            const withGlobal = (arr, type) =>
                (arr || []).filter(d => d.global_average != null && d.global_average > 0)
                    .sort((a, b) => b.global_average - a.global_average)
                    .slice(0, 500)
                    .map(d => ({ ...d, type }));

            const allData = [
                ...withExpense(campaignsAll, 'campaign'),
                ...withExpense(keywordsAll, 'keyword'),
                ...withExpense(locationsAll, 'location'),
                ...withExpense(adsAll, 'ad'),
                ...withGlobal(campaignsAll, 'campaign'),
                ...withGlobal(keywordsAll, 'keyword'),
                ...withGlobal(locationsAll, 'location'),
                ...withGlobal(adsAll, 'ad')
            ];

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
        switch (item.type) {
            case 'campaign':
                return item.campaign || 'Unknown';
            case 'keyword':
                return item.keyword || 'Unknown';
            case 'location':
                return item.location || 'Unknown';
            case 'ad':
                return item.ad_name || item.ad_group || 'Unknown';
            default:
                return 'Unknown';
        }
    };

    const handleItemClick = (item) => {
        if (!onNavigate) return;

        const itemName = getItemName(item);
        const viewMap = {
            'campaign': 'campaigns',
            'keyword': 'keywords',
            'location': 'locations',
            'ad': 'ads'
        };

        const view = viewMap[item.type];
        if (view) {
            onNavigate(view, { type: item.type, value: itemName, roas: true });
        }
    };

    const categories = [
        {
            id: 'roas',
            title: 'ROAS Analysis',
            subtitle: 'Return on Ad Spend',
            description: 'Revenue/Cost Ratio | Highest performers | Identifies best ROI opportunities',
            icon: DollarSign,
            color: '#10b981',
            data: categoryData.roas,
            renderContent: () => (
                <div className="category-list">
                    {categoryData.roas.slice(0, 4).map((item, idx) => (
                        <div
                            key={idx}
                            className="category-item clickable-item"
                            onClick={() => handleItemClick(item)}
                        >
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
            title: 'Expense Analysis',
            subtitle: 'Spending distribution',
            description: 'Expense Index | Count aggregation | Tracks spending patterns above/below threshold',
            icon: DollarSign,
            color: '#f59e0b',
            data: categoryData.expenseTrend,
            renderContent: () => (
                <div className="global-metrics-grid">
                    <div className="global-metric-box success">
                        <div className="metric-label">Higher Expense</div>
                        <div className="metric-number">{categoryData.expenseTrend.higher.length}</div>
                    </div>
                    <div className="global-metric-box warning">
                        <div className="metric-label">Lower Expense</div>
                        <div className="metric-number">{categoryData.expenseTrend.lower.length}</div>
                    </div>
                </div>
            )
        },
        {
            id: 'global-metrics',
            title: 'Global Average Metrics',
            subtitle: 'Benchmark comparisons',
            description: 'Cost/Engagement | Average baseline | Performance vs industry benchmarks',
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
            description: 'Engagement Rate % | Count distribution | Identifies high/low audience interaction',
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
            description: 'Average Cost per Click | Count distribution | Benchmark for spend efficiency',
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
                <p>Organized insights by performance type. Explore ROI efficiency, spending trends, cost benchmarks, and engagement metrics to pinpoint exactly where to focus your optimization efforts</p>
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
                                    {category.description && (
                                        <p className="category-description">{category.description}</p>
                                    )}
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
