import { useState, useEffect } from 'react';
import { Search, Filter, Download, X, Info } from 'lucide-react';
import { fetchCampaigns } from '../lib/api';
import { formatValue, formatBoolean } from '../utils/formatters';
import './TableView.css';

function CampaignView({ selectedFilter, onClearFilter }) {
  const [campaigns, setCampaigns] = useState([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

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
      const data = await fetchCampaigns({ limit: 50, order_by: 'cost' });

      let campaignArray = (data || []).map(c => ({
        name: c.campaign || '',
        clicks: c.clicks ? parseFloat(c.clicks) : 0,
        cost: c.cost ? parseFloat(c.cost) : 0,
        avgCost: c.avgcost ? parseFloat(c.avgcost) : 0,
        conversions: c.conversions ? parseFloat(c.conversions) : 0,
        conversionValue: c.convvalue ? parseFloat(c.convvalue) : 0,
        interactions: c.interactions ? parseFloat(c.interactions) : 0,
        interactionsRate: c.interactionrate ? parseFloat(c.interactionrate) : 0,
        engagements: c.engagements ? parseFloat(c.engagements) : 0,
        engagementsRate: c.engagementrate ? parseFloat(c.engagementrate) : 0,
        ctr: c.ctr ? parseFloat(c.ctr) : 0,
        revenue: c.revenue ? parseFloat(c.revenue) : 0,
        avgCpc: c.avgcpc ? parseFloat(c.avgcpc) : 0,
        roas: c.roas ? parseFloat(c.roas) : 0,
        roi: 0
      }));

      // Apply client-side filter if needed
      if (selectedFilter && selectedFilter.type === 'campaign') {
        const filterVal = selectedFilter.value.toLowerCase();
        campaignArray = campaignArray.filter(c =>
          c.name.toLowerCase().includes(filterVal)
        );
      }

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
        <div className="clustering-empty">
          <p>No insights available at this time.</p>
        </div>
      </div>

      <div className="clustering-panel">
        <div className="clustering-header">
          <h3>Representative Insights</h3>
          <p>Sample campaigns showing diverse performance patterns and strategic approaches across different market segments and product categories</p>
        </div>
        <div className="clustering-empty">
          <p>No representative data available at this time.</p>
        </div>
      </div>
    </div>
  );
}

export default CampaignView;
