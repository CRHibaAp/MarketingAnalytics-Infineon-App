import { supabase } from '../lib/supabase';

/**
 * Comprehensive Platform Analysis
 * Calculates actual metrics from Lexora platform data
 */
export async function analyzePlatformMetrics() {
  try {
    // Fetch all data
    const [campaignsResult, keywordsResult, locationsResult, adsResult] = await Promise.all([
      supabase.from('campaigns').select('*'),
      supabase.from('keywords').select('*'),
      supabase.from('locations').select('*'),
      supabase.from('ads').select('*')
    ]);

    const campaigns = campaignsResult.data || [];
    const keywords = keywordsResult.data || [];
    const locations = locationsResult.data || [];
    const ads = adsResult.data || [];

    // ============================================
    // 1. CURRENT ROAS ANALYSIS
    // ============================================
    const totalCost = campaigns.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);
    const totalRevenue = campaigns.reduce((sum, c) => sum + (parseFloat(c.revenue) || 0), 0);
    const currentROAS = totalCost > 0 ? totalRevenue / totalCost : 0;

    // Calculate ROAS by segments
    const campaignsWithROAS = campaigns.filter(c => c.roas && parseFloat(c.roas) > 0);
    const avgROAS = campaignsWithROAS.length > 0
      ? campaignsWithROAS.reduce((sum, c) => sum + parseFloat(c.roas), 0) / campaignsWithROAS.length
      : 0;

    // Identify performance segments
    const negativeROAS = campaigns.filter(c => {
      const roas = parseFloat(c.roas) || 0;
      const cost = parseFloat(c.cost) || 0;
      return roas > 0 && roas < 1.0 && cost > 0;
    });
    
    const lowROAS = campaigns.filter(c => {
      const roas = parseFloat(c.roas) || 0;
      const cost = parseFloat(c.cost) || 0;
      return roas >= 1.0 && roas < 1.5 && cost > 0;
    });

    const mediumROAS = campaigns.filter(c => {
      const roas = parseFloat(c.roas) || 0;
      const cost = parseFloat(c.cost) || 0;
      return roas >= 1.5 && roas < 2.5 && cost > 0;
    });

    const highROAS = campaigns.filter(c => {
      const roas = parseFloat(c.roas) || 0;
      const cost = parseFloat(c.cost) || 0;
      return roas >= 2.5 && cost > 0;
    });

    const negativeROASSpend = negativeROAS.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);
    const lowROASSpend = lowROAS.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);
    const mediumROASSpend = mediumROAS.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);
    const highROASSpend = highROAS.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);

    const avgHighROAS = highROAS.length > 0
      ? highROAS.reduce((sum, c) => sum + parseFloat(c.roas), 0) / highROAS.length
      : 0;

    // Calculate optimized ROAS
    const optimizedSpend = totalCost - negativeROASSpend - (lowROASSpend * 0.5);
    const optimizedRevenue = (mediumROASSpend * 2.0) + (highROASSpend * avgHighROAS) + (lowROASSpend * 0.5 * 1.8);
    const optimizedROAS = optimizedSpend > 0 ? optimizedRevenue / optimizedSpend : 0;
    const roasUplift = currentROAS > 0 ? ((optimizedROAS - currentROAS) / currentROAS) * 100 : 0;

    // ============================================
    // 2. COST PER CONVERSION ANALYSIS
    // ============================================
    const totalConversions = campaigns.reduce((sum, c) => sum + (parseFloat(c.conversions) || 0), 0);
    const currentCostPerConversion = totalConversions > 0 ? totalCost / totalConversions : 0;

    // Calculate cost per conversion by segment
    const campaignsWithConversions = campaigns.filter(c => parseFloat(c.conversions) > 0);
    const costPerConversionByCampaign = campaignsWithConversions.map(c => ({
      campaign: c.campaign || c.campaigns || 'Unknown',
      cost: parseFloat(c.cost) || 0,
      conversions: parseFloat(c.conversions) || 0,
      costPerConversion: (parseFloat(c.cost) || 0) / (parseFloat(c.conversions) || 1)
    }));

    costPerConversionByCampaign.sort((a, b) => b.costPerConversion - a.costPerConversion);
    
    const top20Percent = Math.ceil(costPerConversionByCampaign.length * 0.2);
    const worstPerformers = costPerConversionByCampaign.slice(0, top20Percent);
    const bestPerformers = costPerConversionByCampaign.slice(-top20Percent);

    const worstCostPerConv = worstPerformers.length > 0
      ? worstPerformers.reduce((sum, c) => sum + c.costPerConversion, 0) / worstPerformers.length
      : 0;

    const bestCostPerConv = bestPerformers.length > 0
      ? bestPerformers.reduce((sum, c) => sum + c.costPerConversion, 0) / bestPerformers.length
      : 0;

    const worstSpend = worstPerformers.reduce((sum, c) => sum + c.cost, 0);
    const optimizedCostPerConversion = (totalCost - worstSpend) / (totalConversions - worstPerformers.reduce((sum, c) => sum + c.conversions, 0));
    const reductionPercentage = currentCostPerConversion > 0 
      ? ((currentCostPerConversion - optimizedCostPerConversion) / currentCostPerConversion) * 100 
      : 0;

    // ============================================
    // 3. CONVERSION EFFICIENCY ANALYSIS
    // ============================================
    const totalClicks = campaigns.reduce((sum, c) => sum + (parseInt(c.clicks) || 0), 0);
    const currentConversionRate = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;

    // Calculate conversion rate by campaign
    const conversionRates = campaigns
      .filter(c => parseInt(c.clicks) > 0)
      .map(c => ({
        campaign: c.campaign || c.campaigns || 'Unknown',
        clicks: parseInt(c.clicks) || 0,
        conversions: parseFloat(c.conversions) || 0,
        conversionRate: (parseFloat(c.conversions) || 0) / (parseInt(c.clicks) || 1) * 100,
        cost: parseFloat(c.cost) || 0
      }));

    conversionRates.sort((a, b) => a.conversionRate - b.conversionRate);
    
    const bottom50Percent = Math.ceil(conversionRates.length * 0.5);
    const lowEfficiency = conversionRates.slice(0, bottom50Percent);
    const highEfficiency = conversionRates.slice(-bottom50Percent);

    const avgLowEfficiency = lowEfficiency.length > 0
      ? lowEfficiency.reduce((sum, c) => sum + c.conversionRate, 0) / lowEfficiency.length
      : 0;

    const avgHighEfficiency = highEfficiency.length > 0
      ? highEfficiency.reduce((sum, c) => sum + c.conversionRate, 0) / highEfficiency.length
      : 0;

    // Calculate optimized conversion rate
    const highEfficiencyClicks = highEfficiency.reduce((sum, c) => sum + c.clicks, 0);
    const optimizedConversionRate = highEfficiencyClicks > 0
      ? (highEfficiency.reduce((sum, c) => sum + c.conversions, 0) / highEfficiencyClicks) * 100
      : 0;

    const efficiencyImprovement = currentConversionRate > 0
      ? ((optimizedConversionRate - currentConversionRate) / currentConversionRate) * 100
      : 0;

    // ============================================
    // 4. PROFIT UPLIFT ANALYSIS
    // ============================================
    const currentProfit = totalRevenue - totalCost;
    const currentProfitMargin = totalCost > 0 ? (currentProfit / totalCost) * 100 : 0;

    // Calculate optimized profit
    const optimizedProfit = optimizedRevenue - optimizedSpend;
    const profitUplift = currentProfit > 0 ? ((optimizedProfit - currentProfit) / currentProfit) * 100 : 0;

    // ============================================
    // 5. GEOGRAPHIC CONVERSION QUALITY ANALYSIS
    // ============================================
    const locationMetrics = locations
      .filter(l => parseInt(l.clicks) > 0)
      .map(l => ({
        location: l.location || 'Unknown',
        clicks: parseInt(l.clicks) || 0,
        conversions: parseFloat(l.conversions) || 0,
        cost: parseFloat(l.cost) || 0,
        roas: parseFloat(l.roas) || 0,
        conversionRate: (parseFloat(l.conversions) || 0) / (parseInt(l.clicks) || 1) * 100
      }));

    locationMetrics.sort((a, b) => a.conversionRate - b.conversionRate);

    const top20PercentLocations = Math.ceil(locationMetrics.length * 0.2);
    const topLocations = locationMetrics.slice(-top20PercentLocations);
    const bottomLocations = locationMetrics.slice(0, locationMetrics.length - top20PercentLocations);

    const avgTopLocationQuality = topLocations.length > 0
      ? topLocations.reduce((sum, l) => sum + l.conversionRate, 0) / topLocations.length
      : 0;

    const avgBottomLocationQuality = bottomLocations.length > 0
      ? bottomLocations.reduce((sum, l) => sum + l.conversionRate, 0) / bottomLocations.length
      : 0;

    const currentAvgLocationQuality = locationMetrics.length > 0
      ? locationMetrics.reduce((sum, l) => sum + l.conversionRate, 0) / locationMetrics.length
      : 0;

    // Calculate optimized quality (focusing on top 20%)
    const topLocationClicks = topLocations.reduce((sum, l) => sum + l.clicks, 0);
    const optimizedLocationQuality = topLocationClicks > 0
      ? (topLocations.reduce((sum, l) => sum + l.conversions, 0) / topLocationClicks) * 100
      : 0;

    const qualityImprovement = currentAvgLocationQuality > 0
      ? ((optimizedLocationQuality - currentAvgLocationQuality) / currentAvgLocationQuality) * 100
      : 0;

    // ============================================
    // 6. WASTE IDENTIFICATION
    // ============================================
    // Bot traffic waste (conversions > clicks)
    const botTrafficCampaigns = campaigns.filter(c => {
      const conversions = parseFloat(c.conversions) || 0;
      const clicks = parseInt(c.clicks) || 0;
      return conversions > clicks && clicks > 0;
    });

    const botTrafficWaste = botTrafficCampaigns.reduce((sum, c) => {
      const conversions = parseFloat(c.conversions) || 0;
      const clicks = parseInt(c.clicks) || 0;
      const cost = parseFloat(c.cost) || 0;
      const difference = conversions - clicks;
      if (conversions > 0) {
        return sum + (cost * (difference / conversions));
      }
      return sum;
    }, 0);

    // Negative ROAS waste
    const negativeROASWaste = negativeROASSpend;

    // Zero conversion waste
    const zeroConversionCampaigns = campaigns.filter(c => {
      const conversions = parseFloat(c.conversions) || 0;
      const cost = parseFloat(c.cost) || 0;
      return conversions === 0 && cost > 1000;
    });
    const zeroConversionWaste = zeroConversionCampaigns.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);

    // Low engagement high cost waste
    const lowEngagementWaste = campaigns
      .filter(c => {
        const engagementRate = parseFloat(c.engagementrate) || 0;
        const cost = parseFloat(c.cost) || 0;
        return engagementRate < 1 && cost > 5000;
      })
      .reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);

    const totalWaste = botTrafficWaste + negativeROASWaste + zeroConversionWaste + lowEngagementWaste;

    // ============================================
    // 7. REVENUE UPSIDE ANALYSIS
    // ============================================
    // Near-term (3-6 months) - reallocation and optimization
    const nearTermAdditionalRevenue = (totalWaste * optimizedROAS) + (highROASSpend * 0.5 * avgHighROAS);
    const nearTermRevenueUpside = nearTermAdditionalRevenue;

    // Scalable (12-24 months) - full optimization and scaling
    const scalableSpend = totalCost; // Assuming same spend but optimized
    const scalableRevenue = scalableSpend * optimizedROAS;
    const scalableRevenueUpside = scalableRevenue - totalRevenue;

    return {
      // Data counts
      dataCounts: {
        campaigns: campaigns.length,
        keywords: keywords.length,
        locations: locations.length,
        ads: ads.length
      },
      // ROAS Analysis
      roas: {
        current: currentROAS,
        optimized: optimizedROAS,
        uplift: roasUplift,
        avgROAS: avgROAS,
        segments: {
          negative: { count: negativeROAS.length, spend: negativeROASSpend },
          low: { count: lowROAS.length, spend: lowROASSpend },
          medium: { count: mediumROAS.length, spend: mediumROASSpend },
          high: { count: highROAS.length, spend: highROASSpend, avgROAS: avgHighROAS }
        }
      },
      // Cost Per Conversion
      costPerConversion: {
        current: currentCostPerConversion,
        optimized: optimizedCostPerConversion,
        reduction: reductionPercentage,
        worst: worstCostPerConv,
        best: bestCostPerConv,
        worstSpend: worstSpend
      },
      // Conversion Efficiency
      conversionEfficiency: {
        current: currentConversionRate,
        optimized: optimizedConversionRate,
        improvement: efficiencyImprovement,
        avgLow: avgLowEfficiency,
        avgHigh: avgHighEfficiency
      },
      // Profit
      profit: {
        current: currentProfit,
        optimized: optimizedProfit,
        uplift: profitUplift,
        margin: currentProfitMargin
      },
      // Geographic Quality
      geographic: {
        current: currentAvgLocationQuality,
        optimized: optimizedLocationQuality,
        improvement: qualityImprovement,
        avgTop: avgTopLocationQuality,
        avgBottom: avgBottomLocationQuality,
        topLocationsCount: topLocations.length
      },
      // Waste
      waste: {
        total: totalWaste,
        botTraffic: { amount: botTrafficWaste, count: botTrafficCampaigns.length },
        negativeROAS: { amount: negativeROASWaste, count: negativeROAS.length },
        zeroConversion: { amount: zeroConversionWaste, count: zeroConversionCampaigns.length },
        lowEngagement: { amount: lowEngagementWaste }
      },
      // Revenue Upside
      revenueUpside: {
        current: totalRevenue,
        nearTerm: nearTermRevenueUpside,
        scalable: scalableRevenueUpside,
        nearTermTotal: totalRevenue + nearTermRevenueUpside,
        scalableTotal: scalableRevenue
      },
      // Totals
      totals: {
        cost: totalCost,
        revenue: totalRevenue,
        conversions: totalConversions,
        clicks: totalClicks
      }
    };
  } catch (error) {
    console.error('Error analyzing platform metrics:', error);
    throw error;
  }
}
