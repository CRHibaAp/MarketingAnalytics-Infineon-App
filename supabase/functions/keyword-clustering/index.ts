import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@^2.79.0";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response(null, {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        const body = await req.json().catch(() => ({}));
        let keywords: any[];

        if (body.keywords && Array.isArray(body.keywords) && body.keywords.length > 0) {
            keywords = body.keywords;
        } else {
            const supabase = createClient(
                Deno.env.get("SUPABASE_URL")!,
                Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
            );

            const { data, error } = await supabase
                .from("keywords")
                .select("*")
                .limit(1000);

            if (error) throw error;
            keywords = data || [];
        }

        const clusters = analyzeKeywords(keywords);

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
        return new Response(
            JSON.stringify({ error: error.message }),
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

function analyzeKeywords(keywords: any[]) {
    const clusters = [];

    if (keywords.length === 0) return clusters;

    const safeFloat = (val: any) => {
        const num = parseFloat(val);
        return isNaN(num) ? null : num;
    };

    const keywordsWithROAS = keywords.filter(kw => safeFloat(kw.roas) !== null && safeFloat(kw.roas)! > 0);
    const costs = keywords.map(kw => safeFloat(kw.cost) || 0).filter(c => c > 0);
    const roasValues = keywordsWithROAS.map(kw => safeFloat(kw.roas)!).filter(r => r > 0);
    const conversions = keywords.map(kw => safeFloat(kw.conversions) || 0).filter(c => c > 0);

    const medianCost = costs.length > 0 ? costs.sort((a, b) => a - b)[Math.floor(costs.length / 2)] : 150;
    const medianROAS = roasValues.length > 0 ? roasValues.sort((a, b) => a - b)[Math.floor(roasValues.length / 2)] : 2;
    const avgCost = costs.length > 0 ? costs.reduce((a, b) => a + b, 0) / costs.length : 150;
    const medianConversions = conversions.length > 0 ? conversions.sort((a, b) => a - b)[Math.floor(conversions.length / 2)] : 5;

    const highValueKeywords = keywordsWithROAS.filter(
        (kw) => {
            const roas = safeFloat(kw.roas)!;
            const cost = safeFloat(kw.cost) || 0;
            return roas > Math.max(medianROAS * 1.4, 3) && cost > medianCost;
        }
    );

    const risingStars = keywordsWithROAS.filter(
        (kw) => {
            const roas = safeFloat(kw.roas)!;
            const cost = safeFloat(kw.cost) || 0;
            const engRate = safeFloat(kw.engagementRate || kw.engagementrate) || 0;
            return roas > medianROAS && cost < medianCost && cost > 50 && engRate > 0.03;
        }
    );

    const highVolumeConverters = keywords.filter(
        (kw) => {
            const convs = safeFloat(kw.conversions) || 0;
            const clicks = safeFloat(kw.clicks) || 0;
            return convs > medianConversions * 1.5 && clicks > 50;
        }
    );

    const lowPerformers = keywordsWithROAS.filter(
        (kw) => {
            const roas = safeFloat(kw.roas)!;
            const cost = safeFloat(kw.cost) || 0;
            return roas < Math.min(medianROAS * 0.7, 1.5) && cost > medianCost * 0.5;
        }
    );

    const experimentalKeywords = keywords.filter(
        (kw) => {
            const cost = safeFloat(kw.cost) || 0;
            const clicks = safeFloat(kw.clicks) || 0;
            return cost < medianCost * 0.4 || clicks < 30;
        }
    );

    if (highValueKeywords.length > 0) {
        const avgROAS = highValueKeywords.reduce((sum, kw) => sum + safeFloat(kw.roas)!, 0) / highValueKeywords.length;
        const totalSpend = highValueKeywords.reduce((sum, kw) => sum + (safeFloat(kw.cost) || 0), 0);
        clusters.push({
            name: "High-Value Keywords",
            description: `${highValueKeywords.length} top-performing keywords (avg ROAS: ${avgROAS.toFixed(2)}, €${totalSpend.toFixed(0)} total)`,
            characteristics: [
                `ROAS above ${Math.max(medianROAS * 1.4, 3).toFixed(1)}`,
                "Above-median budget allocation",
                "Proven revenue generators",
                "Scalable performance",
            ],
            recommendation:
                "Maintain or increase bids on these keywords. Consider expanding to similar long-tail variations and related terms.",
            campaigns: highValueKeywords.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: safeFloat(kw.cost) || 0,
                roas: safeFloat(kw.roas),
            })),
        });
    }

    if (risingStars.length > 0) {
        const avgROAS = risingStars.reduce((sum, kw) => sum + safeFloat(kw.roas)!, 0) / risingStars.length;
        clusters.push({
            name: "Rising Stars",
            description: `${risingStars.length} efficient keywords with growth potential (avg ROAS: ${avgROAS.toFixed(2)})`,
            characteristics: [
                `Above-median ROAS (>${medianROAS.toFixed(1)})`,
                "Below-median spend levels",
                "High engagement rates (>3%)",
                "Expansion opportunities",
            ],
            recommendation:
                "Gradually increase budgets for these keywords. Test higher bid positions and expanded match types to capture more volume.",
            campaigns: risingStars.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: safeFloat(kw.cost) || 0,
                roas: safeFloat(kw.roas),
            })),
        });
    }

    if (highVolumeConverters.length > 0) {
        const totalConvs = highVolumeConverters.reduce((sum, kw) => sum + (safeFloat(kw.conversions) || 0), 0);
        clusters.push({
            name: "Volume Drivers",
            description: `${highVolumeConverters.length} keywords generating ${totalConvs.toFixed(0)} total conversions`,
            characteristics: [
                `Above ${(medianConversions * 1.5).toFixed(0)} conversions`,
                "Substantial click traffic",
                "Reliable performance",
                "Core business terms",
            ],
            recommendation:
                "Protect these keywords with competitive bids. Monitor closely for any performance shifts and maintain strong ad quality.",
            campaigns: highVolumeConverters.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: safeFloat(kw.cost) || 0,
                roas: safeFloat(kw.roas),
            })),
        });
    }

    if (lowPerformers.length > 0) {
        const totalWaste = lowPerformers.reduce((sum, kw) => sum + (safeFloat(kw.cost) || 0), 0);
        clusters.push({
            name: "Optimization Needed",
            description: `${lowPerformers.length} keywords with €${totalWaste.toFixed(0)} spend but underperforming returns`,
            characteristics: [
                `ROAS below ${Math.min(medianROAS * 0.7, 1.5).toFixed(1)}`,
                "Above-median spend levels",
                "Efficiency concerns",
                "Immediate action required",
            ],
            recommendation:
                "Lower bids, improve ad relevance, or pause these keywords. Consider adding negative keywords to prevent irrelevant traffic.",
            campaigns: lowPerformers.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: safeFloat(kw.cost) || 0,
                roas: safeFloat(kw.roas),
            })),
        });
    }

    if (experimentalKeywords.length > 0) {
        clusters.push({
            name: "Testing Phase",
            description: `${experimentalKeywords.length} new or low-volume keywords under evaluation`,
            characteristics: [
                `Spend below €${(medianCost * 0.4).toFixed(0)}`,
                "Early-stage testing",
                "Limited traffic (<30 clicks)",
                "Evaluation in progress",
            ],
            recommendation:
                "Continue monitoring for 2-4 weeks. Pause keywords that show no promise and scale those with positive early signals.",
            campaigns: experimentalKeywords.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: safeFloat(kw.cost) || 0,
                roas: safeFloat(kw.roas),
            })),
        });
    }

    return clusters;
}
