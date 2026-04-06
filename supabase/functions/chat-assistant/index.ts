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
    // Charts disabled - always set to false
    const explicitChartRequest = false;
    const userWantsChart = false;

    console.log('User message:', message);
    console.log('Explicit chart request:', explicitChartRequest);
    console.log('Auto-generate chart:', userWantsChart);
    console.log('Query analysis:', JSON.stringify(queryAnalysis));
    console.log('Primary category:', queryAnalysis.primaryCategory);

    let allData: any = {};
    // Charts disabled - no chart data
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
          roasData = [...roasData, ...data.map(item => {
            const name = (item.campaign || item.campaigns || item.ad_name || item.keyword || item.location || '').trim();
            if (!name || name === '--' || name === '') return null;
            return {
              name: name,
              roas: parseFloat(item.roas),
              cost: parseFloat(item.cost || 0),
              revenue: parseFloat(item.revenue || 0),
              engagement: parseFloat(item.engagementrate || item.engagement_rate || 0),
              type: table
            };
          }).filter(item => item !== null)];
        }
      }

      if (roasData.length > 0) {
        roasData.sort((a, b) => b.roas - a.roas);
        const topROAS = roasData.slice(0, 15);
        allData.roas = topROAS;

        // Don't generate predefined chart here - let AI generate it based on the actual question
        // This ensures the chart matches what the AI is discussing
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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

        // Don't generate predefined chart here - let AI generate it based on the actual question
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
      // Format data to ensure names are clearly visible and standardized
      const formattedDataForAI: any = {};
      Object.keys(allData).forEach(key => {
        if (Array.isArray(allData[key])) {
          formattedDataForAI[key] = allData[key]
            .map((item: any) => {
              // Extract name with all possible field variations
              const name = (item.campaign || item.campaigns || item.ad_name || item.keyword || item.location || item.name || item.domain || '').toString().trim();
              
              // Only include items with valid names
              if (!name || name === '--' || name === '' || name.toLowerCase() === 'unnamed') {
                return null;
              }
              
              // Create formatted item with name as first field
              const formatted: any = { name: name };
              
              // Include all other relevant metrics (exclude name fields to avoid duplication)
              Object.keys(item).forEach(k => {
                if (k !== 'campaign' && k !== 'campaigns' && k !== 'ad_name' && k !== 'keyword' && k !== 'location' && k !== 'name' && k !== 'domain' && k !== 'type') {
                  const value = item[k];
                  // Convert numeric strings to numbers for clarity
                  if (typeof value === 'string' && !isNaN(parseFloat(value)) && value.trim() !== '') {
                    formatted[k] = parseFloat(value);
                  } else if (value !== null && value !== undefined && value !== '') {
                    formatted[k] = value;
                  }
                }
              });
              
              return formatted;
            })
            .filter((item: any) => item !== null && item.name);
        } else {
          formattedDataForAI[key] = allData[key];
        }
      });
      
      const dataContext = JSON.stringify(formattedDataForAI, null, 2);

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
- Performance Analysis: Measure revenue, conversions, and marketing investment efficiency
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
- "Pause Campaign 'Brand Awareness Q4' which is spending €2,450/year but only generating €1,960 in revenue - a loss of €490"
- "Increase budget by 30% for Keyword 'industrial sensors' which is spending €850/year and generating €3,570 in revenue with an engagement rate of 8.5% vs your average of 3.2%"
- "Reduce daily budget by 50% on Location 'Berlin, Germany' (current: €45/day, generating €27/day in revenue, engagement: 1.8%) and reallocate to 'Munich, Germany' (generating €140/day in revenue, engagement: 6.4%)"

EVERY recommendation MUST include:
1. Specific item name (campaign/keyword/ad/location)
2. Actual metric values (cost, revenue, engagement rate, clicks, conversions)
3. Comparison to benchmarks or averages
4. Concrete action (pause, increase budget by X%, reduce by Y%, test Z)
5. Expected impact based on the data

CRITICAL: You MUST ONLY answer questions related to Lexora marketing analytics and Infineon's competitive landscape. You CAN answer questions about:
- Campaign performance, costs, spending, budgets
- Conversions, revenue, cost efficiency
- Keywords, locations, ads
- Engagement rates, clicks, impressions
- Marketing trends and optimization
- Analytics data in this dashboard
- Competitors in the semiconductor industry (when data is available)
- Infineon Technologies and their market position
- General information about Lexora platform capabilities

You MUST politely decline questions about unrelated topics.

Example responses for off-topic questions:
- "I'm Lexora Insight, specialized in marketing analytics for Infineon Technologies. I can help you with campaign performance, revenue analysis, competitive intelligence, and optimization insights. What would you like to know about your marketing data?"
- "I focus on marketing analytics and competitive intelligence for Infineon. Please ask me about campaigns, competitors, costs, or performance metrics."

ANALYTICS DATA AVAILABLE:
${dataContext}

IMPORTANT DATA FORMAT NOTE:
- All data arrays have been pre-formatted with a "name" field containing the actual campaign/keyword/location/ad name
- Each item in the arrays looks like: {"name": "Actual Campaign Name", "cost": 1000, "revenue": 2000, ...}
- ALWAYS use the "name" field value exactly as shown - it's already the correct name from the database
- NEVER use "Unnamed" - items without names have already been filtered out
- The "name" field is the FIRST field in each data object for easy reference

QUERY CONTEXT:
- Primary category focus: ${queryAnalysis.primaryCategory || 'general analysis'}
- User is asking about: ${queryAnalysis.needsKeywords ? 'keywords' : queryAnalysis.needsLocations ? 'locations' : queryAnalysis.needsAds ? 'ads' : queryAnalysis.needsCampaigns ? 'campaigns' : queryAnalysis.needsROAS ? 'revenue performance' : 'general analytics'}

Your tasks:
1. Analyze ONLY the data provided above and provide concrete, specific, actionable recommendations
2. Always cite exact names, numbers, and metrics from the data
3. Provide text-based analysis and insights only - NO charts or visualizations
4. Be honest when data is not available or insufficient
5. NEVER use generic advice - every recommendation must include specific items and numbers
6. Focus your analysis on the primary category: ${queryAnalysis.primaryCategory || 'all available data'}

IMPORTANT - Response Format:
- Provide text-based analysis and insights ONLY
- NO charts, visualizations, or CHART_DATA should be included in your response
- Focus on clear, detailed text explanations with specific numbers and names
- Use bullet points, lists, and structured text to present data clearly
- Never include any CHART_DATA or chart-related JSON in your response`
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

        // Charts disabled - just use the full response as text
        // Remove any CHART_DATA that might have been generated (shouldn't happen, but just in case)
        aiResponse = fullResponse.replace(/CHART_DATA:[\s\S]*$/i, '').trim();
      } else {
        const errorData = await openaiResponse.json();
        console.error("OpenAI API Error:", errorData);
        aiResponse = generateFallbackResponse(message.toLowerCase(), allData);
      }
    } else {
      aiResponse = generateFallbackResponse(message.toLowerCase(), allData);
    }

    // Always prefer AI-generated chart over predefined chart
    // Only use predefined chart if AI didn't generate one AND we have valid data
    // Charts disabled - always return null
    const finalChartData = null;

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
  needsCompetitors: boolean;
  needsHighEngagementLowRevenue: boolean;
  primaryCategory: 'campaigns' | 'keywords' | 'locations' | 'ads' | 'roas' | 'overview' | null;
} {
  const lowerQuery = query.toLowerCase();
  
  const hasROAS = lowerQuery.includes("roas") || lowerQuery.includes("return on ad spend") || lowerQuery.includes("return on investment") || (lowerQuery.includes("roi") && !lowerQuery.includes("keyword"));
  const hasHighCost = lowerQuery.includes("high cost") || lowerQuery.includes("expensive") || lowerQuery.includes("above average cost") || lowerQuery.includes("costly") || lowerQuery.includes("draining") || lowerQuery.includes("wasting") || lowerQuery.includes("cost too much");
  const hasLowEngagement = (lowerQuery.includes("low engagement") || lowerQuery.includes("poor engagement") || lowerQuery.includes("engagement below")) && !lowerQuery.includes("engagement but");
  const hasExpenseTrend = lowerQuery.includes("expense trend") || lowerQuery.includes("spending trend") || lowerQuery.includes("cost trend") || (lowerQuery.includes("declining") && lowerQuery.includes("performance"));
  const hasKeyword = lowerQuery.includes("keyword") || lowerQuery.includes("search term") || lowerQuery.includes("search terms");
  const hasLocation = lowerQuery.includes("location") || lowerQuery.includes("geographic") || lowerQuery.includes("region") || lowerQuery.includes("city") || lowerQuery.includes("country") || lowerQuery.includes("geography");
  const hasAd = lowerQuery.includes(" ad ") || lowerQuery.includes(" ads ") || lowerQuery.includes("advertisement") || lowerQuery.includes("creative") || lowerQuery.includes("ad creative");
  const hasCampaign = lowerQuery.includes("campaign") || lowerQuery.includes("campaigns");
  const hasOverview = lowerQuery.includes("overview") || lowerQuery.includes("summary") || lowerQuery.includes("all data") || (lowerQuery.includes("correlation") && !hasCampaign && !hasKeyword) || (lowerQuery.includes("compare") && !hasCampaign && !hasKeyword && !hasLocation && !hasAd);
  const hasCompetitor = lowerQuery.includes("competitor") || lowerQuery.includes("competition") || lowerQuery.includes("rival") || lowerQuery.includes("competing with") || (lowerQuery.includes("versus") && lowerQuery.includes("competitor"));
  const hasHighEngagementLowRevenue = (lowerQuery.includes("engagement") && (lowerQuery.includes("low revenue") || lowerQuery.includes("no revenue") || lowerQuery.includes("zero revenue") || lowerQuery.includes("poor revenue") || lowerQuery.includes("revenue impact"))) ||
    (lowerQuery.includes("engagement but") && (lowerQuery.includes("low") || lowerQuery.includes("poor") || lowerQuery.includes("no sales")));

  // Determine primary category for better chart data selection
  let primaryCategory: 'campaigns' | 'keywords' | 'locations' | 'ads' | 'roas' | 'overview' | null = null;
  
  if (hasKeyword && !hasCampaign && !hasLocation && !hasAd) {
    primaryCategory = 'keywords';
  } else if (hasLocation && !hasCampaign && !hasKeyword && !hasAd) {
    primaryCategory = 'locations';
  } else if (hasAd && !hasCampaign && !hasKeyword && !hasLocation) {
    primaryCategory = 'ads';
  } else if (hasROAS && !hasCampaign && !hasKeyword && !hasLocation && !hasAd) {
    primaryCategory = 'roas';
  } else if (hasCampaign) {
    primaryCategory = 'campaigns';
  } else if (hasOverview) {
    primaryCategory = 'overview';
  }

  return {
    needsROAS: hasROAS,
    needsHighCost: hasHighCost,
    needsLowEngagement: hasLowEngagement,
    needsExpenseTrend: hasExpenseTrend,
    needsKeywords: hasKeyword,
    needsLocations: hasLocation,
    needsAds: hasAd,
    needsCampaigns: hasCampaign || (hasOverview && !hasKeyword && !hasLocation && !hasAd),
    needsOverview: hasOverview && !hasCampaign && !hasKeyword && !hasLocation && !hasAd,
    needsCompetitors: hasCompetitor,
    needsHighEngagementLowRevenue: hasHighEngagementLowRevenue,
    primaryCategory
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
    'why ', 'when should', 'how to', 'best practice', 'what does', 'define'
  ];

  const isQuestionOnly = noChartKeywords.some(keyword => query.includes(keyword));
  if (isQuestionOnly) {
    return false;
  }

  const dataRequestKeywords = [
    'show', 'display', 'list', 'top', 'best', 'worst', 'highest', 'lowest',
    'compare', 'comparison', 'correlation', 'versus', 'vs', 'trend', 'performance',
    'which', 'what are', 'give me', 'find', 'get', 'identify', 'analyze',
    'visualize', 'chart', 'graph', 'plot', 'distribution', 'breakdown'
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
    return "I'm Lexora Insight, specialized in marketing analytics for Infineon Technologies. I can help you with campaign performance, revenue analysis, competitive intelligence, engagement trends, costs, and optimization insights. What would you like to know about your marketing data?";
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
        responseText += ` generating €${parseFloat(topCampaign.revenue || 0).toFixed(2)} in revenue`;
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

      responseText += `\n\u{1F3AF} Best Performer: "${topROAS.name}" generating \u20ac${topROAS.revenue.toFixed(0)} in revenue from \u20ac${topROAS.cost.toFixed(0)} spend.\n`;

      if (worstROAS.cost > worstROAS.revenue) {
        responseText += `\u274c Worst: "${worstROAS.name}" - losing \u20ac${(worstROAS.cost - worstROAS.revenue).toFixed(0)}/year (spending \u20ac${worstROAS.cost.toFixed(0)}, generating \u20ac${worstROAS.revenue.toFixed(0)}).\n`;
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
        responseText += `${i + 1}. "${c.campaign}" - ${engagement}% engagement but generating \u20ac${parseFloat(c.revenue || 0).toFixed(0)} in revenue from \u20ac${cost} spend\n`;
      });
    }

    if (responseText.length > 0) {
      responseText += "\n\n\u{1F4A1} RECOMMENDATIONS:\n";

      if (allData.roas) {
        const losing = allData.roas.filter(r => r.roas < 1.0);
        if (losing.length > 0) {
          losing.slice(0, 2).forEach(item => {
            const loss = item.cost - item.revenue;
            responseText += `\u2022 PAUSE "${item.name}" - Spending \u20ac${item.cost.toFixed(0)}/year but only generating \u20ac${item.revenue.toFixed(0)} in revenue, losing \u20ac${loss.toFixed(0)}/year\n`;
          });
        }

        const winners = allData.roas.filter(r => r.roas > 3.0);
        if (winners.length > 0) {
          winners.slice(0, 2).forEach(item => {
            responseText += `\u2022 SCALE UP "${item.name}" - Generating \u20ac${item.revenue.toFixed(0)} in revenue from \u20ac${item.cost.toFixed(0)} spend, increase budget by 30-50%\n`;
          });
        }
      }

      if (allData.campaigns) {
        const sorted = allData.campaigns.sort((a, b) => parseFloat(b.cost) - parseFloat(a.cost));
        if (sorted.length > 0 && sorted[0].roas && parseFloat(sorted[0].roas) < 1.5) {
          responseText += `\u2022 REVIEW "${sorted[0].campaign}" - Your highest spender (\u20ac${parseFloat(sorted[0].cost).toFixed(2)}) but generating only \u20ac${parseFloat(sorted[0].revenue || 0).toFixed(2)} in revenue\n`;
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

    return responseText || "I'm ready to analyze your campaigns. Ask me about revenue, costs, engagement, or specific performance metrics.";
  }

  return "I'm here to help you with concrete marketing analytics insights. Ask me about specific campaigns, revenue performance, cost optimization, or engagement improvements.";
}
