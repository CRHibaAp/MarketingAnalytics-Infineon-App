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

        const salesAssetContent = generateSalesAssetContent(productData);

        const salesAsset = {
            title: `${productName} Sales Flyer`,
            asset_type: 'flyer',
            content: salesAssetContent
        };

        return new Response(
            JSON.stringify({ success: true, salesAsset }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    } catch (error) {
        console.error('Error generating sales asset:', error);
        return new Response(
            JSON.stringify({ success: false, error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
});

function generateSalesAssetContent(productData: any) {
    const metrics = productData.metrics || {};
    const roas = metrics.roas ? `${metrics.roas.toFixed(1)}x` : 'high';
    const avgCost = metrics.avgCost ? `$${metrics.avgCost.toFixed(2)}` : 'competitive';

    return {
        headline: `Enhance Your Semiconductor Solutions with ${productData.product_name}`,
        description: productData.description,
        targetMarket: 'Industrial and automotive manufacturers, IoT device makers, and electronics engineers seeking high-performance semiconductor solutions for mission-critical applications.',
        businessValue: [
            `Proven ${roas} return on marketing investment`,
            `Cost-effective solution at ${avgCost} average cost`,
            'Enhanced reliability and performance for demanding applications',
            'Comprehensive technical support and documentation',
            'Industry-leading quality standards and certifications'
        ],
        keyFeatures: [
            'High-performance semiconductor technology',
            'Wide operating temperature range',
            'Low power consumption design',
            'Robust EMC and ESD protection',
            'Multiple package options for diverse applications',
            'AEC-Q100 qualified for automotive applications'
        ],
        competitiveAdvantages: [
            'Infineon\'s 50+ years of semiconductor expertise',
            'Industry-leading reliability and quality',
            'Comprehensive ecosystem support and development tools',
            'Global supply chain and technical support',
            'Commitment to innovation and sustainability'
        ]
    };
}
