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

        const { data: locations, error } = await supabase
            .from("locations")
            .select("*");

        if (error) throw error;

        const clusters = analyzeLocations(locations || []);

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

    const highPerformers = locations.filter(
        (loc) =>
            parseFloat(loc.roas) > 3 &&
            parseFloat(loc.cost) > 500
    );

    const lowCostHighROAS = locations.filter(
        (loc) =>
            parseFloat(loc.roas) > 2.5 &&
            parseFloat(loc.cost) < 500
    );

    const needsOptimization = locations.filter(
        (loc) =>
            parseFloat(loc.roas) < 1.5 &&
            parseFloat(loc.cost) > 300
    );

    const testingPhase = locations.filter(
        (loc) =>
            parseFloat(loc.cost) < 200 ||
            (parseFloat(loc.clicks) || 0) < 50
    );

    if (highPerformers.length > 0) {
        clusters.push({
            name: "High-Performing Locations",
            description: "Locations with strong ROAS and significant spend",
            characteristics: [
                "ROAS above 3.0",
                "Substantial budget allocation",
                "Proven revenue generators",
                "Scale-ready markets",
            ],
            recommendation:
                "Increase budget allocation to these locations. They're delivering strong returns and can likely handle increased investment.",
            campaigns: highPerformers.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: parseFloat(loc.cost) || 0,
                roas: parseFloat(loc.roas) || null,
            })),
        });
    }

    if (lowCostHighROAS.length > 0) {
        clusters.push({
            name: "Efficient Markets",
            description: "Cost-effective locations with strong performance",
            characteristics: [
                "Lower spend levels",
                "High engagement rates",
                "Strong ROAS performance",
                "Growth opportunities",
            ],
            recommendation:
                "Test increased budgets in these locations. They show strong efficiency and could scale effectively with more investment.",
            campaigns: lowCostHighROAS.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: parseFloat(loc.cost) || 0,
                roas: parseFloat(loc.roas) || null,
            })),
        });
    }

    if (needsOptimization.length > 0) {
        clusters.push({
            name: "Needs Optimization",
            description: "Locations with high spend but underperforming returns",
            characteristics: [
                "High budget allocation",
                "Below median ROAS",
                "Potential efficiency issues",
                "Requires immediate attention",
            ],
            recommendation:
                "Review targeting, ad creative, and bidding strategies. Consider reducing spend until ROAS improves or pause underperformers.",
            campaigns: needsOptimization.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: parseFloat(loc.cost) || 0,
                roas: parseFloat(loc.roas) || null,
            })),
        });
    }

    if (testingPhase.length > 0) {
        clusters.push({
            name: "Testing Phase / Low Priority",
            description: "Smaller locations with limited engagement",
            characteristics: [
                "Minimal budget allocation",
                "Limited traffic data",
                "Early-stage testing",
                "Lower priority markets",
            ],
            recommendation:
                "Monitor performance before scaling. Consider consolidating or pausing locations that show no improvement over time.",
            campaigns: testingPhase.slice(0, 10).map((loc) => ({
                name: loc.location,
                cost: parseFloat(loc.cost) || 0,
                roas: parseFloat(loc.roas) || null,
            })),
        });
    }

    return clusters;
}
