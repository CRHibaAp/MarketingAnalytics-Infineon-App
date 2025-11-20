import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const OPENAI_API_KEY = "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";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface InsightData {
    campaigns: {
        top20: any[];
        bottom20: any[];
    };
    keywords: {
        top20: any[];
        bottom20: any[];
    };
    ads: {
        top20: any[];
        bottom20: any[];
    };
    locations: {
        top20: any[];
        bottom20: any[];
    };
}

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response(null, {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseKey);

        const [topCampaigns, bottomCampaigns] = await Promise.all([
            supabase
                .from("campaigns")
                .select("*")
                .order("cost", { ascending: false })
                .limit(20),
            supabase
                .from("campaigns")
                .select("*")
                .order("cost", { ascending: true })
                .limit(20),
        ]);

        const [topKeywords, bottomKeywords] = await Promise.all([
            supabase
                .from("keywords")
                .select("*")
                .order("cost", { ascending: false })
                .limit(20),
            supabase
                .from("keywords")
                .select("*")
                .order("cost", { ascending: true })
                .limit(20),
        ]);

        const [topAds, bottomAds] = await Promise.all([
            supabase
                .from("ads")
                .select("*")
                .order("cost", { ascending: false })
                .limit(20),
            supabase
                .from("ads")
                .select("*")
                .order("cost", { ascending: true })
                .limit(20),
        ]);

        const [topLocations, bottomLocations] = await Promise.all([
            supabase
                .from("locations")
                .select("*")
                .order("cost", { ascending: false })
                .limit(20),
            supabase
                .from("locations")
                .select("*")
                .order("cost", { ascending: true })
                .limit(20),
        ]);

        const insightData: InsightData = {
            campaigns: {
                top20: topCampaigns.data || [],
                bottom20: bottomCampaigns.data || [],
            },
            keywords: {
                top20: topKeywords.data || [],
                bottom20: bottomKeywords.data || [],
            },
            ads: {
                top20: topAds.data || [],
                bottom20: bottomAds.data || [],
            },
            locations: {
                top20: topLocations.data || [],
                bottom20: bottomLocations.data || [],
            },
        };

        const prompt = `You are an expert marketing analytics advisor. Analyze the following marketing campaign data and provide the TOP 10 most actionable insights.

IMPORTANT CONTEXT: All data represents annual (12-month) campaign performance metrics. These are aggregated yearly totals, not monthly or daily data. When providing insights, remember this is yearly performance data.

DATASET OVERVIEW:

1. CAMPAIGNS Dataset:
   - Purpose: Track individual marketing campaign performance
   - Metrics: cost, clicks, conversions, engagement rate, ROAS, revenue
   - Top 20 most expensive campaigns (high spend)
   - Bottom 20 least expensive campaigns (low spend)

2. KEYWORDS Dataset:
   - Purpose: Track keyword performance in search campaigns
   - Metrics: cost, clicks, engagement, ROAS
   - Top 20 most expensive keywords
   - Bottom 20 least expensive keywords

3. ADS Dataset:
   - Purpose: Track individual ad creative performance
   - Metrics: cost, clicks, engagement, ROAS
   - Top 20 most expensive ads
   - Bottom 20 least expensive ads

4. LOCATIONS Dataset:
   - Purpose: Track geographic performance
   - Metrics: cost, clicks, ROAS
   - Top 20 most expensive locations
   - Bottom 20 least expensive locations

DATA:
${JSON.stringify(insightData, null, 2)}

ANALYSIS REQUIREMENTS:
1. Find correlations between datasets (e.g., high-cost campaigns using expensive keywords)
2. Identify patterns in high vs low performers
3. Compare engagement metrics against spend
4. Detect anomalies or outliers
5. Find optimization opportunities (pause, scale, or adjust)
6. Identify geographic trends
7. Keyword-campaign relationships
8. Cost-efficiency insights

FORMAT YOUR RESPONSE AS:
Provide exactly 10 actionable insights in this JSON format:
{
  "insights": [
    {
      "priority": 1,
      "title": "Brief title (max 60 chars)",
      "description": "Detailed explanation with specific data points",
      "action": "Specific recommended action",
      "impact": "high/medium/low",
      "category": "cost-optimization/engagement/roas/geographic/keyword-performance"
    }
  ],
  "summary": "2-3 sentence executive summary of overall findings"
}

IMPORTANT:
- Be specific with numbers and percentages
- Compare high vs low performers
- Focus on actionable recommendations
- Prioritize insights by potential impact
- Look for cross-dataset patterns`;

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
                        content: "You are an expert marketing analytics advisor specializing in data-driven campaign optimization. IMPORTANT: All data represents annual (12-month) performance metrics. Provide insights in valid JSON format only.",
                    },
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
                temperature: 0.7,
                max_tokens: 2000,
            }),
        });

        if (!openaiResponse.ok) {
            const errorData = await openaiResponse.json();
            console.error("OpenAI API Error:", errorData);
            return generateFallbackInsights(insightData);
        }

        const openaiData = await openaiResponse.json();
        const aiResponse = openaiData.choices[0].message.content;

        let insights;
        try {
            insights = JSON.parse(aiResponse);
        } catch (e) {
            console.error("Failed to parse AI response:", e);
            return generateFallbackInsights(insightData);
        }

        return new Response(
            JSON.stringify({
                success: true,
                data: insights,
                dataStats: {
                    campaignsAnalyzed: (topCampaigns.data?.length || 0) + (bottomCampaigns.data?.length || 0),
                    keywordsAnalyzed: (topKeywords.data?.length || 0) + (bottomKeywords.data?.length || 0),
                    adsAnalyzed: (topAds.data?.length || 0) + (bottomAds.data?.length || 0),
                    locationsAnalyzed: (topLocations.data?.length || 0) + (bottomLocations.data?.length || 0),
                },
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
                success: false,
                error: "Failed to generate actionable insights",
                details: error.message,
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

function generateFallbackInsights(data: InsightData) {
    const insights = {
        insights: [] as any[],
        summary: "Analysis completed based on your campaign data. Review the insights below for optimization opportunities."
    };

    let priority = 1;

    if (data.campaigns.top20.length > 0 && data.campaigns.bottom20.length > 0) {
        const topCampaign = data.campaigns.top20[0];
        const avgTopCost = data.campaigns.top20.slice(0, 5).reduce((sum, c) => sum + parseFloat(c.cost || 0), 0) / 5;
        const avgBottomCost = data.campaigns.bottom20.slice(0, 5).reduce((sum, c) => sum + parseFloat(c.cost || 0), 0) / 5;

        insights.insights.push({
            priority: priority++,
            title: "High-Cost Campaign Concentration Detected",
            description: `Your top 5 campaigns average €${avgTopCost.toFixed(2)} in spend, while bottom 5 average €${avgBottomCost.toFixed(2)}. Top campaign "${topCampaign.campaign}" costs €${parseFloat(topCampaign.cost).toFixed(2)}.`,
            action: "Review high-cost campaigns for ROI. Consider redistributing budget from underperforming high-spend campaigns to lower-cost alternatives.",
            impact: "high",
            category: "cost-optimization"
        });
    }

    if (data.keywords.top20.length > 0) {
        const expensiveKeywords = data.keywords.top20
            .filter(k => k.keyword && k.keyword.trim() !== '')
            .slice(0, 3);

        if (expensiveKeywords.length > 0) {
            const keywordNames = expensiveKeywords.map(k => k.keyword).join(", ");
            const totalCost = expensiveKeywords.reduce((sum, k) => sum + parseFloat(k.cost || 0), 0);

            insights.insights.push({
                priority: priority++,
                title: "Expensive Keywords Identified",
                description: `Top expensive keywords: ${keywordNames}. These keywords are consuming €${totalCost.toFixed(2)} in budget.`,
                action: "Analyze conversion rates for these keywords. Pause or reduce bids on keywords with low conversion rates.",
                impact: "high",
                category: "keyword-performance"
            });
        }
    }

    const allItems = [
        ...data.campaigns.top20,
        ...data.keywords.top20,
        ...data.ads.top20
    ].filter(item => item.roas);

    if (allItems.length > 0) {
        const avgROAS = allItems.reduce((sum, item) => sum + parseFloat(item.roas || 0), 0) / allItems.length;
        const lowROAS = allItems.filter(item => parseFloat(item.roas) < avgROAS);

        insights.insights.push({
            priority: priority++,
            title: "ROAS Optimization Opportunity",
            description: `Average ROAS across your campaigns is ${avgROAS.toFixed(2)}. ${lowROAS.length} items are performing below this average.`,
            action: `Focus budget on campaigns with ROAS above ${avgROAS.toFixed(2)}. Consider pausing or optimizing low-ROAS campaigns.`,
            impact: "high",
            category: "roas"
        });
    }

    if (data.locations.top20.length > 0 && data.locations.bottom20.length > 0) {
        const topLocation = data.locations.top20[0];
        const bottomLocation = data.locations.bottom20[0];

        insights.insights.push({
            priority: priority++,
            title: "Geographic Performance Variance",
            description: `${topLocation.location} has highest spend at €${parseFloat(topLocation.cost).toFixed(2)}, while ${bottomLocation.location} has lowest at €${parseFloat(bottomLocation.cost).toFixed(2)}.`,
            action: "Analyze conversion rates by location. Scale budget in high-performing regions and reduce in underperforming ones.",
            impact: "medium",
            category: "geographic"
        });
    }

    if (data.ads.top20.length > 0) {
        const topAds = data.ads.top20.slice(0, 3);
        const totalAdSpend = topAds.reduce((sum, ad) => sum + parseFloat(ad.cost || 0), 0);

        insights.insights.push({
            priority: priority++,
            title: "Ad Creative Performance Review Needed",
            description: `Top 3 ads consume €${totalAdSpend.toFixed(2)} in total spend. Review their performance metrics.`,
            action: "Test new ad creatives against top performers. Pause underperforming ads and reallocate budget.",
            impact: "medium",
            category: "engagement"
        });
    }

    const campaignsWithEngagement = data.campaigns.top20.filter(c => c.engagementrate);
    if (campaignsWithEngagement.length > 0) {
        const avgEngagement = campaignsWithEngagement.reduce((sum, c) => sum + parseFloat(c.engagementrate || 0), 0) / campaignsWithEngagement.length;
        const lowEngagement = campaignsWithEngagement.filter(c => parseFloat(c.engagementrate) < avgEngagement);

        insights.insights.push({
            priority: priority++,
            title: "Engagement Rate Optimization",
            description: `Average engagement rate is ${avgEngagement.toFixed(2)}%. ${lowEngagement.length} campaigns are below this benchmark.`,
            action: "Improve ad copy and targeting for low-engagement campaigns. Consider A/B testing different messaging.",
            impact: "medium",
            category: "engagement"
        });
    }

    const totalSpend = data.campaigns.top20.reduce((sum, c) => sum + parseFloat(c.cost || 0), 0);
    const top5Spend = data.campaigns.top20.slice(0, 5).reduce((sum, c) => sum + parseFloat(c.cost || 0), 0);
    const concentration = (top5Spend / totalSpend) * 100;

    insights.insights.push({
        priority: priority++,
        title: "Budget Concentration Analysis",
        description: `Top 5 campaigns represent ${concentration.toFixed(1)}% of total spend (€${top5Spend.toFixed(2)} out of €${totalSpend.toFixed(2)}).`,
        action: concentration > 70 ? "High concentration detected. Consider diversifying budget across more campaigns to reduce risk." : "Budget distribution is relatively balanced. Continue monitoring performance.",
        impact: concentration > 70 ? "high" : "low",
        category: "cost-optimization"
    });

    const campaignsWithConversions = data.campaigns.top20.filter(c => c.conversions);
    if (campaignsWithConversions.length > 0) {
        const totalConversions = campaignsWithConversions.reduce((sum, c) => sum + parseFloat(c.conversions || 0), 0);

        insights.insights.push({
            priority: priority++,
            title: "Conversion Performance Review",
            description: `${campaignsWithConversions.length} campaigns generated ${totalConversions.toFixed(0)} total conversions. Top performers should be scaled.`,
            action: "Increase budget for campaigns with highest conversion rates. Analyze and replicate success factors.",
            impact: "high",
            category: "cost-optimization"
        });
    }

    while (insights.insights.length < 10) {
        insights.insights.push({
            priority: priority++,
            title: "Continue Monitoring Performance",
            description: "Regular analysis of campaign metrics helps identify trends early and optimize spending.",
            action: "Set up weekly reviews of campaign performance. Track cost, engagement, and conversion trends.",
            impact: "low",
            category: "cost-optimization"
        });
    }

    return new Response(
        JSON.stringify({
            success: true,
            data: insights,
            dataStats: {
                campaignsAnalyzed: data.campaigns.top20.length + data.campaigns.bottom20.length,
                keywordsAnalyzed: data.keywords.top20.length + data.keywords.bottom20.length,
                adsAnalyzed: data.ads.top20.length + data.ads.bottom20.length,
                locationsAnalyzed: data.locations.top20.length + data.locations.bottom20.length,
            },
        }),
        {
            headers: {
                ...corsHeaders,
                "Content-Type": "application/json",
            },
        }
    );
}