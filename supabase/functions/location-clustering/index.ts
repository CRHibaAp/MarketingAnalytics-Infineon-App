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
        let locations: any[];

        if (body.locations && Array.isArray(body.locations) && body.locations.length > 0) {
            locations = body.locations;
        } else {
            const supabase = createClient(
                Deno.env.get("SUPABASE_URL")!,
                Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
            );

            const { data, error } = await supabase
                .from("locations")
                .select("*");

            if (error) throw error;
            locations = data || [];
        }

        const clusters = analyzeLocations(locations);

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

function analyzeLocations(locations: any[]) {
    const clusters = [];

    if (locations.length === 0) return clusters;

    const safeFloat = (val: any) => {
        const num = parseFloat(val);
        return isNaN(num) ? null : num;
    };

    const locationsWithROAS = locations.filter(loc => safeFloat(loc.roas) !== null && safeFloat(loc.roas)! > 0);
    const costs = locations.map(loc => safeFloat(loc.cost) || 0).filter(c => c > 0);
    const roasValues = locationsWithROAS.map(loc => safeFloat(loc.roas)!).filter(r => r > 0);

    const medianCost = costs.length > 0 ? costs.sort((a, b) => a - b)[Math.floor(costs.length / 2)] : 200;
    const medianROAS = roasValues.length > 0 ? roasValues.sort((a, b) => a - b)[Math.floor(roasValues.length / 2)] : 2;
    const avgCost = costs.length > 0 ? costs.reduce((a, b) => a + b, 0) / costs.length : 200;

    const highPerformers = locationsWithROAS.filter(
        (loc) => {
            const roas = safeFloat(loc.roas)!;
            const cost = safeFloat(loc.cost) || 0;
            return roas > Math.max(medianROAS * 1.3, 2.5) && cost > medianCost;
        }
    );

    const lowCostHighROAS = locationsWithROAS.filter(
        (loc) => {
            const roas = safeFloat(loc.roas)!;
            const cost = safeFloat(loc.cost) || 0;
            return roas > medianROAS && cost < medianCost && cost > 50;
        }
    );

    const needsOptimization = locationsWithROAS.filter(
        (loc) => {
            const roas = safeFloat(loc.roas)!;
            const cost = safeFloat(loc.cost) || 0;
            return roas < Math.min(medianROAS * 0.7, 1.5) && cost > medianCost * 0.5;
        }
    );

    const testingPhase = locations.filter(
        (loc) => {
            const cost = safeFloat(loc.cost) || 0;
            const clicks = safeFloat(loc.clicks) || 0;
            return cost < medianCost * 0.5 || clicks < 50;
        }
    );

    if (highPerformers.length > 0) {
        const avgROAS = highPerformers.reduce((sum, loc) => sum + safeFloat(loc.roas)!, 0) / highPerformers.length;
        const totalSpend = highPerformers.reduce((sum, loc) => sum + (safeFloat(loc.cost) || 0), 0);
        clusters.push({
            name: "High-Performing Locations",
            description: `${highPerformers.length} locations with strong ROAS (avg: ${avgROAS.toFixed(2)}) and €${totalSpend.toFixed(0)} total spend`,
            characteristics: [
                `ROAS above ${Math.max(medianROAS * 1.3, 2.5).toFixed(1)}`,
                "Above-median budget allocation",
                "Proven revenue generators",
                "Scale-ready markets",
            ],
            recommendation:
                "Increase budget allocation to these locations. They're delivering strong returns and can likely handle increased investment.",
            campaigns: highPerformers.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: safeFloat(loc.cost) || 0,
                roas: safeFloat(loc.roas),
            })),
        });
    }

    if (lowCostHighROAS.length > 0) {
        const avgROAS = lowCostHighROAS.reduce((sum, loc) => sum + safeFloat(loc.roas)!, 0) / lowCostHighROAS.length;
        clusters.push({
            name: "Efficient Markets",
            description: `${lowCostHighROAS.length} cost-effective locations (avg ROAS: ${avgROAS.toFixed(2)})`,
            characteristics: [
                "Below-median spend levels",
                `Above-median ROAS (>${medianROAS.toFixed(1)})`,
                "Cost-efficient performance",
                "Growth opportunities",
            ],
            recommendation:
                "Test increased budgets in these locations. They show strong efficiency and could scale effectively with more investment.",
            campaigns: lowCostHighROAS.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: safeFloat(loc.cost) || 0,
                roas: safeFloat(loc.roas),
            })),
        });
    }

    if (needsOptimization.length > 0) {
        const totalWaste = needsOptimization.reduce((sum, loc) => sum + (safeFloat(loc.cost) || 0), 0);
        clusters.push({
            name: "Needs Optimization",
            description: `${needsOptimization.length} locations with €${totalWaste.toFixed(0)} spend but underperforming returns`,
            characteristics: [
                "Above-median budget allocation",
                `ROAS below ${Math.min(medianROAS * 0.7, 1.5).toFixed(1)}`,
                "Potential efficiency issues",
                "Requires immediate attention",
            ],
            recommendation:
                "Review targeting, ad creative, and bidding strategies. Consider reducing spend until ROAS improves or pause underperformers.",
            campaigns: needsOptimization.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: safeFloat(loc.cost) || 0,
                roas: safeFloat(loc.roas),
            })),
        });
    }

    if (testingPhase.length > 0) {
        clusters.push({
            name: "Testing Phase / Low Priority",
            description: `${testingPhase.length} locations with limited engagement or minimal spend`,
            characteristics: [
                `Spend below €${(medianCost * 0.5).toFixed(0)}`,
                "Limited traffic data",
                "Early-stage testing",
                "Lower priority markets",
            ],
            recommendation:
                "Monitor performance before scaling. Consider consolidating or pausing locations that show no improvement over time.",
            campaigns: testingPhase.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: safeFloat(loc.cost) || 0,
                roas: safeFloat(loc.roas),
            })),
        });
    }

    return clusters;
}
