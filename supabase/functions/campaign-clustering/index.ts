import "jsr:@supabase/functions-js/edge-runtime.d.ts";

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
        let campaigns: any[];

        if (body.campaigns && Array.isArray(body.campaigns) && body.campaigns.length > 0) {
            campaigns = body.campaigns;
        } else {
            const { createClient } = await import("npm:@supabase/supabase-js@^2.79.0");
            const supabase = createClient(
                Deno.env.get("SUPABASE_URL")!,
                Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
            );

            const { data, error } = await supabase
                .from("campaigns")
                .select("*");

            if (error) throw error;
            campaigns = data || [];
        }

        const clusters = analyzeCampaigns(campaigns);

        return new Response(
            JSON.stringify(clusters),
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

function analyzeCampaigns(campaigns: any[]) {
    const clusters = [];

    const safeFloat = (val: any) => {
        const num = parseFloat(val);
        return isNaN(num) ? null : num;
    };

    if (campaigns.length === 0) return clusters;

    const campaignsWithROAS = campaigns.filter(c => safeFloat(c.roas) !== null && safeFloat(c.roas)! > 0);
    const campaignsWithoutROAS = campaigns.filter(c => safeFloat(c.roas) === null || safeFloat(c.roas)! <= 0);

    const costs = campaigns.map(c => safeFloat(c.cost) || 0).filter(cost => cost > 0);
    const roasValues = campaignsWithROAS.map(c => safeFloat(c.roas)!).filter(r => r > 0);

    const medianCost = costs.length > 0 ? costs.sort((a, b) => a - b)[Math.floor(costs.length / 2)] : 500;
    const medianROAS = roasValues.length > 0 ? roasValues.sort((a, b) => a - b)[Math.floor(roasValues.length / 2)] : 1.5;
    const avgCost = costs.length > 0 ? costs.reduce((a, b) => a + b, 0) / costs.length : 500;

    const topPerformers = campaignsWithROAS.filter(
        (c) => safeFloat(c.roas)! > Math.max(medianROAS * 1.5, 2.5)
    );

    const highCTR = campaigns.filter(
        (c) => {
            const ctr = safeFloat(c.ctr) || 0;
            const clicks = safeFloat(c.clicks) || 0;
            return ctr > 0.02 && clicks > 100;
        }
    );

    const efficientCampaigns = campaignsWithROAS.filter(
        (c) => {
            const roas = safeFloat(c.roas)!;
            const cost = safeFloat(c.cost) || 0;
            return roas > medianROAS && cost < avgCost && cost > 100;
        }
    );

    const poorPerformers = campaignsWithROAS.filter(
        (c) => {
            const roas = safeFloat(c.roas)!;
            const cost = safeFloat(c.cost) || 0;
            return roas < Math.min(medianROAS * 0.7, 1.2) && cost > medianCost;
        }
    );

    const highSpenders = campaigns.filter(
        (c) => safeFloat(c.cost)! > avgCost * 2
    );

    const lowSpenders = campaigns.filter(
        (c) => {
            const cost = safeFloat(c.cost) || 0;
            return cost > 0 && cost < medianCost * 0.5;
        }
    );

    if (topPerformers.length > 0) {
        const avgROAS = topPerformers.reduce((sum, c) => sum + safeFloat(c.roas)!, 0) / topPerformers.length;
        const avgCost = topPerformers.reduce((sum, c) => sum + (safeFloat(c.cost) || 0), 0) / topPerformers.length;
        clusters.push({
            name: "Top Performing Campaigns",
            description: `${topPerformers.length} campaigns delivering exceptional ROAS (avg: ${avgROAS.toFixed(2)})`,
            characteristics: [
                `Total Campaigns: ${topPerformers.length.toLocaleString('en-US')}`,
                `Average Cost: €${avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `Average ROAS: ${avgROAS.toFixed(2)}`,
                `ROAS threshold: >${Math.max(medianROAS * 1.5, 2.5).toFixed(1)}`,
                "Highest returns in portfolio"
            ],
            recommendation:
                "Maintain these campaigns and increase budget allocation. Analyze what makes them successful and apply learnings to other campaigns.",
            campaigns: topPerformers.slice(0, 10).map((c) => ({
                name: c.campaign,
                cost: safeFloat(c.cost) || 0,
                roas: safeFloat(c.roas),
            })),
        });
    }

    if (highCTR.length > 0) {
        const avgCTR = highCTR.reduce((sum, c) => sum + (safeFloat(c.ctr) || 0), 0) / highCTR.length;
        const avgCost = highCTR.reduce((sum, c) => sum + (safeFloat(c.cost) || 0), 0) / highCTR.length;
        clusters.push({
            name: "High Click-Through Campaigns",
            description: `${highCTR.length} campaigns with strong engagement (avg CTR: ${(avgCTR * 100).toFixed(2)}%)`,
            characteristics: [
                `Total Campaigns: ${highCTR.length.toLocaleString('en-US')}`,
                `Average Cost: €${avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                "CTR above 2%",
                "Strong audience interest",
                "Compelling campaign messaging"
            ],
            recommendation:
                "These campaigns are attracting attention. Optimize landing pages and conversion funnels to capitalize on the traffic.",
            campaigns: highCTR.slice(0, 10).map((c) => ({
                name: c.campaign,
                cost: safeFloat(c.cost) || 0,
                roas: safeFloat(c.roas),
            })),
        });
    }

    if (efficientCampaigns.length > 0) {
        const avgCost = efficientCampaigns.reduce((sum, c) => sum + (safeFloat(c.cost) || 0), 0) / efficientCampaigns.length;
        clusters.push({
            name: "Efficient Performers",
            description: `${efficientCampaigns.length} cost-effective campaigns with solid returns`,
            characteristics: [
                `Total Campaigns: ${efficientCampaigns.length.toLocaleString('en-US')}`,
                `Average Cost: €${avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `Above-median ROAS (>${medianROAS.toFixed(1)})`,
                "Below-average cost per campaign",
                "Scalable performance"
            ],
            recommendation:
                "Test budget increases on these campaigns. They show efficient performance that could scale with additional investment.",
            campaigns: efficientCampaigns.slice(0, 10).map((c) => ({
                name: c.campaign,
                cost: safeFloat(c.cost) || 0,
                roas: safeFloat(c.roas),
            })),
        });
    }

    if (poorPerformers.length > 0) {
        const totalWaste = poorPerformers.reduce((sum, c) => sum + (safeFloat(c.cost) || 0), 0);
        const avgCost = totalWaste / poorPerformers.length;
        clusters.push({
            name: "Needs Improvement",
            description: `${poorPerformers.length} campaigns with €${totalWaste.toFixed(0)} spend but underperforming returns`,
            characteristics: [
                `Total Campaigns: ${poorPerformers.length.toLocaleString('en-US')}`,
                `Average Cost: €${avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `Total Spend: €${totalWaste.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `ROAS below ${Math.min(medianROAS * 0.7, 1.2).toFixed(1)}`,
                "Poor conversion efficiency"
            ],
            recommendation:
                "Pause or redesign these campaigns. Test new approaches, adjust targeting, or reallocate budget to better performers.",
            campaigns: poorPerformers.slice(0, 10).map((c) => ({
                name: c.campaign,
                cost: safeFloat(c.cost) || 0,
                roas: safeFloat(c.roas),
            })),
        });
    }

    if (highSpenders.length > 0) {
        const totalHighSpend = highSpenders.reduce((sum, c) => sum + (safeFloat(c.cost) || 0), 0);
        const avgCost = totalHighSpend / highSpenders.length;
        clusters.push({
            name: "High Investment Campaigns",
            description: `${highSpenders.length} campaigns with substantial budget (€${totalHighSpend.toFixed(0)} total)`,
            characteristics: [
                `Total Campaigns: ${highSpenders.length.toLocaleString('en-US')}`,
                `Average Cost: €${avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `Total Spend: €${totalHighSpend.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `Spend above €${(avgCost * 2).toFixed(0)}`,
                "Major budget commitment"
            ],
            recommendation:
                "Review performance carefully. Ensure high-spend campaigns are delivering proportional returns. Consider A/B testing variations.",
            campaigns: highSpenders.slice(0, 10).map((c) => ({
                name: c.campaign,
                cost: safeFloat(c.cost) || 0,
                roas: safeFloat(c.roas),
            })),
        });
    }

    if (lowSpenders.length > 0) {
        const avgCost = lowSpenders.reduce((sum, c) => sum + (safeFloat(c.cost) || 0), 0) / lowSpenders.length;
        clusters.push({
            name: "Testing & Low Budget",
            description: `${lowSpenders.length} campaigns with minimal spend or in testing phase`,
            characteristics: [
                `Total Campaigns: ${lowSpenders.length.toLocaleString('en-US')}`,
                `Average Cost: €${avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `Spend below €${(medianCost * 0.5).toFixed(0)}`,
                "Early stage testing",
                "Limited data available"
            ],
            recommendation:
                "Allow more time to gather data. Monitor closely and increase budget for promising performers while pausing clear underperformers.",
            campaigns: lowSpenders.slice(0, 10).map((c) => ({
                name: c.campaign,
                cost: safeFloat(c.cost) || 0,
                roas: safeFloat(c.roas),
            })),
        });
    }

    if (campaignsWithoutROAS.length > 0) {
        const avgCost = campaignsWithoutROAS.reduce((sum, c) => sum + (safeFloat(c.cost) || 0), 0) / campaignsWithoutROAS.length;
        clusters.push({
            name: "Insufficient Revenue Data",
            description: `${campaignsWithoutROAS.length} campaigns lacking revenue or ROAS tracking`,
            characteristics: [
                `Total Campaigns: ${campaignsWithoutROAS.length.toLocaleString('en-US')}`,
                `Average Cost: €${avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                "No ROAS data available",
                "Missing revenue attribution",
                "Tracking issues possible"
            ],
            recommendation:
                "Verify tracking setup and ensure proper revenue attribution. These campaigns may be performing but lack visibility.",
            campaigns: campaignsWithoutROAS.slice(0, 10).map((c) => ({
                name: c.campaign,
                cost: safeFloat(c.cost) || 0,
                roas: null,
            })),
        });
    }

    return clusters;
}
