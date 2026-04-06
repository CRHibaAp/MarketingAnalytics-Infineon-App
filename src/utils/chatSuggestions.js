import { supabase } from '../lib/supabase';

export const generateContextualSuggestions = async (context = {}) => {
    const { viewType, conversationHistory } = context;

    try {
        const dataInsights = await analyzeDataForInsights(viewType);
        const suggestions = buildIntelligentSuggestions(viewType, dataInsights, conversationHistory);

        return shuffleArray(suggestions).slice(0, 8);
    } catch (error) {
        console.error('Error generating suggestions:', error);
        return getFallbackSuggestions(viewType);
    }
};

const analyzeDataForInsights = async (viewType) => {
    const insights = {
        hasLowROAS: false,
        hasHighCost: false,
        hasDecliningTrends: false,
        hasUnderutilizedOpportunities: false,
        topPerformers: [],
        bottomPerformers: [],
        avgROAS: 0,
        totalSpend: 0
    };

    try {
        const table = getTableForView(viewType);
        if (!table) return insights;

        const { data: allData, error } = await supabase
            .from(table)
            .select('*')
            .limit(1000);

        if (error || !allData || allData.length === 0) return insights;

        const validData = allData.filter(row =>
            row.roas !== null &&
            row.roas !== undefined &&
            !isNaN(row.roas)
        );

        if (validData.length === 0) return insights;

        insights.avgROAS = validData.reduce((sum, row) => sum + (parseFloat(row.roas) || 0), 0) / validData.length;

        insights.hasLowROAS = validData.filter(row => parseFloat(row.roas) < 1).length > validData.length * 0.3;

        insights.hasHighCost = validData.some(row =>
            row.global_avg_cost === true ||
            (row.avg_cost && parseFloat(row.avg_cost) > 100)
        );

        const withTrends = validData.filter(row => row.expense_trend !== null);
        if (withTrends.length > 0) {
            insights.hasDecliningTrends = withTrends.filter(row =>
                parseFloat(row.expense_trend || 0) < -500
            ).length > withTrends.length * 0.2;
        }

        const sorted = [...validData].sort((a, b) => parseFloat(b.roas || 0) - parseFloat(a.roas || 0));
        insights.topPerformers = sorted.slice(0, 3).map(row => ({
            name: getNameFromRow(row, viewType),
            roas: parseFloat(row.roas || 0),
            engagement: parseFloat(row.avg_engagement_rate || 0)
        }));

        insights.bottomPerformers = sorted.slice(-3).map(row => ({
            name: getNameFromRow(row, viewType),
            roas: parseFloat(row.roas || 0),
            engagement: parseFloat(row.avg_engagement_rate || 0)
        }));

        insights.hasUnderutilizedOpportunities = validData.some(row =>
            parseFloat(row.avg_engagement_rate || 0) > 5 &&
            parseFloat(row.roas || 0) > 3
        );

    } catch (error) {
        console.error('Error analyzing data:', error);
    }

    return insights;
};

const getTableForView = (viewType) => {
    const tableMap = {
        campaign: 'campaign_analytics',
        ad: 'ad_analytics',
        keyword: 'keyword_analytics',
        location: 'location_analytics',
        traffic: 'traffic_analytics',
        general: 'campaign_analytics'
    };
    return tableMap[viewType] || 'campaign_analytics';
};

const getNameFromRow = (row, viewType) => {
    if (row.campaign_name) return row.campaign_name;
    if (row.ad_name) return row.ad_name;
    if (row.keyword_name) return row.keyword_name;
    if (row.location_name) return row.location_name;
    return 'Unknown';
};

