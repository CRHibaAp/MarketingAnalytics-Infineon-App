import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.79.0";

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
        const { productName, productDescription, metrics } = await req.json();

        if (!productName) {
            return new Response(
                JSON.stringify({ success: false, error: 'Product name is required' }),
                { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
        }

        const productData = {
            product_name: productName,
            description: productDescription,
            metrics: metrics || {}
        };

        const competitorNames = getDefaultCompetitors();
        const intelligenceRecords = [];

        for (const competitorName of competitorNames) {
            const intelligence = generateCompetitiveIntelligence(productData, competitorName);
            intelligenceRecords.push({
                competitor_name: competitorName,
                strengths: intelligence.strengths,
                weaknesses: intelligence.weaknesses,
                market_position: intelligence.marketPosition,
                our_advantages: intelligence.ourAdvantages,
                recommendations: intelligence.recommendations
            });
        }

        return new Response(
            JSON.stringify({ success: true, intelligence: intelligenceRecords }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    } catch (error) {
        console.error('Error generating competitive intelligence:', error);
        return new Response(
            JSON.stringify({ success: false, error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});

function getDefaultCompetitors(): string[] {
    return ['Texas Instruments', 'STMicroelectronics', 'NXP Semiconductors'];
}

function generateCompetitiveIntelligence(productData: any, competitorName: string) {
    return {
        strengths: [
            `${competitorName} has strong brand recognition in the semiconductor industry`,
            'Established customer base with proven track record',
            'Wide product portfolio across multiple segments',
            'Global manufacturing and distribution network'
        ],
        weaknesses: [
            'Higher pricing compared to market average',
            'Longer lead times for custom solutions',
            'Limited flexibility in small volume orders',
            'Complex ordering and qualification processes'
        ],
        marketPosition: `${competitorName} is positioned as a major semiconductor provider with significant market share, targeting automotive, industrial, and consumer electronics segments.`,
        ourAdvantages: [
            `Infineon's ${productData.product_name} offers superior performance-to-cost ratio`,
            'Industry-leading reliability with comprehensive quality certifications',
            'Faster time-to-market with extensive development resources',
            'Flexible ordering options for both high and low volumes',
            'Dedicated technical support and application engineering'
        ],
        recommendations: `Position Infineon against ${competitorName} by emphasizing superior technical support, faster delivery times, and better value proposition. Target customers frustrated with long lead times and inflexible ordering minimums. Highlight Infineon's commitment to innovation and customer success.`
    };
}
