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
        let ads: any[];

        if (body.ads && Array.isArray(body.ads) && body.ads.length > 0) {
            ads = body.ads;
        } else {
            const supabase = createClient(
                Deno.env.get("SUPABASE_URL")!,
                Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
            );

            const { data, error } = await supabase
                .from("ads")
                .select("*");

            if (error) throw error;
            ads = data || [];
        }

        const clusters = analyzeAds(ads);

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

    if (ads.length === 0) return clusters;

    const adsWithROAS = ads.filter(ad => safeFloat(ad.roas) !== null && safeFloat(ad.roas)! > 0);
    const adsWithoutROAS = ads.filter(ad => safeFloat(ad.roas) === null || safeFloat(ad.roas)! <= 0);

    const costs = ads.map(ad => safeFloat(ad.cost) || 0).filter(c => c > 0);
    const roasValues = adsWithROAS.map(ad => safeFloat(ad.roas)!).filter(r => r > 0);

    const medianCost = costs.length > 0 ? costs.sort((a, b) => a - b)[Math.floor(costs.length / 2)] : 100;
    const medianROAS = roasValues.length > 0 ? roasValues.sort((a, b) => a - b)[Math.floor(roasValues.length / 2)] : 1.5;
    const avgCost = costs.length > 0 ? costs.reduce((a, b) => a + b, 0) / costs.length : 100;

    const topPerformers = adsWithROAS.filter(
        (ad) => safeFloat(ad.roas)! > Math.max(medianROAS * 1.5, 2.5)
    );

    const highCTR = ads.filter(
        (ad) => safeFloat(ad.ctr)! > 0.02 && safeFloat(ad.clicks)! > 50
    );

    const efficientAds = adsWithROAS.filter(
        (ad) => {
            const roas = safeFloat(ad.roas)!;
            const cost = safeFloat(ad.cost) || 0;
            return roas > medianROAS && cost < avgCost && cost > 50;
        }
    );

    const poorPerformers = adsWithROAS.filter(
        (ad) => {
            const roas = safeFloat(ad.roas)!;
            const cost = safeFloat(ad.cost) || 0;
            return roas < Math.min(medianROAS * 0.7, 1.2) && cost > medianCost * 0.5;
        }
    );

    const highSpenders = ads.filter(
        (ad) => safeFloat(ad.cost)! > avgCost * 2
    );

    const lowSpenders = ads.filter(
        (ad) => {
            const cost = safeFloat(ad.cost) || 0;
            return cost > 0 && cost < medianCost * 0.5;
        }
    );

    if (topPerformers.length > 0) {
        const avgROAS = topPerformers.reduce((sum, ad) => sum + safeFloat(ad.roas)!, 0) / topPerformers.length;
        clusters.push({
            name: "Top Performing Ads",
            description: `${topPerformers.length} ads delivering exceptional ROAS (avg: ${avgROAS.toFixed(2)})`,
            characteristics: [
                `ROAS above ${Math.max(medianROAS * 1.5, 2.5).toFixed(1)}`,
                "Highest returns in portfolio",
                "Proven creative performance",
                "Scale-ready campaigns",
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
        const avgCTR = highCTR.reduce((sum, ad) => sum + (safeFloat(ad.ctr) || 0), 0) / highCTR.length;
        clusters.push({
            name: "High Click-Through Winners",
            description: `${highCTR.length} ads with strong engagement (avg CTR: ${(avgCTR * 100).toFixed(2)}%)`,
            characteristics: [
                "CTR above 2%",
                "Strong audience interest",
                "Compelling ad creative",
                "High visibility potential",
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
            description: `${efficientAds.length} cost-effective ads with solid returns`,
            characteristics: [
                `Above-median ROAS (>${medianROAS.toFixed(1)})`,
                "Below-average cost per ad",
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
            description: `${poorPerformers.length} ads with significant spend but underperforming returns`,
            characteristics: [
                `ROAS below ${Math.min(medianROAS * 0.7, 1.2).toFixed(1)}`,
                "Above-median spend levels",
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
        const totalHighSpend = highSpenders.reduce((sum, ad) => sum + (safeFloat(ad.cost) || 0), 0);
        clusters.push({
            name: "High Investment Ads",
            description: `${highSpenders.length} ads with substantial budget (€${totalHighSpend.toFixed(0)} total)`,
            characteristics: [
                `Spend above €${(avgCost * 2).toFixed(0)}`,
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
            description: `${lowSpenders.length} ads with minimal spend or in testing phase`,
            characteristics: [
                `Spend below €${(medianCost * 0.5).toFixed(0)}`,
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
            description: `${adsWithoutROAS.length} ads lacking revenue or ROAS tracking`,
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
