import { useState, useEffect } from 'react';
import { Search, Filter, Download, X, Info, Network } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatValue, formatBoolean } from '../utils/formatters';
import { loadCSV } from '../utils/csvLoader';
import './TableView.css';

function CampaignView({ selectedFilter, onClearFilter }) {
  const [campaigns, setCampaigns] = useState([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [clusters, setClusters] = useState([]);
  const [clusteringLoading, setClusteringLoading] = useState(false);
  const [expandedCluster, setExpandedCluster] = useState(null);
  const [insightsLoaded, setInsightsLoaded] = useState(false);
  const [representativeSamples, setRepresentativeSamples] = useState([]);
  const [samplesLoading, setSamplesLoading] = useState(false);

  const toggleSheetType = (type) => {
    setSelectedSheetTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const handleTooltipPosition = (e) => {
    const tooltip = e.currentTarget.querySelector('.metric-tooltip');
    if (tooltip) {
      const iconRect = e.currentTarget.getBoundingClientRect();

      tooltip.style.visibility = 'visible';
      tooltip.style.opacity = '0';
      tooltip.style.position = 'fixed';

      const tooltipRect = tooltip.getBoundingClientRect();
      const viewportWidth = window.innerWidth;

      let top = iconRect.top - tooltipRect.height - 12;
      let left = iconRect.left + (iconRect.width / 2) - (tooltipRect.width / 2);

      if (left + tooltipRect.width > viewportWidth - 20) {
        left = viewportWidth - tooltipRect.width - 20;
      }
      if (left < 20) {
        left = 20;
      }

      if (top < 20) {
        top = iconRect.bottom + 12;
      }

      tooltip.style.top = `${top}px`;
      tooltip.style.left = `${left}px`;
      tooltip.style.bottom = 'auto';
      tooltip.style.transform = 'none';
      tooltip.style.zIndex = '999999';

      setTimeout(() => {
        tooltip.style.opacity = '1';
      }, 10);
    }
  };

  const handleTooltipHide = (e) => {
    const tooltip = e.currentTarget.querySelector('.metric-tooltip');
    if (tooltip) {
      tooltip.style.opacity = '0';
      setTimeout(() => {
        tooltip.style.visibility = 'hidden';
      }, 200);
    }
  };

  useEffect(() => {
    loadCampaigns();

    // Auto-refresh every 30 seconds
    const refreshInterval = setInterval(() => {
      loadCampaigns();
    }, 30000);

    return () => clearInterval(refreshInterval);
  }, [selectedFilter]);

  useEffect(() => {
    if (selectedFilter && selectedFilter.type === 'campaign') {
      setSearchTerm(selectedFilter.value);
    }
  }, [selectedFilter]);

  useEffect(() => {
    filterCampaigns();
  }, [searchTerm, campaigns]);

  const loadCampaigns = async () => {
    try {
      let query = supabase
        .from('campaigns')
        .select('*')
        .order('cost', { ascending: false })
        .limit(50);

      if (selectedFilter && selectedFilter.type === 'campaign') {
        query = query.ilike('campaigns', `%${selectedFilter.value}%`);
      }

      const { data } = await query;

      const campaignArray = data?.map(c => ({
        name: c.campaigns || '',
        clicks: c.clicks ? parseFloat(c.clicks) : 0,
        cost: c.cost ? parseFloat(c.cost) : 0,
        avgCost: c.avg_cost ? parseFloat(c.avg_cost) : 0,
        conversions: c.conversions ? parseFloat(c.conversions) : 0,
        conversionValue: c.conversion_value ? parseFloat(c.conversion_value) : 0,
        interactions: c.interactions ? parseFloat(c.interactions) : 0,
        interactionsRate: c.interactions_rate ? parseFloat(c.interactions_rate) : 0,
        engagements: c.engagements ? parseFloat(c.engagements) : 0,
        engagementsRate: c.engagements_rate ? parseFloat(c.engagements_rate) : 0,
        ctr: c.ctr ? parseFloat(c.ctr) : 0,
        revenue: c.revenue ? parseFloat(c.revenue) : 0,
        avgCpc: c.avg_cpc ? parseFloat(c.avg_cpc) : 0,
        roas: c.roas ? parseFloat(c.roas) : 0,
        roi: c.roi ? parseFloat(c.roi) : 0
      })) || [];

      setCampaigns(campaignArray);
      setFilteredCampaigns(campaignArray);
    } catch (error) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCampaigns = () => {
    let filtered = campaigns;

    if (searchTerm) {
      filtered = filtered.filter(campaign =>
        campaign.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredCampaigns(filtered.slice(0, 50));
  };

  const handleExportCSV = () => {
    const headers = getColumnMetadata().map(col => col.label);
    const rows = filteredCampaigns.map(campaign => [
      campaign.name || '',
      campaign.clicks || 0,
      campaign.cost || 0,
      campaign.avgCost || 0,
      campaign.avgCpc || 0,
      campaign.conversions || 0,
      campaign.ctr || 0,
      campaign.interactions || 0,
      campaign.interactionsRate || 0,
      campaign.engagements || 0,
      campaign.engagementsRate || 0,
      campaign.revenue || 0
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `campaigns_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const clearFilters = () => {
    setSearchTerm('');
    if (onClearFilter) {
      onClearFilter();
    }
  };

  const handleClustering = async () => {
    setClusteringLoading(true);

    try {
      const csvUrl = `${window.location.origin}/data/Clustering/campaigns_original_with_clusters.csv`;
      const records = await loadCSV(csvUrl);

      if (records.length === 0) {
        throw new Error('No data loaded');
      }

      const headers = Object.keys(records[0]);
      const clusterIndex = headers.length - 1;
      const clusterKey = headers[clusterIndex];

      const clusterData = {};

      records.forEach(record => {
                const clusterValue = record[clusterKey];
                // Extract cluster number from values like "Pending: 0", "Average: 1", etc.
                const clusterMatch = clusterValue.match(/(\d+)$/);
                const cluster = clusterMatch ? clusterMatch[1] : clusterValue;
                if (!clusterData[cluster]) {
                    clusterData[cluster] = [];
                }
                clusterData[cluster].push(record);
            });

      const clusterNames = {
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
        
        // Calculate aggregate metrics
        const validRoas = campaigns.map(c => parseFloat(c['conv_value___cost'])).filter(r => !isNaN(r));
        const validCosts = campaigns.map(c => parseFloat(c.cost)).filter(c => !isNaN(c) && c > 0);
        const validCtr = campaigns.map(c => parseFloat(c.ctr)).filter(c => !isNaN(c) && c > 0);
        const validConversions = campaigns.map(c => {
            const convValue = c.conversions || c.Conversions || c.Total_Conversions || c.total_conversions || c['Total Conversions'] || 0;
            return parseFloat(convValue);
        }).filter(c => !isNaN(c));
        
        const avgRoas = validRoas.length > 0 ? (validRoas.reduce((a, b) => a + b, 0) / validRoas.length).toFixed(2) : 'N/A';
        const avgCost = validCosts.length > 0 ? (validCosts.reduce((a, b) => a + b, 0) / validCosts.length).toFixed(2) : 'N/A';
        const avgCtr = validCtr.length > 0 ? (validCtr.reduce((a, b) => a + b, 0) / validCtr.length * 100).toFixed(2) : 'N/A';
        const totalConversions = validConversions.length > 0 ? validConversions.reduce((a, b) => a + b, 0).toFixed(2) : 'N/A';
        
        const clusterInfo = clusterNames[clusterId] || {
          name: `Cluster ${clusterId}`,
          description: `${campaigns.length} campaigns in this cluster`,
          characteristics: ["TBD"],
          recommendation: "Review performance"
        };

        // Create separate metrics and explanations
        const metrics = [];
        const explanations = [];

        if (avgRoas !== 'N/A') {
            metrics.push(`Average ROAS: ${avgRoas}`);
            explanations.push(`Every €1 spent returns €${avgRoas} in revenue, indicating return on ad spend performance`);
        } else {
            explanations.push(`ROAS data not available for analysis`);
        }

        if (avgCost !== 'N/A') {
            metrics.push(`Average cost: €${avgCost}`);
            explanations.push(`Average cost per campaign in this cluster, showing budget efficiency`);
        } else {
            explanations.push(`Cost data not available for analysis`);
        }

        if (avgCtr !== 'N/A') {
            metrics.push(`Average CTR: ${avgCtr}%`);
            explanations.push(`Percentage of impressions that resulted in clicks, measuring ad engagement`);
        } else {
            explanations.push(`CTR data not available for analysis`);
        }

        if (totalConversions !== 'N/A') {
            metrics.push(`Total Conversions: ${totalConversions}`);
            explanations.push(`Total number of completed conversion actions (purchases, sign-ups, downloads) from all campaigns in this cluster`);
        } else {
            metrics.push(`Total Conversions: N/A`);
            explanations.push(`Conversion data not available for this cluster`);
        }

        // Add top campaign names to metrics
        const topCampaignNames = campaigns.slice(0, 5).map(c => c.campaign || 'Unknown').filter(name => name !== 'Unknown');
        if (topCampaignNames.length > 0) {
            // Combine all campaigns into one metric with bullet points
            const campaignsList = topCampaignNames.map(name => `• ${name}`).join(' ');
            metrics.push(`Top campaigns: ${campaignsList}`);
            explanations.push(`Key campaigns in this cluster that contribute to the overall performance metrics`);
            
            // Calculate total cost of top campaigns (only those mentioned in the list)
            const topCampaigns = campaigns.slice(0, 5)
                .filter(c => {
                    const campaignName = c.campaign || 'Unknown';
                    return campaignName !== 'Unknown' && topCampaignNames.includes(campaignName);
                });
            const topCampaignsCost = topCampaigns
                .map(c => {
                    // Try multiple possible cost field names
                    const costValue = c.cost || c.Cost || c.Total_Cost || c.total_cost || c['Total Cost'] || 0;
                    return parseFloat(costValue);
                })
                .filter(c => !isNaN(c))
                .reduce((sum, cost) => sum + cost, 0);
            
            if (topCampaignsCost > 0) {
                metrics.push(`Total Cost by Campaign mention: €${topCampaignsCost.toFixed(2)}`);
                explanations.push(`Combined advertising spend for the top campaigns listed above, showing the total investment in these key performers`);
            }
        }

        clusters.push({
          name: clusterInfo.name,
          description: clusterInfo.description,
          metrics: metrics,
          explanations: explanations,
          recommendation: clusterInfo.recommendation,
        });
      });

      // If no clusters from data, add dummy for testing
      if (clusters.length === 0) {
        clusters.push({
          name: "Test Cluster",
          description: "This is a test cluster to verify UI works",
          metrics: ["Average ROAS: 1.50", "Average cost: €100", "Average CTR: 2.5%"],
          explanations: ["Every €1 spent returns €1.50 in revenue, indicating strong performance", "Average cost per campaign in this cluster", "Percentage of impressions that resulted in clicks"],
          recommendation: "This is test data",
          campaigns: [
            { name: "Test Campaign 1", cost: 100, roas: 1.5 },
            { name: "Test Campaign 2", cost: 200, roas: 1.2 }
          ]
        });
      }

      setClusters(clusters);
      setInsightsLoaded(true);
    } catch (error) {
      console.error('Error loading clusters:', error);
      setClusters([]);
      setInsightsLoaded(true);
    } finally {
      setClusteringLoading(false);
    }
  };

  useEffect(() => {
    // Load clustering independently
    handleClustering();
  }, []);

  useEffect(() => {
    loadRepresentativeSamples();
  }, []);
  const loadRepresentativeSamples = async () => {
    setSamplesLoading(true);
    const data = await loadCSV('/data/Kexamples/campaign_representative_samples.csv');
    setRepresentativeSamples(data);
    setSamplesLoading(false);
  };

  const getColumnMetadata = () => [
    {
      key: 'name',
      label: 'Campaign',
      description: 'Your campaign name - the strategic initiative you\'re tracking',
      insight: 'Group related ads together under one campaign to measure collective performance and allocate budgets effectively',
      actionable: 'Compare campaigns to identify which strategic approaches deliver the best ROI',
      aggregation: 'Identifier',
      analysis: 'Campaign Organization'
    },
    {
      key: 'clicks',
      label: 'Clicks',
      description: 'How many times users clicked on your ads',
      insight: 'High clicks indicate your ad is attracting attention, but compare with conversions to ensure quality traffic',
      actionable: 'If clicks are high but conversions low, refine your targeting or landing page experience',
      aggregation: 'Total Count',
      analysis: 'Traffic Volume'
    },
    {
      key: 'cost',
      label: 'Cost',
      description: 'Total amount spent on this campaign',
      insight: 'Your investment in reaching potential customers - should be evaluated against revenue generated',
      actionable: 'Redistribute budget from high-cost, low-ROAS campaigns to top performers',
      aggregation: 'Total Sum',
      analysis: 'Budget Spending'
    },
    {
      key: 'avgCost',
      label: 'Avg Cost',
      description: 'Average cost per result (conversion or click)',
      insight: 'Shows efficiency - lower average cost means better value for each customer action',
      actionable: 'Campaigns with high avg cost need better targeting, ad quality, or bid strategy optimization',
      aggregation: 'Average Value',
      analysis: 'Cost Efficiency'
    },
    {
      key: 'avgCpc',
      label: 'Avg CPC',
      description: 'Average cost per click - what you pay each time someone clicks',
      insight: 'Indicates competitive intensity and ad quality - higher CPCs mean tougher competition',
      actionable: 'Reduce CPC by improving quality score, refining targeting, or testing less competitive keywords',
      aggregation: 'Average Cost',
      analysis: 'Click Economics'
    },
    {
      key: 'conversions',
      label: 'Conversions',
      description: 'Number of completed desired actions (purchases, sign-ups, etc.)',
      insight: 'Your ultimate success metric - directly tied to business goals and revenue',
      actionable: 'Track which campaigns drive the most conversions and scale them strategically',
      aggregation: 'Total Count',
      analysis: 'Goal Achievement'
    },
    {
      key: 'ctr',
      label: 'CTR',
      description: 'Click-through rate - percentage who clicked after seeing your ad',
      insight: 'Core performance metric showing if your ad message matches audience intent',
      actionable: 'CTR below 1% needs immediate attention - test new headlines, images, or targeting',
      aggregation: 'Percentage',
      analysis: 'Ad Relevance'
    },
    {
      key: 'interactions',
      label: 'Interactions',
      description: 'Total user interactions with your ads (clicks, video views, etc.)',
      insight: 'Shows how engaging your ad creative is - more interactions mean higher user interest',
      actionable: 'Low interactions suggest creative needs refreshing or targeting refinement',
      aggregation: 'Total Count',
      analysis: 'User Engagement'
    },
    {
      key: 'interactionsRate',
      label: 'Interactions Rate',
      description: 'Percentage of people who interacted after seeing your ad',
      insight: 'Higher rates indicate your message resonates with the audience you\'re reaching',
      actionable: 'Rates below 2% may indicate targeting or creative misalignment with audience needs',
      aggregation: 'Percentage',
      analysis: 'Engagement Quality'
    },
    {
      key: 'engagements',
      label: 'Engagements',
      description: 'Actions users took (likes, shares, comments, saves)',
      insight: 'Social proof indicator - engaged audiences are more likely to convert',
      actionable: 'Promote campaigns with high engagement as they generate organic reach and trust',
      aggregation: 'Total Count',
      analysis: 'Social Engagement'
    },
    {
      key: 'engagementsRate',
      label: 'Engagements Rate',
      description: 'Percentage of viewers who engaged with your content',
      insight: 'Measures content quality - high engagement rates signal strong audience connection',
      actionable: 'Use creative elements from high-engagement campaigns in underperforming ones',
      aggregation: 'Percentage',
      analysis: 'Content Resonance'
    },
    {
      key: 'revenue',
      label: 'Revenue',
      description: 'Total sales revenue generated from this campaign',
      insight: 'Direct monetary return showing commercial impact of your advertising investment',
      actionable: 'Compare revenue to cost - campaigns with negative ROI need optimization or pause',
      aggregation: 'Total Value',
      analysis: 'Sales Performance'
    },
  ];

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading campaigns...</p>
      </div>
    );
  }

  return (
    <div className="table-view">
      <div className="view-header">
        <div>
          <h2>Campaign Performance</h2>
          <p>Evaluate campaign-level results across all your initiatives. Track spending patterns, conversion rates, and engagement metrics to optimize budget allocation and improve overall ROI</p>
          {selectedFilter && selectedFilter.type === 'campaign' && (
            <div className="filter-badge">
              Filtered by: <strong>{selectedFilter.value}</strong>
              <button onClick={clearFilters} className="clear-badge">
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="view-controls">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search campaigns..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-secondary" onClick={handleExportCSV}>
            <Download size={18} />
            Export CSV
          </button>
          {searchTerm && (
            <button className="btn-secondary" onClick={clearFilters}>
              <X size={18} />
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="data-table-card">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                {getColumnMetadata().map((col) => (
                  <th key={col.key}>
                    <div className="column-header">
                      <span>{col.label}</span>
                      <div className="info-icon-wrapper" onMouseEnter={handleTooltipPosition} onMouseLeave={handleTooltipHide}>
                        <Info size={14} className="info-icon" />
                        <div className="metric-tooltip">
                          <div className="tooltip-section">
                            <div className="tooltip-header">What it means</div>
                            <div className="tooltip-content">{col.description}</div>
                          </div>
                          <div className="tooltip-section">
                            <div className="tooltip-header">Why it matters</div>
                            <div className="tooltip-content">{col.insight}</div>
                          </div>
                          <div className="tooltip-section">
                            <div className="tooltip-header">What to do</div>
                            <div className="tooltip-content">{col.actionable}</div>
                          </div>
                          <div className="tooltip-meta">
                            <span>{col.aggregation}</span>
                            <span className="tooltip-divider">•</span>
                            <span>{col.analysis}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredCampaigns.map((campaign, index) => (
                <tr key={index}>
                  <td className="campaign-cell">{campaign.name}</td>
                  <td>{formatValue(campaign.clicks, 'integer')}</td>
                  <td className="highlight-cell">{formatValue(campaign.cost, 'currency')}</td>
                  <td>{formatValue(campaign.avgCost, 'currency')}</td>
                  <td>{formatValue(campaign.avgCpc, 'currency')}</td>
                  <td>{formatValue(campaign.conversions, 'number', 2)}</td>
                  <td>{formatValue(campaign.ctr, 'percent')}</td>
                  <td>{formatValue(campaign.interactions, 'integer')}</td>
                  <td>{formatValue(campaign.interactionsRate, 'percent')}</td>
                  <td>{formatValue(campaign.engagements, 'integer')}</td>
                  <td>{formatValue(campaign.engagementsRate, 'percent')}</td>
                  <td className="revenue-cell">{formatValue(campaign.revenue, 'currency')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="clustering-panel">
        <div className="clustering-header">
          <h3>Campaign Insights</h3>
        </div>

        {clusteringLoading ? (
          <div className="clustering-loading">
            <div className="spinner"></div>
            <p>Analyzing campaigns and creating clusters...</p>
          </div>
        ) : clusters.length > 0 ? (
          <div className="clusters-grid">
            {clusters.map((cluster, index) => {
              // Map cluster names to appropriate color classes based on their meaning
              const getClusterColorClass = (name) => {
                const lowerName = name.toLowerCase();
                // Red/Warning - Bad performance, needs attention
                if (lowerName.includes('needs improvement') || lowerName.includes('underperforming') || 
                    lowerName.includes('needs optimization') || lowerName.includes('insufficient')) {
                  return 'low-performers';
                }
                // Green - Good performance
                if (lowerName.includes('top performing') || lowerName.includes('high-performing') || 
                    lowerName.includes('high-value') || (lowerName.includes('efficient') && !lowerName.includes('needs')) ||
                    lowerName.includes('high click-through') || lowerName.includes('rising stars') ||
                    lowerName.includes('high click-through winners')) {
                  return 'high-performers';
                }
                // Yellow - Moderate/Warning
                if (lowerName.includes('moderate') || lowerName.includes('testing') || 
                    lowerName.includes('high investment') || lowerName.includes('volume drivers') ||
                    lowerName.includes('low budget')) {
                  return 'moderate-performers';
                }
                // Default to moderate (yellow) for unknown clusters
                return 'moderate-performers';
              };
              const clusterClass = getClusterColorClass(cluster.name);
              const isExpanded = expandedCluster === index;
              return (
                <div key={index} className={`cluster-card ${clusterClass}`}>
                  <div className="cluster-header">
                    <div className="cluster-title-group">
                      <h4>{cluster.name.replace(/\s*\(avg CTR: [\d.]+%\)/, '')}</h4>
                      <button
                        className={`info-toggle-button ${isExpanded ? 'expanded' : ''}`}
                        onClick={() => setExpandedCluster(isExpanded ? null : index)}
                        aria-label="Toggle cluster information"
                      >
                        <Info size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="cluster-body">
                    <div className={`cluster-details ${isExpanded ? 'expanded' : ''}`}>
                      <div className="cluster-details-content">
                        <div className="detail-section">
                          <div className="detail-header">What this cluster means</div>
                          <div className="detail-content">{cluster.description}</div>
                        </div>
                        <div className="detail-section">
                          <div className="detail-header">Key characteristics</div>
                          <div className="detail-content">
                            <ul>
                              {cluster.explanations.map((char, i) => (
                                <li key={i}>{char}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        {cluster.recommendation && (
                          <div className="detail-section">
                            <div className="detail-header">Recommended action</div>
                            <div className="detail-content">{cluster.recommendation}</div>
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="cluster-description">{cluster.description}</p>

                    <div className="cluster-characteristics">
                      <div className="cluster-section-header">
                        <strong>Key Metrics:</strong>
                      </div>
                      <ul>
                        {cluster.metrics.map((char, i) => (
                          <li key={i}>{char}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          insightsLoaded && (
            <div className="clustering-empty">
              <p>No insights available at this time.</p>
            </div>
          )
        )}
      </div>

      <div className="clustering-panel">
        <div className="clustering-header">
          <h3>Representative Insights</h3>
          <p>Sample campaigns showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
        </div>

        {samplesLoading ? (
          <div className="clustering-loading">
            <div className="spinner"></div>
            <p>Loading representative samples...</p>
          </div>
        ) : representativeSamples.length > 0 ? (
          <div className="representative-samples">
            <div className="samples-table-container">
              <table className="samples-table">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Ad Group</th>
                    <th>Clicks</th>
                    <th>CTR</th>
                    <th>Cost</th>
                    <th>Conversions</th>
                    <th>ROAS</th>
                    <th>CPC</th>
                    <th>Conv Rate</th>
                    <th>Cluster</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  {representativeSamples.map((sample, index) => (
                    <tr key={index}>
                      <td className="campaign-cell" title={sample.Campaign}>{sample.Campaign}</td>
                      <td title={sample.Ad_group_D}>{sample.Ad_group_D}</td>
                      <td>{formatValue(sample.Clicks_D, 'integer')}</td>
                      <td>{sample.CTR_D}</td>
                      <td>{formatValue(sample.Total_Cost, 'currency')}</td>
                      <td>{formatValue(sample.Total_Conversions, 'number')}</td>
                      <td className="highlight-cell">{formatValue(sample.ROAS, 'number', 4)}</td>
                      <td>{formatValue(sample.CPC, 'currency', 4)}</td>
                      <td>{formatValue(sample.Conversion_Rate, 'number', 4)}</td>
                      <td><span className="cluster-badge">{Number(sample.Cluster) + 1}</span></td>
                      <td><span className="cluster-type-badge">{sample.Cluster_Type}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default CampaignView;
