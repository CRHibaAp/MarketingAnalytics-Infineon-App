import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { parse } from "https://deno.land/std@0.224.0/csv/mod.ts";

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
        const csvUrl = "https://marketinganalytics-infineon-app.vercel.app/data/Clustering/locations_original_with_clusters.csv";
        const response = await fetch(csvUrl);
        const csvText = await response.text();

        const records = parse(csvText, { skipFirstRow: false });
        const headers = records[0];
        const clusterIndex = headers.length - 1;

        const clusterData: { [key: string]: any[] } = {};

        for (let i = 1; i < records.length; i++) {
            const record = records[i];
            const cluster = record[clusterIndex];

            if (!clusterData[cluster]) {
                clusterData[cluster] = [];
            }

            const row: any = {};
            headers.forEach((header: string, index: number) => {
                row[header] = record[index];
            });
            clusterData[cluster].push(row);
        }

        const clusters = [];

        const clusterNames: { [key: string]: { name: string, description: string, characteristics: string[], recommendation: string } } = {
            "0": {
                name: "High-Performing Locations",
                description: "Locations with strong ROAS and significant investment",
                characteristics: ["High ROAS", "Above-median budget allocation", "Proven revenue generators", "Scale-ready markets"],
                recommendation: "Increase budget allocation to these locations"
            },
            "1": {
                name: "Efficient Markets",
                description: "Cost-effective locations with solid returns",
                characteristics: ["Above-median ROAS", "Below-median spend levels", "Cost-efficient performance", "Growth opportunities"],
                recommendation: "Test increased budgets in these locations"
            },
            "2": {
                name: "Needs Optimization",
                description: "Locations with significant spend but underperforming returns",
                characteristics: ["Above-median budget allocation", "ROAS below threshold", "Potential efficiency issues", "Requires immediate attention"],
                recommendation: "Review targeting, ad creative, and bidding strategies"
            }
        };

        Object.keys(clusterData).forEach(clusterId => {
            const locations = clusterData[clusterId];
            const clusterInfo = clusterNames[clusterId] || {
                name: `Cluster ${clusterId}`,
                description: `${locations.length} locations in this cluster`,
                characteristics: ["TBD"],
                recommendation: "Review performance"
            };

            clusters.push({
                name: clusterInfo.name,
                description: clusterInfo.description,
                characteristics: clusterInfo.characteristics,
                recommendation: clusterInfo.recommendation,
                campaigns: locations.slice(0, 10).map((loc: any) => ({
                    name: loc.location,
                    cost: parseFloat(loc.cost) || 0,
                    roas: parseFloat(loc.roas) || null,
                })),
            });
        });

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
