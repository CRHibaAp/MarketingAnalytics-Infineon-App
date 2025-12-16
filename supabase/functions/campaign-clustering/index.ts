import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface Cluster {
    name: string;
    description: string;
    campaigns: Array<{
        name: string;
        cost: number;
        roas: number | null;
        engagementRate: number;
        avgCost: number;
    }>;
    characteristics: string[];
    recommendation: string;
}

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response(null, {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        const body = await req.json().catch(() => ({}));
        let campaignData: any[];

        if (body.campaigns && Array.isArray(body.campaigns) && body.campaigns.length > 0) {
            campaignData = body.campaigns.map((c: any) => ({
                name: c.campaign,
                cost: parseFloat(c.cost) || 0,
                avgCost: parseFloat(c.avgCost) || 0,
                roas: c.roas ? parseFloat(c.roas) : null,
                revenue: parseFloat(c.revenue) || 0,
                engagementRate: parseFloat(c.engagementRate) || 0,
                conversions: parseFloat(c.conversions) || 0,
                clicks: parseInt(c.clicks) || 0,
                ctr: parseFloat(c.ctr) || 0,
            }));
        } else {
            const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
            const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
            const supabase = createClient(supabaseUrl, supabaseKey);

            const { data: campaigns, error } = await supabase
                .from('campaigns')
                .select('*')
                .order('cost', { ascending: false });

            if (error) {
                throw error;
            }

            if (!campaigns || campaigns.length === 0) {
                return new Response(
                    JSON.stringify({ error: "No campaign data found" }),
                    {
                        status: 404,
                        headers: {
                            ...corsHeaders,
                            "Content-Type": "application/json",
                        },
                    }
                );
            }

            campaignData = campaigns.map(c => ({
                name: c.campaign,
                cost: parseFloat(c.cost) || 0,
                avgCost: parseFloat(c.avgcost) || 0,
                roas: c.roas ? parseFloat(c.roas) : null,
                revenue: parseFloat(c.revenue) || 0,
                engagementRate: parseFloat(c.engagementrate) || 0,
                conversions: parseFloat(c.conversions) || 0,
                clicks: parseInt(c.clicks) || 0,
                ctr: parseFloat(c.ctr) || 0,
                globalAvgCost: c.global_avg_cost,
                globalAvgEngagement: c.global_avg_engagement,
            }));
        }

        if (!campaignData || campaignData.length === 0) {
            return new Response(
                JSON.stringify({ error: "No campaign data found" }),
                {
                    status: 404,
                    headers: {
                        ...corsHeaders,
                        "Content-Type": "application/json",
                    },
                }
            );
        }

        let clusters: Cluster[] = [];

        if (OPENAI_API_KEY && OPENAI_API_KEY.length > 0) {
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
                            content: `You are an expert marketing analyst specializing in campaign clustering and segmentation.

Your task is to analyze campaign data and group them into 4-6 meaningful clusters based on performance characteristics.

Consider these dimensions for clustering:
1. Spend Level (high/medium/low cost)
2. Performance (ROAS, conversion rate)
3. Efficiency (cost per click, engagement rate)
4. Trends (above/below global averages)

For each cluster, provide:
1. A clear, descriptive name (e.g., "High Spend, High ROAS Winners")
2. A brief description of what defines this cluster
3. The list of campaigns that belong to this cluster
4. Key characteristics (3-5 bullet points)
5. A specific recommendation for this cluster

Respond ONLY with valid JSON in this exact format:
{
  "clusters": [
    {
      "name": "Cluster Name",
      "description": "What defines this cluster",
      "campaignNames": ["Campaign 1", "Campaign 2"],
      "characteristics": ["Characteristic 1", "Characteristic 2"],
      "recommendation": "Specific action recommendation"
    }
  ]
}`
                        },
                        {
                            role: "user",
                            content: `Analyze and cluster these ${campaignData.length} campaigns:\n\n${JSON.stringify(campaignData, null, 2)}`
                        }
                    ],
                    temperature: 0.7,
                    max_tokens: 2000,
                }),
            });

            if (openaiResponse.ok) {
                const openaiData = await openaiResponse.json();
                const responseText = openaiData.choices[0].message.content;

                try {
                    const parsed = JSON.parse(responseText);

                    clusters = parsed.clusters.map((cluster: any) => {
                        const clusterCampaigns = campaignData
                            .filter(c => cluster.campaignNames.includes(c.name))
                            .map(c => ({
                                name: c.name,
                                cost: c.cost,
                                roas: c.roas,
                                engagementRate: c.engagementRate,
                                avgCost: c.avgCost,
                            }));

                        return {
                            name: cluster.name,
                            description: cluster.description,
                            campaigns: clusterCampaigns,
                            characteristics: cluster.characteristics,
                            recommendation: cluster.recommendation,
                        };
                    });
                } catch (parseError) {
                    console.error("Failed to parse OpenAI response:", parseError);
                    clusters = performSimpleClustering(campaignData);
                }
            } else {
                console.error("OpenAI API error:", await openaiResponse.text());
                clusters = performSimpleClustering(campaignData);
            }
        } else {
            clusters = performSimpleClustering(campaignData);
        }

        return new Response(
            JSON.stringify({ clusters }),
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
                error: "Failed to perform clustering",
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

function performSimpleClustering(campaignData: any[]): Cluster[] {
    const clusters: Cluster[] = [];

    const costs = campaignData.map(c => c.cost).sort((a, b) => a - b);
    const roasValues = campaignData.filter(c => c.roas !== null).map(c => c.roas).sort((a, b) => a - b);
    const engagementRates = campaignData.map(c => c.engagementRate).sort((a, b) => a - b);

    const medianCost = costs[Math.floor(costs.length / 2)];
    const medianROAS = roasValues.length > 0 ? roasValues[Math.floor(roasValues.length / 2)] : 1;
    const medianEngagement = engagementRates[Math.floor(engagementRates.length / 2)];

    const highSpendHighROAS = campaignData.filter(c =>
        c.cost > medianCost && c.roas !== null && c.roas > medianROAS
    );
    if (highSpendHighROAS.length > 0) {
        clusters.push({
            name: "High Spend, High ROAS Winners",
            description: "Top-performing campaigns with significant investment and strong returns",
            campaigns: highSpendHighROAS.map(c => ({
                name: c.name,
                cost: c.cost,
                roas: c.roas,
                engagementRate: c.engagementRate,
                avgCost: c.avgCost,
            })),
            characteristics: [
                "Above median spend levels",
                "Strong ROAS performance",
                "Proven revenue generators",
                "Scale-ready campaigns"
            ],
            recommendation: "Maintain or increase investment in these campaigns. They're delivering strong returns and can likely handle increased budget."
        });
    }

    const highSpendLowROAS = campaignData.filter(c =>
        c.cost > medianCost && (c.roas === null || c.roas <= medianROAS)
    );
    if (highSpendLowROAS.length > 0) {
        clusters.push({
            name: "High Spend, Needs Optimization",
            description: "Campaigns with significant investment but underperforming returns",
            campaigns: highSpendLowROAS.map(c => ({
                name: c.name,
                cost: c.cost,
                roas: c.roas,
                engagementRate: c.engagementRate,
                avgCost: c.avgCost,
            })),
            characteristics: [
                "High budget allocation",
                "Below median ROAS",
                "Potential efficiency issues",
                "Requires immediate attention"
            ],
            recommendation: "Review targeting, creative, and bidding strategies. Consider reducing spend until ROAS improves or pause underperformers."
        });
    }

    const lowSpendHighEngagement = campaignData.filter(c =>
        c.cost <= medianCost && c.engagementRate > medianEngagement
    );
    if (lowSpendHighEngagement.length > 0) {
        clusters.push({
            name: "Efficient Performers",
            description: "Cost-effective campaigns with strong engagement potential",
            campaigns: lowSpendHighEngagement.map(c => ({
                name: c.name,
                cost: c.cost,
                roas: c.roas,
                engagementRate: c.engagementRate,
                avgCost: c.avgCost,
            })),
            characteristics: [
                "Lower spend levels",
                "High engagement rates",
                "Cost-efficient performance",
                "Growth opportunities"
            ],
            recommendation: "Test increased budgets on these campaigns. Their high engagement suggests they could scale effectively with more investment."
        });
    }

    const lowSpendLowEngagement = campaignData.filter(c =>
        c.cost <= medianCost && c.engagementRate <= medianEngagement
    );
    if (lowSpendLowEngagement.length > 0) {
        clusters.push({
            name: "Low Priority / Testing Phase",
            description: "Smaller campaigns with limited engagement",
            campaigns: lowSpendLowEngagement.map(c => ({
                name: c.name,
                cost: c.cost,
                roas: c.roas,
                engagementRate: c.engagementRate,
                avgCost: c.avgCost,
            })),
            characteristics: [
                "Minimal budget allocation",
                "Below median engagement",
                "Early stage or testing",
                "Not yet proven"
            ],
            recommendation: "Evaluate whether these campaigns have potential. Consider pausing non-performers and reallocating budget to proven winners."
        });
    }

    return clusters;
}
