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
        const csvUrl = "https://marketinganalytics-infineon-app.vercel.app/data/Clustering/campaigns_original_with_clusters.csv";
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
                name: "Needs Improvement",
                description: "Campaigns with significant spend but underperforming returns",
                characteristics: ["ROAS below threshold", "Poor conversion efficiency", "Requires attention"],
                recommendation: "Pause or redesign these campaigns"
            },
            "1": {
                name: "Top Performing Campaigns",
                description: "Campaigns delivering exceptional ROAS",
                characteristics: ["Highest returns in portfolio", "Proven performance", "Scale-ready"],
                recommendation: "Maintain and increase budget allocation"
            },
            "2": {
                name: "High Click-Through Campaigns",
                description: "Campaigns with strong engagement and high CTR",
                characteristics: ["CTR above 2%", "Strong audience interest", "Compelling messaging"],
                recommendation: "Optimize landing pages and conversion funnels"
            },
            "3": {
                name: "Efficient Performers",
                description: "Cost-effective campaigns with solid returns",
                characteristics: ["Above-median ROAS", "Below-average cost", "Scalable performance"],
                recommendation: "Test budget increases"
            },
            "4": {
                name: "High Investment Campaigns",
                description: "Campaigns with substantial budget commitment",
                characteristics: ["Major budget commitment", "Strategic importance", "Requires close monitoring"],
                recommendation: "Review performance carefully"
            },
            "5": {
                name: "Testing & Low Budget",
                description: "Campaigns with minimal spend or in testing phase",
                characteristics: ["Early stage testing", "Limited data available", "Potential for scaling"],
                recommendation: "Allow more time to gather data"
            },
            "6": {
                name: "Insufficient Revenue Data",
                description: "Campaigns lacking revenue or ROAS tracking",
                characteristics: ["No ROAS data available", "Missing revenue attribution", "Tracking issues"],
                recommendation: "Verify tracking setup"
            },
            "7": {
                name: "Moderate Performers",
                description: "Campaigns with moderate performance metrics",
                characteristics: ["Balanced cost and returns", "Stable performance", "Room for optimization"],
                recommendation: "Monitor and optimize incrementally"
            },
            "8": {
                name: "Underperforming Campaigns",
                description: "Campaigns with low engagement and poor metrics",
                characteristics: ["Low CTR and conversions", "High cost per acquisition", "Needs significant changes"],
                recommendation: "Reevaluate targeting and creative"
            },
            "9": {
                name: "High Potential Campaigns",
                description: "Campaigns showing early signs of success",
                characteristics: ["Improving metrics", "Growing engagement", "Scalable with adjustments"],
                recommendation: "Increase budget gradually and monitor closely"
            }
        };

        Object.keys(clusterData).forEach(clusterId => {
            const campaigns = clusterData[clusterId];
            const clusterInfo = clusterNames[clusterId] || {
                name: `Cluster ${clusterId}`,
                description: `${campaigns.length} campaigns in this cluster`,
                characteristics: ["TBD"],
                recommendation: "Review performance"
            };

            clusters.push({
                name: clusterInfo.name,
                description: clusterInfo.description,
                characteristics: clusterInfo.characteristics,
                recommendation: clusterInfo.recommendation,
                campaigns: campaigns.slice(0, 10).map((c: any) => ({
                    name: c.campaign,
                    cost: parseFloat(c.cost) || 0,
                    roas: parseFloat(c.roas) || null,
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
