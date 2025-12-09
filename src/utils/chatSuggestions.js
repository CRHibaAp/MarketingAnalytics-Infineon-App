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
            `Show me exactly how much money I'm losing on negative ROAS ${viewType || 'campaigns'}`,
            `Which ${viewType || 'campaigns'} should I kill today to stop bleeding budget?`
        );
    }

    if (insights.hasHighCost && !recentTopics.includes('high-cost')) {
        suggestions.push(
            `How much am I overpaying vs market rates on these ${viewType || 'campaigns'}?`,
            `Quantify my cost inefficiency - where am I getting ripped off?`
        );
    }

    if (insights.hasDecliningTrends && !recentTopics.includes('trends')) {
        suggestions.push(
            `Which ${viewType || 'campaigns'} are in death spirals I need to fix now?`,
            `Show me declining ${viewType || 'campaigns'} before they tank completely`
        );
    }

    if (insights.hasUnderutilizedOpportunities && !recentTopics.includes('scale')) {
        suggestions.push(
            `Which ${viewType || 'campaigns'} would 10x my revenue if I double budget?`,
            `Show me proven winners I'm criminally underfunding right now`
        );
    }

    if (insights.topPerformers.length > 0 && !recentTopics.includes('top-performers')) {
        suggestions.push(
            `What secret sauce makes my top ${viewType || 'campaigns'} print money?`,
            `Extract winning patterns I can replicate across all ${viewType || 'campaigns'}`
        );
    }

    if (insights.bottomPerformers.length > 0 && !recentTopics.includes('bottom-performers')) {
        suggestions.push(
            `Why are my worst ${viewType || 'campaigns'} hemorrhaging cash?`,
            `What fatal flaws are killing my bottom ${viewType || 'campaigns'}?`
        );
    }

    if (insights.avgROAS > 0 && !recentTopics.includes('roas-analysis')) {
        suggestions.push(
            `Visualize exactly where I'm making vs losing money on ROAS`,
            `Show me the brutal truth about my ROAS performance gaps`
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
            "Which campaigns are bleeding money vs driving profit?",
            "Show me exact cost-per-conversion winners and losers",
            "Identify campaigns with engagement but zero revenue impact",
            "What budget reallocation would maximize my ROAS?",
            "Which campaigns need immediate pause or scale decisions?"
        ],
        ad: [
            "Which ad creatives are converting vs just getting clicks?",
            "Show me ads with strong CTR but poor conversion rates",
            "Identify creative patterns in my highest ROAS ads",
            "What messaging drives actual revenue, not just engagement?",
            "Which ads show fatigue and need replacement now?"
        ],
        keyword: [
            "Which keywords drive revenue vs which waste spend?",
            "Show me high-intent keywords I'm underinvesting in",
            "Identify keywords with strong engagement but weak ROAS",
            "What keyword budget shifts would double my ROI?",
            "Which keywords are expensive traps to avoid?"
        ],
        location: [
            "Which locations deliver profit vs drain budget?",
            "Show me untapped geographic markets with high potential",
            "Identify locations where I'm overpaying per conversion",
            "What regional budget reallocation maximizes revenue?",
            "Which locations should I exit vs scale aggressively?"
        ],
        traffic: [
            "Which traffic sources actually convert to revenue?",
            "Show me traffic quality gaps costing me conversions",
            "Identify traffic channels with engagement but no sales",
            "What traffic mix optimization would boost my ROAS?",
            "Which channels are bringing low-quality visitors?"
        ],
        general: [
            "What's the #1 change that would 10x my ROAS?",
            "Show me exactly where I'm wasting budget right now",
            "Which metrics actually predict success vs vanity numbers?",
            "What strategic shifts separate winners from losers?",
            "Create my 30-day roadmap to double performance"
        ]
    };

    const suggestions = suggestionMap[viewType] || suggestionMap.general;
    return suggestions.filter(s => !isTopicCovered(s, recentTopics));
};

const getStrategicSuggestions = (viewType, insights, recentTopics) => {
    const strategic = [];

    if (insights.avgROAS < 2 && !recentTopics.includes('improvement')) {
        strategic.push("What immediate actions would 3x my current ROAS?");
    }

    if (!recentTopics.includes('benchmark')) {
        strategic.push("Am I underperforming vs industry standards and by how much?");
    }

    if (!recentTopics.includes('attribution')) {
        strategic.push("Which touchpoints actually drive conversions vs waste budget?");
    }

    if (!recentTopics.includes('forecast')) {
        strategic.push("What's my revenue trajectory if I optimize top 3 issues?");
    }

    if (!recentTopics.includes('competitive')) {
        strategic.push("What competitive gaps am I missing in my strategy?");
    }

    strategic.push(
        "What invisible profit leaks are costing me revenue?",
        "Build me a 90-day plan to dominate my best segments"
    );

    return strategic;
};

const extractRecentTopics = (history) => {
    if (!Array.isArray(history)) return [];

    const recentMessages = history.slice(-4);
    const text = recentMessages.map(h => h.content || '').join(' ').toLowerCase();

    const topicMap = {
        'low-roas': ['roas below', 'poor performance', 'wasting budget', 'roas < 1'],
        'high-cost': ['high cost', 'expensive', 'above average cost', 'overpriced'],
        'trends': ['declining', 'trending', 'momentum', 'trend'],
        'scale': ['scale', 'scaling', 'grow', 'expansion'],
        'top-performers': ['top performing', 'best', 'highest roas', 'success'],
        'bottom-performers': ['worst', 'underperforming', 'failing', 'poor'],
        'roas-analysis': ['roas breakdown', 'roas comparison', 'return on ad spend'],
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
            'low-roas': ['roas below', 'poor performance'],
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
            "Which campaigns are making vs losing money right now?",
            "Show me my biggest ROAS winners to scale immediately",
            "What campaigns need to be paused today to save budget?",
            "Compare my profit generators vs budget drains"
        ],
        ad: [
            "Which ads actually convert vs just burn budget?",
            "Show me ads with high engagement but zero revenue",
            "What creative patterns drive my highest ROAS?",
            "Identify ads wasting spend with poor conversion rates"
        ],
        keyword: [
            "Which keywords drive revenue vs vanity metrics?",
            "Show me high-intent keywords I'm underinvesting in",
            "What keywords have strong engagement but weak sales?",
            "Identify expensive keywords that don't convert"
        ],
        location: [
            "Which locations generate profit vs drain resources?",
            "Show me geographic markets with untapped potential",
            "What locations am I overpaying for low conversion?",
            "Compare high-ROI regions vs budget traps"
        ],
        traffic: [
            "Which traffic sources actually generate revenue?",
            "Show me channels with engagement but no conversions",
            "What traffic sources have the best conversion quality?",
            "Identify channels bringing visitors who don't buy"
        ],
        general: [
            "What's costing me the most money with worst ROI?",
            "Show me my top 3 opportunities to maximize revenue",
            "Which areas are bleeding budget without results?",
            "What changes would have the biggest profit impact?"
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
    "Which campaigns are wasting budget with ROAS below 1.0?",
    "Show me my highest ROI opportunities to scale immediately",
    "What's draining my budget - campaigns above global cost average",
    "Identify my worst performing assets losing money right now",
    "Which high-performing campaigns should I double down on?",
    "Show correlation between engagement rates and actual revenue",
    "What hidden patterns exist in my top vs bottom performers?",
    "Create an action plan for my 3 biggest optimization wins"
];
