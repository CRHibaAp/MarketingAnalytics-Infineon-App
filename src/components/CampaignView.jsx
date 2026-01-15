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
  const [selectedSheetTypes, setSelectedSheetTypes] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [sheetTypes, setSheetTypes] = useState([]);
  const [clusters, setClusters] = useState([]);
  const [clusteringLoading, setClusteringLoading] = useState(false);
  const [expandedCluster, setExpandedCluster] = useState(null);
  const [insightsLoaded, setInsightsLoaded] = useState(false);
  const [representativeSamples, setRepresentativeSamples] = useState([]);
  const [samplesLoading, setSamplesLoading] = useState(false);

  const formatSheetTypeName = (type) => {
    return type
      .replace(/_/g, ' ')
      .replace(/AvgCost Highest GlobalAvg False/g, 'Highest Average Cost (Below Global Average)')
      .replace(/AvgCost Highest GlobalAvg True/g, 'Highest Average Cost (Above Global Average)')
      .replace(/AvgEngagement Lower GlobalAvg False/g, 'Lower Average Engagement (Below Global Average)')
      .replace(/AvgEngagement Lower GlobalAvg True/g, 'Lower Average Engagement (Above Global Average)')
      .replace(/Higher Expense Trend Than500/g, 'Higher Expense Trend (Above €500)')
      .replace(/Lower Expense Trend Than500/g, 'Lower Expense Trend (Below €500)')
      .replace(/Page Engagement Trend/g, 'Page Engagement Trend')
      .replace(/ROAS/g, 'ROAS');
  };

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
  }, [searchTerm, campaigns, selectedSheetTypes]);

  const loadCampaigns = async () => {
    try {
      let query = supabase
        .from('campaigns')
        .select('*')
        .order('cost', { ascending: false })
        .limit(1000);

      if (selectedFilter && selectedFilter.type === 'campaign') {
        if (selectedFilter.roas) {
          query = query.eq('campaign', selectedFilter.value);
        } else {
          query = query.ilike('campaign', `%${selectedFilter.value}%`);
        }
      }

      const { data } = await query;

      const sheetTypeSet = new Set();

      data?.forEach(campaign => {
        if (campaign.sheet_types && Array.isArray(campaign.sheet_types)) {
          campaign.sheet_types.forEach(type => sheetTypeSet.add(type));
        }
      });

      const campaignArray = data?.map(c => ({
        campaign_id: c.campaign_id || null,
        name: c.campaign,
        clicks: c.clicks ? parseInt(c.clicks) : null,
        cost: c.cost ? parseFloat(c.cost) : null,
        avgCost: c.avgcost ? parseFloat(c.avgcost) : null,
        convValue: c.convvalue ? parseFloat(c.convvalue) : null,
        interactions: c.interactions ? parseInt(c.interactions) : null,
        interactionRate: c.interactionrate ? parseFloat(c.interactionrate) : null,
        engagements: c.engagements ? parseInt(c.engagements) : null,
        engagementRate: c.engagementrate ? parseFloat(c.engagementrate) : null,
        ctr: c.ctr ? parseFloat(c.ctr) : null,
        conversions: c.conversions ? parseFloat(c.conversions) : null,
        revenue: c.revenue ? parseFloat(c.revenue) : null,
        avgCpc: c.avgcpc ? parseFloat(c.avgcpc) : null,
        roas: c.roas ? parseFloat(c.roas) : null,
        globalAverage: c.global_average ? parseFloat(c.global_average) : null,
        globalAvgCost: c.global_avg_cost !== null && c.global_avg_cost !== undefined ? c.global_avg_cost : null,
        globalAvgEngagement: c.global_avg_engagement !== null && c.global_avg_engagement !== undefined ? c.global_avg_engagement : null,
        sheet_types: c.sheet_types || [],
        maxExpenseIndex: c.max_expenseindex ? parseFloat(c.max_expenseindex) : null,
        minExpenseIndex: c.min_expenseindex ? parseFloat(c.min_expenseindex) : null
      })) || [];

      setCampaigns(campaignArray);
      setFilteredCampaigns(campaignArray);
      setSheetTypes(Array.from(sheetTypeSet).sort());
    } catch (error) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCampaigns = () => {
    let expandedCampaigns = [];

    campaigns.forEach(campaign => {
      if (campaign.sheet_types && campaign.sheet_types.length > 0) {
        campaign.sheet_types.forEach(sheetType => {
          expandedCampaigns.push({
            ...campaign,
            sheet_type: sheetType
          });
        });
      } else {
        expandedCampaigns.push({
          ...campaign,
          sheet_type: 'Standard'
        });
      }
    });

    let filtered = expandedCampaigns;

    if (searchTerm) {
      filtered = filtered.filter(campaign =>
        campaign.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedSheetTypes.length > 0) {
      filtered = filtered.filter(campaign =>
        selectedSheetTypes.includes(campaign.sheet_type)
      );
    }

    const significantCampaigns = filtered.filter(c => {
      const cost = c.cost || 0;
      const revenue = c.revenue || 0;
      return cost >= 100 || revenue >= 100;
    });

    const campaignsToSort = significantCampaigns.length >= 20 ? significantCampaigns : filtered;

    campaignsToSort.sort((a, b) => {
      const roasA = a.roas || 0;
      const roasB = b.roas || 0;
      const costA = a.cost || 0;
      const costB = b.cost || 0;
      const revenueA = a.revenue || 0;
      const revenueB = b.revenue || 0;

      if (roasB !== roasA) {
        return roasB - roasA;
      }

      if (revenueB !== revenueA) {
        return revenueB - revenueA;
      }

      return costB - costA;
    });

    const top20 = campaignsToSort.slice(0, 20);

    setFilteredCampaigns(top20);
  };

  const clearFilters = () => {
    setSelectedSheetTypes([]);
    setSearchTerm('');
    if (onClearFilter) {
      onClearFilter();
    }
  };

  const handleClustering = async () => {
    setClusteringLoading(true);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/campaign-clustering`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load clustering data');
      }

      const data = await response.json();
      setClusters(data);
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
    if (filteredCampaigns.length > 0 && !insightsLoaded) {
      handleClustering();
    }
  }, [filteredCampaigns]);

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
      key: 'campaign',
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
      key: 'convValue',
      label: 'Conv Value',
      description: 'Estimated value of all conversions',
      insight: 'Measures the monetary value customers bring after clicking your ad',
      actionable: 'Focus spending on campaigns with higher conversion value to maximize revenue impact',
      aggregation: 'Total Value',
      analysis: 'Revenue Potential'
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
      key: 'interactionRate',
      label: 'Interaction Rate',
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
      key: 'engagementRate',
      label: 'Engagement Rate',
      description: 'Percentage of viewers who engaged with your content',
      insight: 'Measures content quality - high engagement rates signal strong audience connection',
      actionable: 'Use creative elements from high-engagement campaigns in underperforming ones',
      aggregation: 'Percentage',
      analysis: 'Content Resonance'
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
      key: 'conversions',
      label: 'Conversions',
      description: 'Number of completed desired actions (purchases, sign-ups, etc.)',
      insight: 'Your ultimate success metric - directly tied to business goals and revenue',
      actionable: 'Track which campaigns drive the most conversions and scale them strategically',
      aggregation: 'Total Count',
      analysis: 'Goal Achievement'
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
      key: 'roas',
      label: 'ROAS',
      description: 'Return on Ad Spend - revenue earned per dollar spent',
      insight: 'The ultimate profitability metric - ROAS above 4x typically indicates strong performance',
      actionable: 'Campaigns below 1x ROAS are losing money - optimize or reallocate budget immediately',
      aggregation: 'Revenue Ratio',
      analysis: 'Profitability'
    },
    {
      key: 'globalAverage',
      label: 'Global Average',
      description: 'Your account-wide performance baseline for comparison',
      insight: 'Context for evaluating if this campaign performs above or below your overall average',
      actionable: 'Campaigns significantly above average are scalable opportunities',
      aggregation: 'Baseline',
      analysis: 'Relative Performance'
    },
    {
      key: 'globalAvgCost',
      label: 'High Cost Flag',
      description: 'Indicates if cost is above your account average',
      insight: 'Flags campaigns that are more expensive than typical - may need cost optimization',
      actionable: 'Review high-cost campaigns for bid adjustments, audience refinement, or quality improvements',
      aggregation: 'Yes/No',
      analysis: 'Cost Alert'
    },
    {
      key: 'globalAvgEngagement',
      label: 'High Engagement Flag',
      description: 'Shows if engagement is above your account average',
      insight: 'Identifies campaigns with exceptional audience resonance worth studying and scaling',
      actionable: 'Analyze what makes these campaigns engaging and replicate those elements elsewhere',
      aggregation: 'Yes/No',
      analysis: 'Performance Highlight'
    },
    {
      key: 'minExpenseIndex',
      label: 'Min Spend Level',
      description: 'Lowest spending period for this campaign',
      insight: 'Shows spending floor - useful for understanding budget flexibility and pacing patterns',
      actionable: 'Compare with performance during low-spend periods to identify optimal budget levels',
      aggregation: 'Minimum',
      analysis: 'Spend Patterns'
    },
    {
      key: 'maxExpenseIndex',
      label: 'Max Spend Level',
      description: 'Highest spending period for this campaign',
      insight: 'Reveals peak investment points - indicates scaling attempts or seasonal pushes',
      actionable: 'Evaluate if high-spend periods delivered proportional returns to inform future scaling',
      aggregation: 'Maximum',
      analysis: 'Spend Capacity'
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
        <div className="control-buttons">
          <button className="btn-secondary" onClick={() => setShowFilters(!showFilters)}>
            <Filter size={18} />
            Filters
          </button>
          {(selectedSheetTypes.length > 0 || searchTerm) && (
            <button className="btn-secondary" onClick={clearFilters}>
              <X size={18} />
              Clear
            </button>
          )}
        </div>
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search campaigns..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {showFilters && (
        <div className="filter-panel">
          <div className="filter-group">
            <label>Metric Type:</label>
            <div className="checkbox-group">
              {sheetTypes.map(type => (
                <label key={type} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={selectedSheetTypes.includes(type)}
                    onChange={() => toggleSheetType(type)}
                  />
                  <span>{formatSheetTypeName(type)}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="data-table-card">
        <div className="table-stats">
          <span className="table-total">Total Spend: €{filteredCampaigns.reduce((sum, c) => sum + (c.cost || 0), 0).toFixed(2)}</span>
        </div>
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
                  <td>{formatValue(campaign.convValue, 'currency')}</td>
                  <td>{formatValue(campaign.interactions, 'integer')}</td>
                  <td>{formatValue(campaign.interactionRate, 'percent')}</td>
                  <td>{formatValue(campaign.engagements, 'integer')}</td>
                  <td>{formatValue(campaign.engagementRate, 'percent')}</td>
                  <td>{formatValue(campaign.ctr, 'percent')}</td>
                  <td>{formatValue(campaign.conversions, 'number', 1)}</td>
                  <td className="revenue-cell">{formatValue(campaign.revenue, 'currency')}</td>
                  <td>{formatValue(campaign.avgCpc, 'currency')}</td>
                  <td className="highlight-cell">{formatValue(campaign.roas, 'number', 2)}</td>
                  <td>{formatValue(campaign.globalAverage, 'number')}</td>
                  <td>{formatBoolean(campaign.globalAvgCost)}</td>
                  <td>{formatBoolean(campaign.globalAvgEngagement)}</td>
                  <td>{formatValue(campaign.minExpenseIndex, 'number')}</td>
                  <td>{formatValue(campaign.maxExpenseIndex, 'number')}</td>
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
              const clusterClass = cluster.name.toLowerCase().replace(/ /g, '-');
              const isExpanded = expandedCluster === index;
              return (
                <div key={index} className={`cluster-card ${clusterClass}`}>
                  <div className="cluster-header">
                    <div className="cluster-title-group">
                      <h4>{cluster.name}</h4>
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
                              {cluster.characteristics.map((char, i) => (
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
                        {cluster.characteristics.map((char, i) => (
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
