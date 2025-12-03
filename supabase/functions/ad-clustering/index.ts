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

        const { data: ads, error } = await supabase
            .from("ads")
            .select("*");

        if (error) throw error;

        const clusters = analyzeAds(ads || []);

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

function analyzeAds(ads: any[]) {
    const clusters = [];

    const safeFloat = (val: any) => {
        const num = parseFloat(val);
        return isNaN(num) ? null : num;
    };

    const adsWithROAS = ads.filter(ad => safeFloat(ad.roas) !== null);
    const adsWithoutROAS = ads.filter(ad => safeFloat(ad.roas) === null);

    const topPerformers = adsWithROAS.filter(
        (ad) => safeFloat(ad.roas)! > 5 && safeFloat(ad.revenue)! > 500
    );

    const highCTR = ads.filter(
        (ad) => safeFloat(ad.ctr)! > 0.03 && safeFloat(ad.clicks)! > 100
    );

    const efficientAds = adsWithROAS.filter(
        (ad) => safeFloat(ad.roas)! > 2.5 && safeFloat(ad.cost)! < 1000
    );

    const poorPerformers = adsWithROAS.filter(
        (ad) => safeFloat(ad.roas)! < 1 && safeFloat(ad.cost)! > 500
    );

    const highSpenders = ads.filter(
        (ad) => safeFloat(ad.cost)! > 5000
    );

    const lowSpenders = ads.filter(
        (ad) => safeFloat(ad.cost)! < 100
    );

    if (topPerformers.length > 0) {
        clusters.push({
            name: "Top Performing Ads",
            description: "Ads delivering exceptional ROAS and revenue",
            characteristics: [
                "ROAS above 5.0",
                "Strong revenue generation (>$500)",
                "High conversion rates",
                "Proven creative performance",
            ],
            recommendation:
                "Maintain these ad creatives and increase budget allocation. Analyze what makes them successful and apply learnings to other ads.",
            campaigns: topPerformers.slice(0, 10).map((ad) => ({
                name: ad.ad_name || ad.ad_group,
                cost: safeFloat(ad.cost) || 0,
                roas: safeFloat(ad.roas),
            })),
        });
    }

    if (highCTR.length > 0) {
        clusters.push({
            name: "High Click-Through Winners",
            description: "Ads with strong click performance and user engagement",
            characteristics: [
                "CTR above 3%",
                "100+ clicks received",
                "Strong audience interest",
                "Compelling ad creative",
            ],
            recommendation:
                "These ads are attracting attention. Optimize landing pages and conversion funnels to capitalize on the traffic.",
            campaigns: highCTR.slice(0, 10).map((ad) => ({
                name: ad.ad_name || ad.ad_group,
                cost: safeFloat(ad.cost) || 0,
                roas: safeFloat(ad.roas),
            })),
        });
    }

    if (efficientAds.length > 0) {
        clusters.push({
            name: "Efficient Performers",
            description: "Cost-effective ads with solid returns",
            characteristics: [
                "ROAS above 2.5",
                "Moderate spend (<$1,000)",
                "Scalable performance",
                "Growth potential",
            ],
            recommendation:
                "Test budget increases on these ads. They show efficient performance that could scale with additional investment.",
            campaigns: efficientAds.slice(0, 10).map((ad) => ({
                name: ad.ad_name || ad.ad_group,
                cost: safeFloat(ad.cost) || 0,
                roas: safeFloat(ad.roas),
            })),
        });
    }

    if (poorPerformers.length > 0) {
        clusters.push({
            name: "Needs Improvement",
            description: "Ads with significant spend but poor ROAS",
            characteristics: [
                "ROAS below 1.0",
                "High spend (>$500)",
                "Poor conversion efficiency",
                "Creative refresh needed",
            ],
            recommendation:
                "Pause or redesign these ads. Test new creative approaches, adjust targeting, or reallocate budget to better performers.",
            campaigns: poorPerformers.slice(0, 10).map((ad) => ({
                name: ad.ad_name || ad.ad_group,
                cost: safeFloat(ad.cost) || 0,
                roas: safeFloat(ad.roas),
            })),
        });
    }

    if (highSpenders.length > 0) {
        clusters.push({
            name: "High Investment Ads",
            description: "Ads with substantial budget allocation",
            characteristics: [
                "Spend over $5,000",
                "Major budget commitment",
                "Strategic importance",
                "Requires close monitoring",
            ],
            recommendation:
                "Review performance carefully. Ensure high-spend ads are delivering proportional returns. Consider A/B testing variations.",
            campaigns: highSpenders.slice(0, 10).map((ad) => ({
                name: ad.ad_name || ad.ad_group,
                cost: safeFloat(ad.cost) || 0,
                roas: safeFloat(ad.roas),
            })),
        });
    }

    if (lowSpenders.length > 0) {
        clusters.push({
            name: "Testing & Low Budget",
            description: "Ads with minimal spend or in testing phase",
            characteristics: [
                "Spend under $100",
                "Early stage testing",
                "Limited data available",
                "Potential for scaling",
            ],
            recommendation:
                "Allow more time to gather data. Monitor closely and increase budget for promising performers while pausing clear underperformers.",
            campaigns: lowSpenders.slice(0, 10).map((ad) => ({
                name: ad.ad_name || ad.ad_group,
                cost: safeFloat(ad.cost) || 0,
                roas: safeFloat(ad.roas),
            })),
        });
    }

    if (adsWithoutROAS.length > 0) {
        clusters.push({
            name: "Insufficient Revenue Data",
            description: "Ads lacking revenue or ROAS tracking",
            characteristics: [
                "No ROAS data available",
                "Missing revenue attribution",
                "Tracking issues possible",
                "Needs data integration",
            ],
            recommendation:
                "Verify tracking setup and ensure proper revenue attribution. These ads may be performing but lack visibility.",
            campaigns: adsWithoutROAS.slice(0, 10).map((ad) => ({
                name: ad.ad_name || ad.ad_group,
                cost: safeFloat(ad.cost) || 0,
                roas: null,
            })),
        });
    }

    return clusters;
}
