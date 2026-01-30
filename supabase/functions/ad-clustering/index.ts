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
        const csvUrl = "https://marketinganalytics-infineon-app.vercel.app/data/Clustering/ads_original_with_clusters.csv";
        const response = await fetch(csvUrl);
        const csvText = await response.text();

        const lines = csvText.split('\n');
        const headers = lines[0].split(',');
        const clusterIndex = headers.length - 1; // Last column is cluster

        const clusterData: { [key: string]: any[] } = {};

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const values = line.split(',');
            const cluster = values[clusterIndex];

            if (!clusterData[cluster]) {
                clusterData[cluster] = [];
            }

            const row: any = {};
            headers.forEach((header, index) => {
                row[header] = values[index];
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
            "2": {
                name: "Efficient Performers",
                description: "Cost-effective ads with solid returns",
                characteristics: ["Above-median ROAS", "Below-average cost", "Scalable performance"],
                recommendation: "Test budget increases"
            },
            "1": {
                name: "High Click-Through Winners",
                description: "Ads with strong engagement and high CTR",
                characteristics: ["CTR above 2%", "Strong audience interest", "Compelling ad creative"],
                recommendation: "Optimize landing pages and conversion funnels"
            },
            "3": {
                name: "Needs Improvement",
                description: "Ads with significant spend but underperforming returns",
                characteristics: ["ROAS below threshold", "Above-median spend", "Poor conversion efficiency"],
                recommendation: "Pause or redesign these ads"
            },
            "4": {
                name: "High Investment Ads",
                description: "Ads with substantial budget commitment",
                characteristics: ["Major budget commitment", "Strategic importance", "Requires close monitoring"],
                recommendation: "Review performance carefully"
            },
            "5": {
                name: "Testing & Low Budget",
                description: "Ads with minimal spend or in testing phase",
                characteristics: ["Spend below threshold", "Early stage testing", "Limited data available"],
                recommendation: "Allow more time to gather data"
            },
            "6": {
                name: "Insufficient Revenue Data",
                description: "Ads lacking revenue or ROAS tracking",
                characteristics: ["No ROAS data available", "Missing revenue attribution", "Tracking issues possible"],
                recommendation: "Verify tracking setup and ensure proper revenue attribution"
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
