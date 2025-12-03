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
        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        const { data: keywords, error } = await supabase
            .from("keywords")
            .select("*")
            .limit(1000);

        if (error) throw error;

        const clusters = analyzeKeywords(keywords || []);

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

    const highValueKeywords = keywords.filter(
        (kw) =>
            parseFloat(kw.roas) > 3.5 &&
            parseFloat(kw.cost) > 400
    );

    const risingStars = keywords.filter(
        (kw) =>
            parseFloat(kw.roas) > 2.5 &&
            parseFloat(kw.cost) < 400 &&
            parseFloat(kw.engagementrate) > 0.05
    );

    const highVolumeConverters = keywords.filter(
        (kw) =>
            parseFloat(kw.conversions) > 10 &&
            parseFloat(kw.clicks) > 100
    );

    const lowPerformers = keywords.filter(
        (kw) =>
            parseFloat(kw.roas) < 1.5 &&
            parseFloat(kw.cost) > 200
    );

    const experimentalKeywords = keywords.filter(
        (kw) =>
            parseFloat(kw.cost) < 100 ||
            (parseFloat(kw.clicks) || 0) < 30
    );

    if (highValueKeywords.length > 0) {
        clusters.push({
            name: "High-Value Keywords",
            description: "Top-performing keywords with strong ROAS and substantial spend",
            characteristics: [
                "ROAS above 3.5",
                "Significant budget allocation",
                "Proven revenue generators",
                "Scalable performance",
            ],
            recommendation:
                "Maintain or increase bids on these keywords. Consider expanding to similar long-tail variations and related terms.",
            campaigns: highValueKeywords.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: parseFloat(kw.cost) || 0,
                roas: parseFloat(kw.roas) || null,
            })),
        });
    }

    if (risingStars.length > 0) {
        clusters.push({
            name: "Rising Stars",
            description: "Efficient keywords with growth potential",
            characteristics: [
                "Strong ROAS efficiency",
                "High engagement rates",
                "Lower current spend",
                "Expansion opportunities",
            ],
            recommendation:
                "Gradually increase budgets for these keywords. Test higher bid positions and expanded match types to capture more volume.",
            campaigns: risingStars.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: parseFloat(kw.cost) || 0,
                roas: parseFloat(kw.roas) || null,
            })),
        });
    }

    if (highVolumeConverters.length > 0) {
        clusters.push({
            name: "Volume Drivers",
            description: "Keywords generating consistent conversions and traffic",
            characteristics: [
                "High conversion volume",
                "Substantial click traffic",
                "Reliable performance",
                "Core business terms",
            ],
            recommendation:
                "Protect these keywords with competitive bids. Monitor closely for any performance shifts and maintain strong ad quality.",
            campaigns: highVolumeConverters.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: parseFloat(kw.cost) || 0,
                roas: parseFloat(kw.roas) || null,
            })),
        });
    }

    if (lowPerformers.length > 0) {
        clusters.push({
            name: "Optimization Needed",
            description: "Keywords with high spend but underperforming returns",
            characteristics: [
                "Below target ROAS",
                "Significant budget drain",
                "Efficiency concerns",
                "Immediate action required",
            ],
            recommendation:
                "Lower bids, improve ad relevance, or pause these keywords. Consider adding negative keywords to prevent irrelevant traffic.",
            campaigns: lowPerformers.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: parseFloat(kw.cost) || 0,
                roas: parseFloat(kw.roas) || null,
            })),
        });
    }

    if (experimentalKeywords.length > 0) {
        clusters.push({
            name: "Testing Phase",
            description: "New or low-volume keywords under evaluation",
            characteristics: [
                "Limited spend history",
                "Early-stage testing",
                "Insufficient data",
                "Evaluation in progress",
            ],
            recommendation:
                "Continue monitoring for 2-4 weeks. Pause keywords that show no promise and scale those with positive early signals.",
            campaigns: experimentalKeywords.slice(0, 10).map((kw) => ({
                name: kw.keyword || kw.keyword_id,
                cost: parseFloat(kw.cost) || 0,
                roas: parseFloat(kw.roas) || null,
            })),
        });
    }

    return clusters;
}
