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
        const csvUrl = "https://marketinganalytics-infineon-app.vercel.app/data/Clustering/ads_original_with_clusters.csv";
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

        // Define cluster mappings based on your data
        const clusterNames: { [key: string]: { name: string, description: string, characteristics: string[], recommendation: string } } = {
            "0": {
                name: "Top Performing Ads",
                description: "High-performing ads with exceptional ROAS",
                characteristics: ["ROAS above threshold", "High returns", "Proven performance"],
                recommendation: "Maintain and increase budget allocation"
            },
            "1": {
                name: "High Click-Through Winners",
                description: "Ads with strong engagement and high CTR",
                characteristics: ["CTR above 2%", "Strong audience interest", "Compelling ad creative"],
                recommendation: "Optimize landing pages and conversion funnels"
            },
            "2": {
                name: "Efficient Performers",
                description: "Cost-effective ads with solid returns",
                characteristics: ["Above-median ROAS", "Below-average cost", "Scalable performance"],
                recommendation: "Test budget increases"
            }
        };

        Object.keys(clusterData).forEach(clusterId => {
            const ads = clusterData[clusterId];
            const clusterInfo = clusterNames[clusterId] || {
                name: `Cluster ${clusterId}`,
                description: `${ads.length} ads in this cluster`,
                characteristics: ["TBD"],
                recommendation: "Review performance"
            };

            clusters.push({
                name: clusterInfo.name,
                description: clusterInfo.description,
                characteristics: clusterInfo.characteristics,
                recommendation: clusterInfo.recommendation,
                campaigns: ads.slice(0, 10).map((ad: any) => ({
                    name: ad.ad_name || ad.ad_group,
                    cost: parseFloat(ad.cost) || 0,
                    roas: parseFloat(ad.roas) || null,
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
