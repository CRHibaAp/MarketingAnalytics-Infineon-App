export const generateContextualSuggestions = (context = {}) => {
    const { viewType, dataStats, conversationHistory, recentTopics } = context;

    const allSuggestions = {
        general: [
            "What are my top 3 opportunities to improve ROI right now?",
            "Show me a complete performance breakdown with visualizations",
            "Which campaigns are wasting budget and should be paused?",
            "Compare this month's performance vs last month",
            "What's my best performing product category and why?",
            "Identify campaigns ready to scale based on ROAS",
            "Show me correlation between engagement and conversions"
        ],
        campaign: [
            "Which campaigns have the best ROAS and why?",
            "Show me campaigns with declining performance trends",
            "What's the average cost per conversion across campaigns?",
            "Compare high-engagement vs low-engagement campaigns",
            "Which campaigns should I increase budget for?",
            "Analyze campaign performance by product category"
        ],
        ad: [
            "Which ad creatives have the highest engagement rates?",
            "Show me ads with high spend but low conversions",
            "Compare performance across different ad groups",
            "What's the relationship between impressions and conversions?",
            "Which ads have the best CTR and should I replicate them?",
            "Identify underperforming ads to pause or optimize"
        ],
        keyword: [
            "Which keywords drive the most conversions?",
            "Show me keywords with high cost but low performance",
            "What's my most cost-effective keyword strategy?",
            "Compare branded vs non-branded keyword performance",
            "Which keywords have declining search trends?",
            "Analyze keyword performance by match type"
        ],
        location: [
            "Which geographic locations have the highest ROI?",
            "Show me locations with untapped potential",
            "Compare urban vs suburban market performance",
            "Which locations should I increase or decrease spend?",
            "Analyze cost efficiency across different regions",
            "What's the conversion rate by location?"
        ],
        traffic: [
            "What are the month-over-month traffic trends?",
            "Show me traffic sources with the best conversion rates",
            "Which channels drive the most qualified traffic?",
            "Compare organic vs paid traffic performance",
            "What's the relationship between traffic and revenue?",
            "Identify seasonal patterns in traffic data"
        ],
        performance: [
            "What's my overall ROAS and how can I improve it?",
            "Show me the biggest cost optimization opportunities",
            "Which metrics correlate most with conversions?",
            "Compare performance across all marketing channels",
            "What's my cost per acquisition trend over time?",
            "Analyze efficiency: spend vs results across all campaigns"
        ],
        insight: [
            "What insights can you derive from my top performers?",
            "Show me hidden patterns in my marketing data",
            "What should be my priority optimization this week?",
            "Compare my performance against industry benchmarks",
            "Which product lines are most profitable?",
            "What's the customer journey from ad to conversion?"
        ]
    };

    if (viewType === 'campaign' || viewType === 'ad' || viewType === 'keyword' || viewType === 'location' || viewType === 'traffic') {
        return shuffleArray([
            ...allSuggestions[viewType],
            ...allSuggestions.performance.slice(0, 2),
            ...allSuggestions.insight.slice(0, 2)
        ]).slice(0, 8);
    }

    const recentKeywords = extractKeywords(conversationHistory || []);
    let suggestions = [];

    if (recentKeywords.includes('roas') || recentKeywords.includes('roi')) {
        suggestions.push(...allSuggestions.performance);
    }
    if (recentKeywords.includes('cost') || recentKeywords.includes('budget')) {
        suggestions.push("Show me campaigns where I'm overspending", "What's my cost efficiency across all channels?");
    }
    if (recentKeywords.includes('engagement') || recentKeywords.includes('conversion')) {
        suggestions.push("Which campaigns have the best engagement-to-conversion ratio?", "Show me low engagement campaigns that need attention");
    }
    if (recentKeywords.includes('trend') || recentKeywords.includes('time')) {
        suggestions.push("Show me performance trends over the last 3 months", "What seasonal patterns exist in my data?");
    }

    if (suggestions.length < 5) {
        suggestions.push(...allSuggestions.general);
    }

    if (dataStats) {
        if (dataStats.hasHighCostCampaigns) {
            suggestions.unshift("Why are some campaigns costing significantly more?");
        }
        if (dataStats.hasLowROAS) {
            suggestions.unshift("Which campaigns have ROAS below 1 and should be paused?");
        }
    }

    return shuffleArray(suggestions).slice(0, 8);
};

const extractKeywords = (history) => {
    if (!Array.isArray(history)) return [];
    const text = history.map(h => h.content || '').join(' ').toLowerCase();
    const keywords = ['roas', 'roi', 'cost', 'budget', 'engagement', 'conversion', 'trend', 'time', 'campaign', 'ad', 'keyword'];
    return keywords.filter(keyword => text.includes(keyword));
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
    "What are my top 3 opportunities to improve ROI right now?",
    "Which campaigns have the highest ROAS and should I scale them?",
    "Show me campaigns with costs above global average",
    "What are my top performing keywords by engagement?",
    "Identify underperforming locations I should optimize",
    "Compare my best vs worst performing ads",
    "Which campaigns have declining expense trends?",
    "What's my overall marketing performance summary?"
];
