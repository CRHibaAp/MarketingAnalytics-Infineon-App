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
        const csvUrl = "https://marketinganalytics-infineon-app.vercel.app/data/Clustering/keywords_original_with_clusters.csv";
        const response = await fetch(csvUrl);
        const csvText = await response.text();

        const lines = csvText.split('\n');
        const headers = lines[0].split(',');
        const clusterIndex = headers.length - 1;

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

        const clusterNames: { [key: string]: { name: string, description: string, characteristics: string[], recommendation: string } } = {
            "0": {
                name: "High-Value Keywords",
                description: "Top-performing keywords with proven revenue generation",
                characteristics: ["High ROAS", "Above-median budget allocation", "Proven revenue generators", "Scalable performance"],
                recommendation: "Maintain or increase bids on these keywords"
            },
            "1": {
                name: "Rising Stars",
                description: "Efficient keywords with growth potential and high engagement",
                characteristics: ["Above-median ROAS", "Below-median spend levels", "High engagement rates", "Expansion opportunities"],
                recommendation: "Gradually increase budgets for these keywords"
            },
            "2": {
                name: "Volume Drivers",
                description: "Keywords generating substantial conversion volume",
                characteristics: ["High conversion volume", "Substantial click traffic", "Reliable performance", "Core business terms"],
                recommendation: "Protect these keywords with competitive bids"
            },
            "3": {
                name: "Optimization Needed",
                description: "Keywords with significant spend but underperforming returns",
                characteristics: ["ROAS below threshold", "Above-median spend levels", "Efficiency concerns", "Immediate action required"],
                recommendation: "Lower bids, improve ad relevance, or pause these keywords"
            },
            "4": {
                name: "Testing Phase",
                description: "New or low-volume keywords under evaluation",
                characteristics: ["Low spend levels", "Early-stage testing", "Limited traffic", "Evaluation in progress"],
                recommendation: "Continue monitoring for 2-4 weeks"
            }
        };

        Object.keys(clusterData).forEach(clusterId => {
            const keywords = clusterData[clusterId];
            const clusterInfo = clusterNames[clusterId] || {
                name: `Cluster ${clusterId}`,
                description: `${keywords.length} keywords in this cluster`,
                characteristics: ["TBD"],
                recommendation: "Review performance"
            };

            clusters.push({
                name: clusterInfo.name,
                description: clusterInfo.description,
                characteristics: clusterInfo.characteristics,
                recommendation: clusterInfo.recommendation,
                campaigns: keywords.slice(0, 10).map((kw: any) => ({
                    name: kw.keyword || kw.keyword_id,
                    cost: parseFloat(kw.cost) || 0,
                    roas: parseFloat(kw.roas) || null,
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
