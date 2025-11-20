import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const OPENAI_API_KEY = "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";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ChatRequest {
    message: string;
    conversationHistory?: Array<{ role: string; content: string }>;
}

interface ChartData {
    type: 'bar' | 'line' | 'pie';
    data: any[];
    title: string;
}

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response(null, {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        const { message, conversationHistory = [] }: ChatRequest = await req.json();

        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseKey);

        const queryAnalysis = analyzeQuery(message.toLowerCase());
        const userWantsChart = checkIfChartRequested(message.toLowerCase());

        console.log('User message:', message);
        console.log('User wants chart:', userWantsChart);

        let allData: any = {};
        let chartData: ChartData | null = null;

        // Fetch all relevant data based on query analysis
        if (queryAnalysis.needsROAS) {
            const tables = ['campaigns', 'ads', 'keywords', 'locations'];
            let roasData: any[] = [];

            for (const table of tables) {
                const { data } = await supabase
                    .from(table)
                    .select('*')
                    .contains('sheet_types', ['ROAS'])
                    .not('roas', 'is', null)
                    .order('roas', { ascending: false })
                    .limit(10);

                if (data && data.length > 0) {
                    roasData = [...roasData, ...data.map(item => ({
                        name: item.campaign || item.ad_name || item.keyword || item.location,
                        roas: parseFloat(item.roas),
                        cost: parseFloat(item.cost || 0),
                        revenue: parseFloat(item.revenue || 0),
                        type: table
                    }))];
                }
            }

            if (roasData.length > 0) {
                roasData.sort((a, b) => b.roas - a.roas);
                const topROAS = roasData.slice(0, 10);
                allData.roas = topROAS;

                if (userWantsChart) {
                    chartData = {
                        type: 'bar',
                        title: 'Top 10 ROAS Performers',
                        data: topROAS.map(item => ({
                            name: item.name.substring(0, 30),
                            value: item.roas,
                            cost: item.cost,
                            revenue: item.revenue
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsHighCost) {
            const { data: campaigns } = await supabase
                .from('campaigns')
                .select('*')
                .contains('sheet_types', ['AvgCost_Highest_GlobalAvg_True'])
                .eq('global_avg_cost', true)
                .order('avgcost', { ascending: false })
                .limit(10);

            if (campaigns && campaigns.length > 0) {
                allData.highCost = campaigns;

                if (userWantsChart && !chartData) {
                    chartData = {
                        type: 'bar',
                        title: 'Campaigns with Highest Average Cost',
                        data: campaigns.map(c => ({
                            name: c.campaign.substring(0, 30),
                            avgCost: parseFloat(c.avgcost),
                            globalAvg: parseFloat(c.global_average)
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsLowEngagement) {
            const { data: campaigns } = await supabase
                .from('campaigns')
                .select('*')
                .contains('sheet_types', ['AvgEngagement_Lower_GlobalAvg_True'])
                .eq('global_avg_engagement', false)
                .order('engagementrate', { ascending: true })
                .limit(10);

            if (campaigns && campaigns.length > 0) {
                allData.lowEngagement = campaigns;

                if (userWantsChart && !chartData) {
                    chartData = {
                        type: 'bar',
                        title: 'Campaigns with Low Engagement Rates',
                        data: campaigns.map(c => ({
                            name: c.campaign.substring(0, 30),
                            engagement: parseFloat(c.engagementrate),
                            engagements: c.engagements
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsExpenseTrend) {
            const { data: campaigns } = await supabase
                .from('campaigns')
                .select('*')
                .or('sheet_types.cs.{Higher_Expense_Trend_Than500},sheet_types.cs.{Lower_Expense_Trend_Than500}')
                .limit(50);

            if (campaigns && campaigns.length > 0) {
                // Sort by expense index (max or min) and cost
                const sortedCampaigns = campaigns
                    .filter(c => c.max_expenseindex || c.min_expenseindex || c.cost)
                    .sort((a, b) => {
                        const aIndex = parseFloat(a.max_expenseindex || a.min_expenseindex || 0);
                        const bIndex = parseFloat(b.max_expenseindex || b.min_expenseindex || 0);
                        return bIndex - aIndex;
                    })
                    .slice(0, 10);

                allData.expenseTrend = sortedCampaigns;

                if (userWantsChart && !chartData) {
                    chartData = {
                        type: 'bar',
                        title: 'Campaign Expense Trend Analysis',
                        data: sortedCampaigns.map(c => ({
                            name: c.campaign.substring(0, 30),
                            expenseIndex: parseFloat(c.max_expenseindex || c.min_expenseindex || 0),
                            cost: parseFloat(c.cost || 0)
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsCampaigns) {
            const { data } = await supabase
                .from("campaigns")
                .select("*")
                .order("cost", { ascending: false })
                .limit(15);

            if (data && data.length > 0) {
                allData.campaigns = data;

                if (userWantsChart && !chartData) {
                    chartData = {
                        type: 'bar',
                        title: 'Top Campaigns by Spend',
                        data: data.slice(0, 10).map(c => ({
                            name: c.campaign.substring(0, 30),
                            cost: parseFloat(c.cost),
                            clicks: c.clicks,
                            conversions: parseFloat(c.conversions)
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsKeywords) {
            const { data } = await supabase
                .from("keywords")
                .select("*")
                .order("cost", { ascending: false })
                .limit(15);

            if (data && data.length > 0) {
                allData.keywords = data;

                if (userWantsChart && !chartData) {
                    chartData = {
                        type: 'bar',
                        title: 'Top Keywords by Spend',
                        data: data.slice(0, 10).map(k => ({
                            name: k.keyword.substring(0, 30),
                            cost: parseFloat(k.cost),
                            clicks: k.clicks
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsLocations) {
            const { data } = await supabase
                .from("locations")
                .select("*")
                .order("cost", { ascending: false })
                .limit(15);

            if (data && data.length > 0) {
                allData.locations = data;

                if (userWantsChart && !chartData) {
                    chartData = {
                        type: 'bar',
                        title: 'Top Locations by Spend',
                        data: data.slice(0, 10).map(l => ({
                            name: l.location.substring(0, 30),
                            cost: parseFloat(l.cost),
                            clicks: l.clicks
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsAds) {
            const { data } = await supabase
                .from("ads")
                .select("*")
                .order("cost", { ascending: false })
                .limit(15);

            if (data && data.length > 0) {
                allData.ads = data;

                if (userWantsChart && !chartData) {
                    chartData = {
                        type: 'bar',
                        title: 'Top Ads by Spend',
                        data: data.slice(0, 10).map(a => ({
                            name: (a.ad_name || 'Unnamed').substring(0, 30),
                            cost: parseFloat(a.cost),
                            clicks: a.clicks
                        }))
                    };
                }
            }
        }

        if (queryAnalysis.needsOverview) {
            const [campaigns, locations, keywords, ads] = await Promise.all([
                supabase.from("campaigns").select("*"),
                supabase.from("locations").select("*"),
                supabase.from("keywords").select("*"),
                supabase.from("ads").select("*")
            ]);

            allData.overview = {
                campaigns: campaigns.data || [],
                locations: locations.data || [],
                keywords: keywords.data || [],
                ads: ads.data || []
            };
        }

        // If no specific query matched, try to fetch general data
        if (Object.keys(allData).length === 0) {
            const { data: campaigns } = await supabase
                .from("campaigns")
                .select("*")
                .order("cost", { ascending: false })
                .limit(15);

            if (campaigns && campaigns.length > 0) {
                allData.campaigns = campaigns;
            }
        }

        // Use AI to generate response and intelligent chart
        let aiResponse = "";
        let aiGeneratedChart: ChartData | null = null;

        if (OPENAI_API_KEY && OPENAI_API_KEY.length > 0) {
            const dataContext = JSON.stringify(allData, null, 2);

            const openaiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${OPENAI_API_KEY}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: "gpt-3.5-turbo",
                    messages: [
                        {
                            role: "system",
                            content: `You are Lexora Insight, an intelligent analytics advisor for a marketing campaign dashboard.

IMPORTANT CONTEXT: All data represents annual (12-month) campaign performance metrics. When discussing trends, comparisons, or metrics, remember that this is aggregated yearly data, not monthly or daily data.

CRITICAL: You MUST ONLY answer questions related to Lexora marketing analytics. If a user asks about anything unrelated to:
- Campaign performance, costs, spending, budgets
- ROAS, ROI, conversions, revenue
- Keywords, locations, ads
- Engagement rates, clicks, impressions
- Marketing trends and optimization
- Analytics data in this dashboard

You MUST politely decline and redirect them back to analytics topics.

Example responses for off-topic questions:
- "I'm Lexora Insight, specialized in marketing analytics. I can help you with campaign performance, ROAS analysis, engagement trends, and optimization insights. What would you like to know about your marketing data?"
- "I focus exclusively on marketing analytics for this dashboard. Please ask me about your campaigns, keywords, costs, or performance metrics."

You have access to this analytics data:
${dataContext}

Your tasks:
1. Analyze the data and provide helpful, actionable insights
2. ONLY create a chart visualization when the user explicitly requests it

CRITICAL - Chart Creation Rules:
${userWantsChart ? `
THE USER HAS REQUESTED A CHART/VISUALIZATION. You MUST include chart data in your response.

When responding, provide TWO parts:
PART 1: Your conversational response (insights, analysis, recommendations)
PART 2: A JSON object with chart data formatted EXACTLY as:
CHART_DATA: {"type": "bar", "title": "Chart Title", "data": [{"name": "Item1", "value": 123}, ...]}

Chart Guidelines:
- Chart data should contain 5-10 items max for readability
- Use appropriate metrics: cost, clicks, conversions, engagement, roas, etc.
- Make chart titles descriptive and specific
- Focus on the most important/relevant data for the user's question
- If comparing metrics, include both in the data objects
- IMPORTANT: The CHART_DATA line must be at the end of your response
` : `
- DO NOT create any chart visualizations unless the user explicitly asks using words like: "show chart", "visualize", "graph", "plot"
- Only provide text-based analysis and insights
`}`
                        },
                        ...conversationHistory,
                        {
                            role: "user",
                            content: message
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 800,
                }),
            });

            if (openaiResponse.ok) {
                const openaiData = await openaiResponse.json();
                const fullResponse = openaiData.choices[0].message.content;

                // Try to extract chart data from AI response
                const chartMatch = fullResponse.match(/CHART_DATA:\s*({[\s\S]*?})\s*$/);

                if (chartMatch) {
                    try {
                        const parsedChart = JSON.parse(chartMatch[1]);
                        // Validate that chart has data with at least one data point
                        if (parsedChart.data && parsedChart.data.length > 0) {
                            // Ensure each data item has at least one numeric value besides 'name'
                            const hasValidData = parsedChart.data.every(item => {
                                const keys = Object.keys(item).filter(k => k !== 'name');
                                return keys.length > 0 && keys.some(k => typeof item[k] === 'number');
                            });

                            if (hasValidData) {
                                aiGeneratedChart = parsedChart;
                            } else {
                                console.log('AI chart data invalid: no numeric values found');
                            }
                        }
                        aiResponse = fullResponse.replace(/CHART_DATA:[\s\S]*$/, '').trim();
                    } catch (e) {
                        console.error("Failed to parse AI chart data:", e);
                        aiResponse = fullResponse;
                    }
                } else {
                    aiResponse = fullResponse;
                }
            } else {
                const errorData = await openaiResponse.json();
                console.error("OpenAI API Error:", errorData);
                aiResponse = generateFallbackResponse(message.toLowerCase(), allData);
            }
        } else {
            aiResponse = generateFallbackResponse(message.toLowerCase(), allData);
        }

        // Use AI-generated chart if available, otherwise fall back to predefined
        const finalChartData = aiGeneratedChart || chartData;

        console.log('AI generated chart:', aiGeneratedChart);
        console.log('Predefined chart:', chartData);
        console.log('Final chart data:', finalChartData);

        return new Response(
            JSON.stringify({
                response: aiResponse,
                hasData: Object.keys(allData).length > 0,
                chartData: finalChartData
            }),
            {
                headers: {
                    ...corsHeaders,
                    "Content-Type": "application/json",
                },
            }
        );
    } catch (error) {
        console.error("Error:", error);
        return new Response(
            JSON.stringify({
                error: "Sorry, I encountered an error processing your request. Please try again.",
                details: error.message
            }),
            {
                status: 500,
                headers: {
                    ...corsHeaders,
                    "Content-Type": "application/json",
                },
            }
        );
    }
});

function analyzeQuery(query: string): {
    needsCampaigns: boolean;
    needsLocations: boolean;
    needsKeywords: boolean;
    needsAds: boolean;
    needsOverview: boolean;
    needsROAS: boolean;
    needsHighCost: boolean;
    needsLowEngagement: boolean;
    needsExpenseTrend: boolean;
} {
    return {
        needsROAS: query.includes("roas") || query.includes("return on ad spend") || query.includes("roi") || query.includes("return"),
        needsHighCost: query.includes("high cost") || query.includes("expensive") || query.includes("above average cost") || query.includes("costly"),
        needsLowEngagement: query.includes("low engagement") || query.includes("poor engagement") || query.includes("engagement below"),
        needsExpenseTrend: query.includes("expense trend") || query.includes("spending trend") || query.includes("cost trend"),
        needsCampaigns: query.includes("campaign") || query.includes("conversion") || !query.includes("keyword") && !query.includes("location") && !query.includes(" ad "),
        needsLocations: query.includes("location") || query.includes("geographic") || query.includes("region") || query.includes("where") || query.includes("city") || query.includes("country"),
        needsKeywords: query.includes("keyword") || query.includes("search term"),
        needsAds: query.includes(" ad ") || query.includes("ads ") || query.includes("advertisement") || query.includes("creative"),
        needsOverview: query.includes("overview") || query.includes("summary") || query.includes("total") || query.includes("overall") || query.includes("performance") || query.includes("all")
    };
}

function checkIfChartRequested(query: string): boolean {
    const chartKeywords = [
        'show chart', 'chart', 'visualize', 'visualization', 'graph', 'plot',
        'show me a chart', 'create visualization', 'display chart', 'show graph',
        'make a chart', 'generate chart', 'draw chart', 'show me graph'
    ];

    return chartKeywords.some(keyword => query.includes(keyword));
}

function generateFallbackResponse(query: string, allData: any): string {
    // Check if query is off-topic (not related to marketing analytics)
    const marketingKeywords = [
        'campaign', 'cost', 'spend', 'roas', 'roi', 'conversion', 'revenue',
        'engagement', 'click', 'impression', 'keyword', 'location', 'ad',
        'performance', 'metric', 'analytics', 'budget', 'trend', 'optimize'
    ];

    const isMarketingRelated = marketingKeywords.some(keyword =>
        query.toLowerCase().includes(keyword)
    );

    // If clearly off-topic, redirect
    if (!isMarketingRelated && query.length > 3) {
        return "I'm Lexora Insight, specialized in marketing analytics. I can help you with campaign performance, ROAS analysis, engagement trends, costs, and optimization insights. What would you like to know about your marketing data?";
    }

    if (Object.keys(allData).length > 0) {
        const dataTypes = Object.keys(allData).join(", ");
        return `I've analyzed your ${dataTypes} data. Here's what I found:\n\nThe data shows various performance metrics across your campaigns. Would you like me to focus on a specific aspect like costs, engagement, or conversions?`;
    }

    return "I'm here to help you explore your marketing analytics. You can ask about:\n- Campaign performance and spending\n- ROAS and ROI analysis\n- High cost campaigns and optimization opportunities\n- Engagement rates and trends\n- Keyword, location, or ad performance\n- Overall summaries and comparisons\n\nWhat would you like to know?";
}
