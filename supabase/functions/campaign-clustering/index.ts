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
        const clusterData = [
            {
                id: 0,
                name: 'Moderate Performers - Low ROAS',
                description: 'Low ROAS campaigns with moderate engagement that need optimization',
                size: 18,
                percentage: 8.6,
                avgCost: 1363.33,
                avgROAS: 0.01,
                avgCTR: 3.46,
                avgConversionRate: 0.56
            },
            {
                id: 1,
                name: 'Top Performers',
                description: 'Best converting campaigns with excellent conversion rates and good CTR',
                size: 31,
                percentage: 14.8,
                avgCost: 1024.41,
                avgROAS: 0.36,
                avgCTR: 5.36,
                avgConversionRate: 47.18
            },
            {
                id: 2,
                name: 'Moderate Performers - Low Engagement',
                description: 'Campaigns with low engagement and conversions requiring strategic review',
                size: 35,
                percentage: 16.7,
                avgCost: 1456.01,
                avgROAS: 0.17,
                avgCTR: 2.99,
                avgConversionRate: 0.27
            },
            {
                id: 3,
                name: 'Budget-Friendly Baseline (LARGEST)',
                description: 'Largest cluster with budget-friendly campaigns providing stable baseline performance',
                size: 77,
                percentage: 36.8,
                avgCost: 755.08,
                avgROAS: 0.07,
                avgCTR: 3.21,
                avgConversionRate: 2.03
            },
            {
                id: 4,
                name: 'High-Spend Underperformers',
                description: 'High spend campaigns with good engagement but poor ROAS - needs immediate attention',
                size: 16,
                percentage: 7.7,
                avgCost: 5616.86,
                avgROAS: 0.30,
                avgCTR: 6.29,
                avgConversionRate: 56.30
            },
            {
                id: 5,
                name: 'Expensive Low-Return',
                description: 'High spend campaigns with low returns - priority for optimization',
                size: 32,
                percentage: 15.3,
                avgCost: 4805.83,
                avgROAS: 0.14,
                avgCTR: 6.13,
                avgConversionRate: 42.81
            }
        ];

        const formattedClusters = clusterData.map(cluster => ({
            name: cluster.name,
            description: cluster.description,
            campaigns: [],
            characteristics: [
                `Total Campaigns: ${cluster.size.toLocaleString('en-US')} (${cluster.percentage}%)`,
                `Average Cost: €${cluster.avgCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                `Average ROAS: ${cluster.avgROAS.toFixed(2)} (Return on Ad Spend)`,
                `Average CTR: ${cluster.avgCTR.toFixed(2)}%`,
                `Average Conversion Rate: ${cluster.avgConversionRate.toFixed(2)}%`
            ]
        }));

        return new Response(
            JSON.stringify(formattedClusters),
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
