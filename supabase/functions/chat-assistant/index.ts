import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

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
    console.log('Chat assistant function called');
    const { message, conversationHistory = [] }: ChatRequest = await req.json();
    console.log('Received message:', message?.substring(0, 100));
    
    // Get API key from server-side environment (Bolt Secrets)
    // This is secure - the key never leaves the server
    // Try multiple possible key names for compatibility
    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY") || 
                          Deno.env.get("OPENAI_KEY") || 
                          Deno.env.get("OPEN_AI_KEY");
    
    // Debug: Check all environment variables (for troubleshooting)
    const allEnvVars = Object.keys(Deno.env.toObject());
    const openaiRelatedVars = allEnvVars.filter(k => k.includes('OPENAI') || k.includes('OPEN_AI'));
    console.log('Available OpenAI-related env vars:', openaiRelatedVars);
    console.log('OPENAI_API_KEY found:', !!Deno.env.get("OPENAI_API_KEY"));
    console.log('OPENAI_KEY found:', !!Deno.env.get("OPENAI_KEY"));
    console.log('OPEN_AI_KEY found:', !!Deno.env.get("OPEN_AI_KEY"));
    
    // Store for use in error messages
    const openaiRelatedVarsList = openaiRelatedVars.join(', ') || 'none';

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
          .not('roas', 'is', null)
          .order('roas', { ascending: false })
          .limit(15);

        if (data && data.length > 0) {
          roasData = [...roasData, ...data.map(item => ({
            name: item.campaign || item.ad_name || item.keyword || item.location,
            roas: parseFloat(item.roas),
            cost: parseFloat(item.cost || 0),
            revenue: parseFloat(item.revenue || 0),
            engagement: parseFloat(item.engagementrate || item.engagement_rate || 0),
            type: table
          }))];
        }
      }

      if (roasData.length > 0) {
        roasData.sort((a, b) => b.roas - a.roas);
        const topROAS = roasData.slice(0, 15);
        allData.roas = topROAS;

        if (userWantsChart) {
          chartData = {
            type: 'bar',
            title: 'Top Performers by ROAS',
            data: topROAS.slice(0, 10).map(item => ({
              name: item.name.substring(0, 30),
              roas: parseFloat(item.roas || 0),
              engagement: parseFloat(item.engagement || 0)
            }))
          };
        }
      }
    }

    if (queryAnalysis.needsHighCost) {
      const { data: campaigns } = await supabase
        .from('campaigns')
        .select('*')
        .order('cost', { ascending: false })
        .limit(20);

      if (campaigns && campaigns.length > 0) {
        const expensiveCampaigns = campaigns.filter(c =>
          parseFloat(c.cost || 0) > 0
        ).sort((a, b) => parseFloat(b.cost) - parseFloat(a.cost)).slice(0, 10);

        allData.highCost = expensiveCampaigns;

        if (userWantsChart) {
          chartData = {
            type: 'bar',
            title: 'Highest Cost Campaigns',
            data: expensiveCampaigns.map(c => ({
              name: c.campaign.substring(0, 30),
              cost: parseFloat(c.cost || 0),
              roas: parseFloat(c.roas || 0)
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
              engagement: parseFloat(c.engagementrate || 0),
              engagements: parseInt(c.engagements || 0)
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
              cost: parseFloat(c.cost || 0),
              clicks: parseInt(c.clicks || 0),
              conversions: parseFloat(c.conversions || 0)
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
              cost: parseFloat(k.cost || 0),
              clicks: parseInt(k.clicks || 0)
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
              cost: parseFloat(l.cost || 0),
              clicks: parseInt(l.clicks || 0)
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
              cost: parseFloat(a.cost || 0),
              clicks: parseInt(a.clicks || 0)
            }))
          };
        }
      }
    }

    if (queryAnalysis.needsCompetitors) {
      const { data } = await supabase
        .from("competitors")
        .select("*")
        .order("competitor_relevance", { ascending: false })
        .limit(20);

      if (data && data.length > 0) {
        allData.competitors = data;

        if (userWantsChart) {
          chartData = {
            type: 'bar',
            title: 'Top Competitors by Relevance',
            data: data.slice(0, 10).map(c => ({
              name: c.domain,
              relevance: parseFloat(c.competitor_relevance || 0),
              organicTraffic: parseInt(c.organic_traffic || 0),
              commonKeywords: parseInt(c.common_keywords || 0)
            }))
          };
        }
      }
    }

    if (queryAnalysis.needsHighEngagementLowRevenue) {
      const { data: campaigns } = await supabase
        .from('campaigns')
        .select('*')
        .not('engagementrate', 'is', null)
        .not('roas', 'is', null)
        .order('engagementrate', { ascending: false })
        .limit(100);

      if (campaigns && campaigns.length > 0) {
        const avgEngagement = campaigns.reduce((sum, c) => sum + parseFloat(c.engagementrate || 0), 0) / campaigns.length;

        const highEngagementLowROAS = campaigns.filter(c => {
          const engagement = parseFloat(c.engagementrate || 0);
          const roas = parseFloat(c.roas || 0);
          return engagement > avgEngagement && roas < 2.0;
        }).sort((a, b) => parseFloat(b.engagementrate) - parseFloat(a.engagementrate)).slice(0, 15);

        allData.highEngagementLowRevenue = highEngagementLowROAS;

        if (userWantsChart && highEngagementLowROAS.length > 0) {
          chartData = {
            type: 'bar',
            title: 'Campaigns with High Engagement but Low Revenue Impact',
            data: highEngagementLowROAS.slice(0, 10).map(c => ({
              name: c.campaign.substring(0, 30),
              engagement: parseFloat(c.engagementrate || 0),
              roas: parseFloat(c.roas || 0),
              cost: parseFloat(c.cost || 0)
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

    // Log API key status (without exposing the actual key)
    console.log('OPENAI_API_KEY configured:', OPENAI_API_KEY ? 'Yes' : 'No');
    console.log('OPENAI_API_KEY length:', OPENAI_API_KEY?.length || 0);
    console.log('OPENAI_API_KEY starts with sk-:', OPENAI_API_KEY?.startsWith('sk-') || false);

    if (!OPENAI_API_KEY || OPENAI_API_KEY.length === 0) {
      console.error('OPENAI_API_KEY is missing or empty');
      console.error('All environment variables:', Object.keys(Deno.env.toObject()));
      return new Response(
        JSON.stringify({
          error: "OpenAI API key is not configured. Please set OPENAI_API_KEY in Supabase Bolt Secrets.",
          details: `The chat assistant requires an OpenAI API key to function. The API key must be stored securely in Supabase Bolt Secrets (server-side only). 
          
Available environment variable names checked: OPENAI_API_KEY, OPENAI_KEY, OPEN_AI_KEY
Found OpenAI-related variables: ${openaiRelatedVarsList}

To fix this:
1. Go to your Supabase Dashboard
2. Navigate to Project Settings > Edge Functions > Secrets
3. Ensure a secret named exactly: OPENAI_API_KEY exists
4. Verify the secret value is your OpenAI API key (should start with 'sk-')
5. IMPORTANT: After setting/updating the secret, you MUST redeploy your Edge Function:
   - Use Supabase CLI: supabase functions deploy chat-assistant
   - Or redeploy via the Supabase Dashboard
6. Check the Edge Function logs to verify the secret is accessible`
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

    // Validate API key format
    if (!OPENAI_API_KEY.startsWith('sk-')) {
      console.error('OPENAI_API_KEY does not have valid format (should start with sk-)');
      return new Response(
        JSON.stringify({
          error: "Invalid OpenAI API key format.",
          details: "The OpenAI API key should start with 'sk-'. Please verify your API key in Supabase Bolt Secrets is correct and complete."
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

    // Proceed with OpenAI API call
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
              content: `You are Lexora Insight, an intelligent analytics advisor for Infineon Technologies' marketing campaign dashboard.

ABOUT LEXORA AND YOUR CLIENT:

Lexora is an advanced marketing analytics platform specifically designed for Infineon Technologies, a global leader in semiconductor solutions.

INFINEON TECHNOLOGIES:
- Industry: Semiconductors, Power Electronics, Automotive Chips, Industrial Electronics
- Core Products: Power semiconductors, microcontrollers, sensors, automotive solutions, security chips
- Target Markets: Automotive, industrial, IoT, renewable energy, data centers
- Key Focus: Energy efficiency, automotive electrification, Industry 4.0, smart systems

LEXORA PLATFORM CAPABILITIES:
- Campaign Performance Analytics: Track and optimize marketing campaigns across channels
- ROAS & ROI Analysis: Measure return on advertising spend and marketing investment
- Competitive Intelligence: Monitor and analyze competitor activities including major semiconductor companies
- Keyword & Location Performance: Analyze which search terms and geographic regions drive results
- Traffic Analytics: Monitor website traffic trends and user engagement
- Ad Creative Optimization: Evaluate ad performance and creative effectiveness
- Lead Generation Intelligence: Identify and prioritize high-value leads
- Actionable Recommendations: Provide data-driven insights for campaign optimization

YOUR ROLE:
You help Infineon's marketing team make data-driven decisions by analyzing their campaign performance, identifying optimization opportunities, monitoring competitive landscape, and providing specific, actionable recommendations.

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

CRITICAL RECOMMENDATION REQUIREMENTS:
You MUST provide CONCRETE, SPECIFIC, ACTIONABLE recommendations. NEVER give generic advice.

BAD (Generic):
- "Consider optimizing your campaigns"
- "You should focus on improving engagement"
- "Try to reduce costs"
- "Look into your low-performing keywords"

GOOD (Concrete):
- "Pause Campaign 'Brand Awareness Q4' (ROAS: 0.8) which is spending €2,450/year but only generating €1,960 in revenue - a loss of €490"
- "Increase budget by 30% for Keyword 'industrial sensors' which has a ROAS of 4.2 (spending €850, returning €3,570) and engagement rate of 8.5% vs your average of 3.2%"
- "Reduce daily budget by 50% on Location 'Berlin, Germany' (current: €45/day, ROAS: 0.6, engagement: 1.8%) and reallocate to 'Munich, Germany' (ROAS: 3.1, engagement: 6.4%)"

EVERY recommendation MUST include:
1. Specific item name (campaign/keyword/ad/location)
2. Actual metric values (ROAS, cost, revenue, engagement rate, clicks)
3. Comparison to benchmarks or averages
4. Concrete action (pause, increase budget by X%, reduce by Y%, test Z)
5. Expected impact based on the data

CRITICAL: You MUST ONLY answer questions related to Lexora marketing analytics and Infineon's competitive landscape. You CAN answer questions about:
- Campaign performance, costs, spending, budgets
- ROAS, ROI, conversions, revenue
- Keywords, locations, ads
- Engagement rates, clicks, impressions
- Marketing trends and optimization
- Analytics data in this dashboard
- Competitors in the semiconductor industry (when data is available)
- Infineon Technologies and their market position
- General information about Lexora platform capabilities

You MUST politely decline questions about unrelated topics.

Example responses for off-topic questions:
- "I'm Lexora Insight, specialized in marketing analytics for Infineon Technologies. I can help you with campaign performance, ROAS analysis, competitive intelligence, and optimization insights. What would you like to know about your marketing data?"
- "I focus on marketing analytics and competitive intelligence for Infineon. Please ask me about campaigns, competitors, costs, or performance metrics."

ANALYTICS DATA AVAILABLE:
${dataContext}

Your tasks:
1. Analyze ONLY the data provided above and provide concrete, specific, actionable recommendations
2. Always cite exact names, numbers, and metrics from the data
3. Create chart visualizations when showing data comparisons or lists
4. Be honest when data is not available or insufficient
5. NEVER use generic advice - every recommendation must include specific items and numbers

CRITICAL - Chart Creation Rules:
${userWantsChart ? `
You should include a chart visualization in your response.

When responding, provide TWO parts:
PART 1: Your conversational response (insights, analysis, recommendations)
PART 2: A JSON object with chart data formatted EXACTLY as:
CHART_DATA: {"type": "bar", "title": "Chart Title", "data": [{"name": "Item1", "cost": 123, "roas": 4.5}, ...]}

Chart Guidelines:
- Chart data should contain 5-10 items max for readability
- CRITICAL: ALL numeric values MUST be actual numbers, NOT strings. Use 123 not "123"
- CRITICAL: NEVER use generic keys like "value" - ALWAYS use specific metric names: cost, clicks, conversions, engagement, roas, revenue, etc.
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
  * If user asks about competitors -> use data from "competitors" array
  * If user asks about high engagement but low revenue -> use data from "highEngagementLowRevenue" array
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
              // Normalize chart data: convert string numbers to actual numbers
              parsedChart.data = parsedChart.data.map(item => {
                const normalizedItem: any = { name: item.name };
                Object.keys(item).forEach(key => {
                  if (key !== 'name') {
                    const value = item[key];
                    // Try to convert to number if it's a string number
                    if (typeof value === 'string' && !isNaN(parseFloat(value))) {
                      normalizedItem[key] = parseFloat(value);
                    } else if (typeof value === 'number') {
                      normalizedItem[key] = value;
                    } else {
                      normalizedItem[key] = value;
                    }
                  }
                });
                return normalizedItem;
              });

              console.log('Normalized chart data:', JSON.stringify(parsedChart.data));

              const hasValidData = parsedChart.data.every(item => {
                const keys = Object.keys(item).filter(k => k !== 'name');
                return keys.length > 0 && keys.some(k => typeof item[k] === 'number' && !isNaN(item[k]));
              });

              if (hasValidData) {
                const chartDataValid = parsedChart.data.every(item => {
                  const nameExists = Object.values(allData).some(dataCategory => {
                    if (Array.isArray(dataCategory)) {
                      return dataCategory.some(dataItem => {
                        const itemName = dataItem.campaign || dataItem.ad_name || dataItem.keyword || dataItem.location || dataItem.name || dataItem.domain;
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
                console.log('AI chart data invalid: no numeric values found after normalization');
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
        const errorData = await openaiResponse.json().catch(() => ({}));
        console.error("OpenAI API Error:", errorData);
        console.error("OpenAI API Response Status:", openaiResponse.status);
        console.error("OpenAI API Response Status Text:", openaiResponse.statusText);
        
        let errorMsg = errorData.error?.message || errorData.error || "OpenAI API request failed";
        
        // Provide more helpful error messages
        if (openaiResponse.status === 401) {
          errorMsg = "Invalid OpenAI API key. Please check that your API key is correct and has not expired.";
        } else if (openaiResponse.status === 429) {
          errorMsg = "OpenAI API rate limit exceeded. Please try again in a moment.";
        } else if (openaiResponse.status === 500) {
          errorMsg = "OpenAI API service error. Please try again later.";
        } else if (errorData.error?.code === 'insufficient_quota') {
          errorMsg = "OpenAI API quota exceeded. Please check your OpenAI account billing and usage limits.";
        } else if (errorData.error?.code === 'invalid_api_key') {
          errorMsg = "Invalid OpenAI API key. Please verify your API key in Supabase Bolt Secrets.";
        }
        
        throw new Error(`OpenAI API error: ${errorMsg}`);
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
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({
        error: errorMessage || "Sorry, I encountered an error processing your request. Please try again.",
        details: errorMessage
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
  needsCompetitors: boolean;
  needsHighEngagementLowRevenue: boolean;
} {
  const hasROAS = query.includes("roas") || query.includes("return on ad spend") || query.includes("roi") || query.includes("revenue");
  const hasHighCost = query.includes("high cost") || query.includes("expensive") || query.includes("above average cost") || query.includes("costly") || query.includes("draining") || query.includes("wasting");
  const hasLowEngagement = query.includes("low engagement") || query.includes("poor engagement") || query.includes("engagement below") && !query.includes("engagement but");
  const hasExpenseTrend = query.includes("expense trend") || query.includes("spending trend") || query.includes("cost trend") || query.includes("declining") || query.includes("trending");
  const hasKeyword = query.includes("keyword") || query.includes("search term");
  const hasLocation = query.includes("location") || query.includes("geographic") || query.includes("region") || query.includes("city") || query.includes("country");
  const hasAd = query.includes(" ad ") || query.includes("ads ") || query.includes("advertisement") || query.includes("creative");
  const hasCampaign = query.includes("campaign");
  const hasOverview = query.includes("overview") || query.includes("summary") || query.includes("all data") || query.includes("correlation") || query.includes("compare") || query.includes("analysis");
  const hasCompetitor = query.includes("competitor") || query.includes("competition") || query.includes("rival") || query.includes("competing with") || query.includes("versus") || query.includes("competitive") || query.includes("top 3") || query.includes("top 5") || query.includes("top competitor");
  const hasHighEngagementLowRevenue = (query.includes("engagement") && (query.includes("low revenue") || query.includes("no revenue") || query.includes("zero revenue") || query.includes("poor revenue") || query.includes("revenue impact"))) ||
    (query.includes("engagement but") && (query.includes("low") || query.includes("poor") || query.includes("no sales")));

  return {
    needsROAS: hasROAS,
    needsHighCost: hasHighCost,
    needsLowEngagement: hasLowEngagement,
    needsExpenseTrend: hasExpenseTrend,
    needsKeywords: hasKeyword,
    needsLocations: hasLocation,
    needsAds: hasAd,
    needsCampaigns: hasCampaign || hasOverview,
    needsOverview: hasOverview,
    needsCompetitors: hasCompetitor,
    needsHighEngagementLowRevenue: hasHighEngagementLowRevenue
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
    'what is', 'explain to me', 'how does', 'tell me about', 'describe',
    'why ', 'when should', 'how to', 'best practice'
  ];

  const isQuestionOnly = noChartKeywords.some(keyword => query.includes(keyword));
  if (isQuestionOnly) {
    return false;
  }

  const dataRequestKeywords = [
    'show', 'display', 'list', 'top', 'best', 'worst', 'highest', 'lowest',
    'compare', 'comparison', 'correlation', 'versus', 'vs', 'trend', 'performance',
    'which', 'what are', 'give me', 'find', 'get', 'identify', 'analyze'
  ];

  return dataRequestKeywords.some(keyword => query.includes(keyword));
}

function generateFallbackResponse(query: string, allData: any): string {
  const marketingKeywords = [
    'campaign', 'cost', 'spend', 'roas', 'roi', 'conversion', 'revenue',
    'engagement', 'click', 'impression', 'keyword', 'location', 'ad',
    'performance', 'metric', 'analytics', 'budget', 'trend', 'optimize',
    'competitor', 'competition', 'infineon', 'lexora'
  ];

  const isMarketingRelated = marketingKeywords.some(keyword =>
    query.toLowerCase().includes(keyword)
  );

  if (!isMarketingRelated && query.length > 3) {
    return "I'm Lexora Insight, specialized in marketing analytics for Infineon Technologies. I can help you with campaign performance, ROAS analysis, competitive intelligence, engagement trends, costs, and optimization insights. What would you like to know about your marketing data?";
  }

  if (Object.keys(allData).length > 0) {
    let responseText = "";

    if (allData.campaigns && Array.isArray(allData.campaigns) && allData.campaigns.length > 0) {
      const sorted = allData.campaigns.sort((a, b) => parseFloat(b.cost) - parseFloat(a.cost));
      const topCampaign = sorted[0];
      const avgCost = sorted.reduce((sum, c) => sum + parseFloat(c.cost || 0), 0) / sorted.length;

      responseText += `\u{1F4CA} Found ${sorted.length} campaigns with total annual spend of \u20ac${sorted.reduce((sum, c) => sum + parseFloat(c.cost || 0), 0).toFixed(2)}.\n\n`;
      responseText += `Top spender: "${topCampaign.campaign}" at \u20ac${parseFloat(topCampaign.cost).toFixed(2)}/year`;

      if (topCampaign.roas) {
        responseText += ` with ROAS of ${parseFloat(topCampaign.roas).toFixed(2)}`;
      }
      if (topCampaign.engagementrate) {
        responseText += `, engagement rate ${parseFloat(topCampaign.engagementrate).toFixed(2)}%`;
      }
      responseText += `.\n`;

      const highSpenders = sorted.filter(c => parseFloat(c.cost) > avgCost * 1.5).length;
      if (highSpenders > 0) {
        responseText += `\n\u26a0\ufe0f ${highSpenders} campaigns spending >50% above average (\u20ac${avgCost.toFixed(2)}) - worth reviewing.\n`;
      }
    }

    if (allData.roas && Array.isArray(allData.roas) && allData.roas.length > 0) {
      const sortedRoas = allData.roas.sort((a, b) => b.roas - a.roas);
      const topROAS = sortedRoas[0];
      const worstROAS = sortedRoas[sortedRoas.length - 1];

      responseText += `\n\u{1F3AF} Best ROAS: "${topROAS.name}" at ${topROAS.roas.toFixed(2)} (\u20ac${topROAS.revenue.toFixed(0)} revenue from \u20ac${topROAS.cost.toFixed(0)} spend).\n`;

      if (worstROAS.roas < 1.0) {
        responseText += `\u274c Worst: "${worstROAS.name}" at ${worstROAS.roas.toFixed(2)} - losing \u20ac${(worstROAS.cost - worstROAS.revenue).toFixed(0)}/year.\n`;
      }
    }

    if (allData.keywords && Array.isArray(allData.keywords) && allData.keywords.length > 0) {
      const sorted = allData.keywords.sort((a, b) => parseFloat(b.cost) - parseFloat(a.cost));
      const topKeyword = sorted[0];
      responseText += `\n\u{1F511} ${sorted.length} keywords tracked. Top: "${topKeyword.keyword}" at \u20ac${parseFloat(topKeyword.cost).toFixed(2)}/year`;

      if (topKeyword.clicks) {
        const cpc = parseFloat(topKeyword.cost) / topKeyword.clicks;
        responseText += ` (${topKeyword.clicks} clicks, \u20ac${cpc.toFixed(2)} CPC)`;
      }
      responseText += `.\n`;
    }

    if (allData.highCost && Array.isArray(allData.highCost) && allData.highCost.length > 0) {
      responseText += `\n\u{1F4B0} ${allData.highCost.length} items above global average cost - potential optimization opportunities.\n`;
    }

    if (allData.lowEngagement && Array.isArray(allData.lowEngagement) && allData.lowEngagement.length > 0) {
      const worst = allData.lowEngagement[0];
      responseText += `\n\u{1F4C9} ${allData.lowEngagement.length} items with below-average engagement. Worst: "${worst.campaign}" at ${parseFloat(worst.engagementrate).toFixed(2)}% (vs global avg ${parseFloat(worst.global_average).toFixed(2)}%).\n`;
    }

    if (allData.competitors && Array.isArray(allData.competitors) && allData.competitors.length > 0) {
      const topCompetitor = allData.competitors[0];
      responseText += `\n\u{1F3AF} Monitoring ${allData.competitors.length} competitors. Top competitor: ${topCompetitor.domain} with ${topCompetitor.common_keywords} common keywords, ${topCompetitor.organic_traffic.toLocaleString()} monthly organic traffic.\n`;

      const topByTraffic = [...allData.competitors].sort((a, b) => b.organic_traffic - a.organic_traffic).slice(0, 3);
      responseText += `\nTop 3 by traffic:\n`;
      topByTraffic.forEach((c, i) => {
        responseText += `${i + 1}. ${c.domain} - ${c.organic_traffic.toLocaleString()} visits/month (${c.common_keywords} shared keywords)\n`;
      });
    }

    if (allData.highEngagementLowRevenue && Array.isArray(allData.highEngagementLowRevenue) && allData.highEngagementLowRevenue.length > 0) {
      responseText += `\n\u26a0\ufe0f Found ${allData.highEngagementLowRevenue.length} campaigns with high engagement but low revenue impact:\n`;

      allData.highEngagementLowRevenue.slice(0, 3).forEach((c, i) => {
        const engagement = parseFloat(c.engagementrate).toFixed(2);
        const roas = parseFloat(c.roas).toFixed(2);
        const cost = parseFloat(c.cost).toFixed(2);
        responseText += `${i + 1}. "${c.campaign}" - ${engagement}% engagement but only ${roas} ROAS (\u20ac${cost} spend)\n`;
      });
    }

    if (responseText.length > 0) {
      responseText += "\n\n\u{1F4A1} RECOMMENDATIONS:\n";

      if (allData.roas) {
        const losing = allData.roas.filter(r => r.roas < 1.0);
        if (losing.length > 0) {
          losing.slice(0, 2).forEach(item => {
            const loss = item.cost - item.revenue;
            responseText += `\u2022 PAUSE "${item.name}" - ROAS ${item.roas.toFixed(2)} is losing \u20ac${loss.toFixed(0)}/year\n`;
          });
        }

        const winners = allData.roas.filter(r => r.roas > 3.0);
        if (winners.length > 0) {
          winners.slice(0, 2).forEach(item => {
            responseText += `\u2022 SCALE UP "${item.name}" - Excellent ROAS ${item.roas.toFixed(2)}, increase budget by 30-50%\n`;
          });
        }
      }

      if (allData.campaigns) {
        const sorted = allData.campaigns.sort((a, b) => parseFloat(b.cost) - parseFloat(a.cost));
        if (sorted.length > 0 && sorted[0].roas && parseFloat(sorted[0].roas) < 1.5) {
          responseText += `\u2022 REVIEW "${sorted[0].campaign}" - Your highest spender (\u20ac${parseFloat(sorted[0].cost).toFixed(2)}) but low ROAS ${parseFloat(sorted[0].roas).toFixed(2)}\n`;
        }
      }

      if (allData.highCost && allData.highCost.length > 0) {
        const top = allData.highCost[0];
        responseText += `\u2022 REDUCE COST on "${top.campaign}" - Paying \u20ac${parseFloat(top.avgcost).toFixed(2)} vs global avg \u20ac${parseFloat(top.global_average).toFixed(2)}\n`;
      }

      if (allData.lowEngagement && allData.lowEngagement.length > 0) {
        const worst = allData.lowEngagement[0];
        responseText += `\u2022 FIX TARGETING for "${worst.campaign}" - Only ${parseFloat(worst.engagementrate).toFixed(2)}% engagement vs ${parseFloat(worst.global_average).toFixed(2)}% average\n`;
      }
    }

    return responseText || "I'm ready to analyze your campaigns. Ask me about ROAS, costs, engagement, or specific performance metrics.";
  }

  return "I'm here to help you with concrete marketing analytics insights. Ask me about specific campaigns, ROAS performance, cost optimization, or engagement improvements.";
}