const buildIntelligentSuggestions = (viewType, insights, conversationHistory) => {
    const suggestions = [];

    const recentTopics = extractRecentTopics(conversationHistory || []);

    if (insights.hasLowROAS && !recentTopics.includes('low-roas')) {
        suggestions.push(
            `Show me all ${viewType || 'campaigns'} that are losing money`,
            `Display ${viewType || 'campaigns'} with costs exceeding revenue`
        );
    }

    if (insights.hasHighCost && !recentTopics.includes('high-cost')) {
        suggestions.push(
            `Compare my ${viewType || 'campaign'} costs vs industry benchmarks`,
            `Show me highest-cost ${viewType || 'campaigns'} by spend`
        );
    }

    if (insights.hasDecliningTrends && !recentTopics.includes('trends')) {
        suggestions.push(
            `Display ${viewType || 'campaigns'} with declining performance trends`,
            `Show me ${viewType || 'campaigns'} needing immediate attention`
        );
    }

    if (insights.hasUnderutilizedOpportunities && !recentTopics.includes('scale')) {
        suggestions.push(
            `Show me top ${viewType || 'campaigns'} for budget increase`,
            `Display best opportunities for scaling based on performance`
        );
    }

    if (insights.topPerformers.length > 0 && !recentTopics.includes('top-performers')) {
        suggestions.push(
            `Show me success factors of my top ${viewType || 'campaigns'}`,
            `Display patterns in highest-performing ${viewType || 'campaigns'}`
        );
    }

    if (insights.bottomPerformers.length > 0 && !recentTopics.includes('bottom-performers')) {
        suggestions.push(
            `Show me limiting factors of underperforming ${viewType || 'campaigns'}`,
            `Display lowest-ranking ${viewType || 'campaigns'} by performance`
        );
    }

    if (insights.avgROAS > 0 && !recentTopics.includes('roas-analysis')) {
        suggestions.push(
            `Visualize revenue distribution across my portfolio`,
            `Show me performance variance across all ${viewType || 'campaigns'}`
        );
    }

    const contextSuggestions = getContextSpecificSuggestions(viewType, recentTopics);
    suggestions.push(...contextSuggestions);

    const strategicSuggestions = getStrategicSuggestions(viewType, insights, recentTopics);
    suggestions.push(...strategicSuggestions);

    return [...new Set(suggestions)];
};

const getContextSpecificSuggestions = (viewType, recentTopics) => {
    const suggestionMap = {
        campaign: [
            "Show me campaigns that are losing money and should be paused",
            "Display top 10 campaigns that deserve budget increases",
            "Compare my highest-cost campaigns vs their revenue performance",
            "Show me campaigns with high engagement but low revenue impact",
            "Which campaigns are generating the most revenue?",
            "Display campaigns that cost too much relative to their performance"
        ],
        ad: [
            "Show me ads with high click-through rates but low conversions",
            "Display my highest-performing ad creatives by revenue",
            "Compare ad conversion rates vs their cost per click",
            "Which ads are driving the most revenue per euro spent?",
            "Show me ads with declining engagement that need optimization",
            "Display ads that should be paused due to poor performance"
        ],
        keyword: [
            "Which keywords are driving the most revenue per euro spent?",
            "Show me keywords that cost too much relative to their performance",
            "Display top high-intent keywords I should invest more in",
            "Compare keywords with good engagement vs their revenue",
            "Which keywords have high costs but low conversions?",
            "Show me keywords that deserve budget increases"
        ],
        location: [
            "Show me top locations by revenue performance",
            "Which geographic markets have the best cost-per-conversion?",
            "Display locations with high costs but low revenue",
            "Compare geographic markets by engagement rates",
            "Show me locations that are underperforming and should be paused",
            "Which locations deserve more budget allocation?"
        ],
        traffic: [
            "Compare traffic sources by conversion rates and revenue",
            "Display traffic quality metrics across all channels",
            "Show me channels with high engagement but low conversions",
            "Which traffic sources are driving the most revenue?",
            "Compare visitor quality and conversion rates by channel",
            "Show me traffic sources that need optimization"
        ],
        general: [
            "Show me top opportunities to improve overall performance",
            "Display budget efficiency across all categories",
            "Compare my best vs worst performing metrics",
            "What are the biggest optimization opportunities?",
            "Show me which items should be paused vs scaled up",
            "Display prioritized actions to improve performance"
        ]
    };

    const suggestions = suggestionMap[viewType] || suggestionMap.general;
    return suggestions.filter(s => !isTopicCovered(s, recentTopics));
};

const getStrategicSuggestions = (viewType, insights, recentTopics) => {
    const strategic = [];

    if (insights.avgROAS < 2 && !recentTopics.includes('improvement')) {
        strategic.push("Show me top opportunities to improve performance");
    }

    if (!recentTopics.includes('benchmark')) {
        strategic.push("Compare my performance vs industry benchmarks");
    }

    if (!recentTopics.includes('attribution')) {
        strategic.push("Display customer touchpoints driving most conversions");
    }

    if (!recentTopics.includes('forecast')) {
        strategic.push("Visualize projected impact of top optimization opportunities");
    }

    if (!recentTopics.includes('competitive')) {
        strategic.push("Show me strategic gaps in my marketing approach");
    }

    strategic.push(
        "Display hidden inefficiencies affecting profitability",
        "Show me a strategic optimization roadmap"
    );

    return strategic;
};

