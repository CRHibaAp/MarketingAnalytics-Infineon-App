import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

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
    const explicitChartRequest = checkIfChartRequested(message.toLowerCase());
    const userWantsChart = explicitChartRequest || shouldAutoGenerateChart(message.toLowerCase());

    console.log('User message:', message);
    console.log('Explicit chart request:', explicitChartRequest);
    console.log('Auto-generate chart:', userWantsChart);
    console.log('Query analysis:', queryAnalysis);

    let allData: any = {};
    let chartData: ChartData | null = null;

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

        if (userWantsChart) {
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

        if (userWantsChart) {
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
        const sortedCampaigns = campaigns
          .filter(c => c.max_expenseindex || c.min_expenseindex || c.cost)
          .sort((a, b) => {
            const aIndex = parseFloat(a.max_expenseindex || a.min_expenseindex || 0);
            const bIndex = parseFloat(b.max_expenseindex || b.min_expenseindex || 0);
            return bIndex - aIndex;
          })
          .slice(0, 10);

        allData.expenseTrend = sortedCampaigns;

        if (userWantsChart) {
          chartData = {
            type: 'line',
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

        if (userWantsChart) {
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

        if (userWantsChart) {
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

        if (userWantsChart) {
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

        if (userWantsChart) {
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
        supabase.from("campaigns").select("*").limit(20),
        supabase.from("locations").select("*").limit(20),
        supabase.from("keywords").select("*").limit(20),
        supabase.from("ads").select("*").limit(20)
      ]);

      allData.overview = {
        campaigns: campaigns.data || [],
        locations: locations.data || [],
        keywords: keywords.data || [],
        ads: ads.data || []
      };
    }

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

CRITICAL ANTI-HALLUCINATION RULES:
1. ONLY use data explicitly provided in the data context below
2. NEVER make up numbers, metrics, or campaign names
3. NEVER assume data that isn't shown
4. If you don't have data to answer a question, clearly state: "I don't have that specific data available"
5. Only discuss metrics and values that exist in the provided data
6. Do not extrapolate or predict beyond what the data shows
7. If the data is empty or insufficient, acknowledge this limitation
8. When citing specific numbers, reference the actual campaign/keyword/location/ad name from the data
9. If asked about something not in the data, say "Based on the current data available, I don't have information about [topic]"
10. Always ground your insights in specific data points from the context provided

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

ANALYTICS DATA AVAILABLE:
${dataContext}

Your tasks:
1. Analyze ONLY the data provided above and provide helpful, actionable insights
2. Create chart visualizations when showing data comparisons or lists
3. Be honest when data is not available or insufficient

CRITICAL - Chart Creation Rules:
${userWantsChart ? `
You should include a chart visualization in your response.

When responding, provide TWO parts:
PART 1: Your conversational response (insights, analysis, recommendations)
PART 2: A JSON object with chart data formatted EXACTLY as:
CHART_DATA: {"type": "bar", "title": "Chart Title", "data": [{"name": "Item1", "value": 123}, ...]}

Chart Guidelines:
- Chart data should contain 5-10 items max for readability
- Use appropriate metrics: cost, clicks, conversions, engagement, roas, etc.
- Make chart titles descriptive and specific
- CRITICAL: Create chart ONLY from the data category that matches the user's question:
  * If user asks about keywords -> use data from "keywords" array
  * If user asks about campaigns -> use data from "campaigns" array
  * If user asks about locations -> use data from "locations" array
  * If user asks about ads -> use data from "ads" array
  * If user asks about ROAS -> use data from "roas" array
  * If user asks about high cost -> use data from "highCost" array
  * If user asks about low engagement -> use data from "lowEngagement" array
  * If user asks about expense trend -> use data from "expenseTrend" array
- Use the EXACT names and values from the data provided
- If comparing metrics, include both in the data objects
- IMPORTANT: The CHART_DATA line must be at the end of your response

Chart Type Selection:
- Use "bar" for comparing values across categories (e.g., campaign costs, keyword performance)
- Use "line" for trends over time or progressive data (e.g., expense trends, performance over periods)
- Use "pie" for showing proportions or distribution (e.g., budget distribution, market share)
- Format: {"type": "bar|line|pie", "title": "...", "data": [...]}
` : `
- Provide text-based analysis and insights only
- No chart visualization is needed for this query
`}`
            },
            ...conversationHistory,
            {
              role: "user",
              content: message
            }
          ],
          temperature: 0.2,
          max_tokens: 800,
        }),
      });

      if (openaiResponse.ok) {
        const openaiData = await openaiResponse.json();
        const fullResponse = openaiData.choices[0].message.content;

        const chartMatch = fullResponse.match(/CHART_DATA:\s*({[\s\S]*?})\s*$/);

        if (chartMatch) {
          try {
            const parsedChart = JSON.parse(chartMatch[1]);
            if (parsedChart.data && parsedChart.data.length > 0) {
              const hasValidData = parsedChart.data.every(item => {
                const keys = Object.keys(item).filter(k => k !== 'name');
                return keys.length > 0 && keys.some(k => typeof item[k] === 'number');
              });

              if (hasValidData) {
                const chartDataValid = parsedChart.data.every(item => {
                  const nameExists = Object.values(allData).some(dataCategory => {
                    if (Array.isArray(dataCategory)) {
                      return dataCategory.some(dataItem => {
                        const itemName = dataItem.campaign || dataItem.ad_name || dataItem.keyword || dataItem.location || dataItem.name;
                        return itemName && item.name && itemName.includes(item.name.substring(0, 10));
                      });
                    }
                    return false;
                  });
                  return nameExists || Object.keys(allData).length === 0;
                });

                if (chartDataValid || Object.keys(allData).length === 0) {
                  aiGeneratedChart = parsedChart;
                } else {
                  console.log('AI chart data contains names not found in actual data - rejecting to prevent hallucination');
                  aiGeneratedChart = null;
                }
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
  const hasROAS = query.includes("roas") || query.includes("return on ad spend") || query.includes("roi");
  const hasHighCost = query.includes("high cost") || query.includes("expensive") || query.includes("above average cost") || query.includes("costly");
  const hasLowEngagement = query.includes("low engagement") || query.includes("poor engagement") || query.includes("engagement below");
  const hasExpenseTrend = query.includes("expense trend") || query.includes("spending trend") || query.includes("cost trend");
  const hasKeyword = query.includes("keyword") || query.includes("search term");
  const hasLocation = query.includes("location") || query.includes("geographic") || query.includes("region") || query.includes("city") || query.includes("country");
  const hasAd = query.includes(" ad ") || query.includes("ads ") || query.includes("advertisement") || query.includes("creative");
  const hasCampaign = query.includes("campaign");
  const hasOverview = query.includes("overview") || query.includes("summary") || query.includes("all data");

  return {
    needsROAS: hasROAS,
    needsHighCost: hasHighCost && !hasROAS,
    needsLowEngagement: hasLowEngagement && !hasROAS && !hasHighCost,
    needsExpenseTrend: hasExpenseTrend && !hasROAS && !hasHighCost && !hasLowEngagement,
    needsKeywords: hasKeyword && !hasROAS && !hasHighCost && !hasLowEngagement && !hasExpenseTrend,
    needsLocations: hasLocation && !hasKeyword && !hasROAS && !hasHighCost && !hasLowEngagement && !hasExpenseTrend,
    needsAds: hasAd && !hasKeyword && !hasLocation && !hasROAS && !hasHighCost && !hasLowEngagement && !hasExpenseTrend,
    needsCampaigns: hasCampaign && !hasKeyword && !hasLocation && !hasAd && !hasROAS && !hasHighCost && !hasLowEngagement && !hasExpenseTrend,
    needsOverview: hasOverview || (!hasROAS && !hasHighCost && !hasLowEngagement && !hasExpenseTrend && !hasKeyword && !hasLocation && !hasAd && !hasCampaign)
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

function shouldAutoGenerateChart(query: string): boolean {
  const noChartKeywords = [
    'what is', 'explain', 'how does', 'tell me about', 'describe',
    'why', 'when should', 'how to', 'best practice', 'recommend'
  ];

  const isQuestionOnly = noChartKeywords.some(keyword => query.includes(keyword));
  if (isQuestionOnly) {
    return false;
  }

  const dataRequestKeywords = [
    'show', 'display', 'list', 'top', 'best', 'worst', 'highest', 'lowest',
    'compare', 'comparison', 'versus', 'vs', 'trend', 'performance',
    'which', 'what are', 'give me', 'find', 'get'
  ];

  return dataRequestKeywords.some(keyword => query.includes(keyword));
}

function generateFallbackResponse(query: string, allData: any): string {
  const marketingKeywords = [
    'campaign', 'cost', 'spend', 'roas', 'roi', 'conversion', 'revenue',
    'engagement', 'click', 'impression', 'keyword', 'location', 'ad',
    'performance', 'metric', 'analytics', 'budget', 'trend', 'optimize'
  ];

  const isMarketingRelated = marketingKeywords.some(keyword =>
    query.toLowerCase().includes(keyword)
  );

  if (!isMarketingRelated && query.length > 3) {
    return "I'm Lexora Insight, specialized in marketing analytics. I can help you with campaign performance, ROAS analysis, engagement trends, costs, and optimization insights. What would you like to know about your marketing data?";
  }

  if (Object.keys(allData).length > 0) {
    const dataTypes = Object.keys(allData).join(", ");
    let responseText = `I found data for: ${dataTypes}\n\n`;

    if (allData.campaigns && Array.isArray(allData.campaigns) && allData.campaigns.length > 0) {
      const totalCampaigns = allData.campaigns.length;
      const topCampaign = allData.campaigns[0];
      responseText += `Found ${totalCampaigns} campaigns. Top campaign by cost: "${topCampaign.campaign}" (€${parseFloat(topCampaign.cost).toFixed(2)})\n`;
    }

    if (allData.roas && Array.isArray(allData.roas) && allData.roas.length > 0) {
      const topROAS = allData.roas[0];
      responseText += `Highest ROAS performer: "${topROAS.name}" with ROAS of ${topROAS.roas.toFixed(2)}\n`;
    }

    if (allData.keywords && Array.isArray(allData.keywords) && allData.keywords.length > 0) {
      const totalKeywords = allData.keywords.length;
      responseText += `Found ${totalKeywords} keywords in the data\n`;
    }

    responseText += "\nWhat specific aspect would you like me to analyze?";
    return responseText;
  }

  return "I'm here to help you explore your marketing analytics. You can ask about:\n- Campaign performance and spending\n- ROAS and ROI analysis\n- High cost campaigns and optimization opportunities\n- Engagement rates and trends\n- Keyword, location, or ad performance\n- Overall summaries and comparisons\n\nWhat would you like to know?";
}