const extractRecentTopics = (history) => {
    if (!Array.isArray(history)) return [];

    const recentMessages = history.slice(-4);
    const text = recentMessages.map(h => h.content || '').join(' ').toLowerCase();

    const topicMap = {
        'low-roas': ['poor performance', 'wasting budget', 'losing money', 'costs exceeding revenue'],
        'high-cost': ['high cost', 'expensive', 'above average cost', 'overpriced'],
        'trends': ['declining', 'trending', 'momentum', 'trend'],
        'scale': ['scale', 'scaling', 'grow', 'expansion'],
        'top-performers': ['top performing', 'best', 'highest revenue', 'success'],
        'bottom-performers': ['worst', 'underperforming', 'failing', 'poor'],
        'roas-analysis': ['performance breakdown', 'revenue comparison', 'performance analysis'],
        'improvement': ['improve', 'optimization', 'boost', 'enhance'],
        'benchmark': ['benchmark', 'industry standard', 'compare'],
        'attribution': ['customer journey', 'attribution', 'touch'],
        'forecast': ['forecast', 'prediction', 'projected', 'future'],
        'competitive': ['competitor', 'competitive', 'market']
    };

    const topics = [];
    for (const [topic, keywords] of Object.entries(topicMap)) {
        if (keywords.some(keyword => text.includes(keyword))) {
            topics.push(topic);
        }
    }

    return topics;
};

const isTopicCovered = (suggestion, recentTopics) => {
    const suggestionLower = suggestion.toLowerCase();
    return recentTopics.some(topic => {
        const topicKeywords = {
            'low-roas': ['poor performance', 'losing money'],
            'high-cost': ['high cost', 'expensive'],
            'trends': ['declining', 'trending'],
            'scale': ['scale', 'scaling'],
            'top-performers': ['top', 'best'],
            'bottom-performers': ['worst', 'underperforming']
        };
        const keywords = topicKeywords[topic] || [];
        return keywords.some(k => suggestionLower.includes(k));
    });
};

const getFallbackSuggestions = (viewType) => {
    const fallback = {
        campaign: [
            "Show me campaigns generating positive vs negative returns",
            "Display my highest-performing campaigns worth scaling",
            "Compare campaigns that need optimization",
            "Visualize my most vs least profitable campaigns"
        ],
        ad: [
            "Show me ad creatives by conversion rate",
            "Display ads with high engagement but lower revenue",
            "Compare creative elements in top-performing ads",
            "Show me ads with suboptimal conversion performance"
        ],
        keyword: [
            "Display keywords driving most valuable conversions",
            "Show me high-potential keywords for investment",
            "Compare keywords with good engagement vs optimization needs",
            "Visualize keywords with high costs vs performance"
        ],
        location: [
            "Show me most profitable geographic locations",
            "Display markets with strongest growth potential",
            "Compare cost-per-conversion metrics by location",
            "Visualize regional performance across campaigns"
        ],
        traffic: [
            "Display traffic channels by conversion performance",
            "Show me channels with high engagement but lower conversion",
            "Compare traffic sources by visitor quality",
            "Visualize channels that need optimization"
        ],
        general: [
            "Show me largest opportunities to improve performance",
            "Display my top three optimization priorities",
            "Compare areas with greatest efficiency gain potential",
            "Visualize most impactful improvements"
        ]
    };

    return fallback[viewType] || fallback.general;
};

const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
};

export const suggestedQuestions = [
    "Show me campaigns that are losing money and should be paused",
    "Display top 10 campaigns that deserve budget increases",
    "Compare my highest-cost campaigns vs their revenue performance",
    "Show me campaigns with high engagement but low revenue impact",
    "Which keywords are driving the most revenue per euro spent?",
    "Display locations with the best cost-per-conversion rates",
    "Show me ads with high click-through rates but low conversions",
    "What are my top opportunities to improve performance?",
    "Compare engagement rates vs revenue across all campaigns",
    "Show me which geographic locations are underperforming",
    "Display keywords that cost too much relative to their performance",
    "Which campaigns should I scale up based on current performance?"
];
