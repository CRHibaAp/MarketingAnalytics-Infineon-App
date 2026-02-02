import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Target, MapPin, AlertTriangle, Zap, BarChart3, RefreshCw } from 'lucide-react';
import { analyzePlatformMetrics } from '../utils/platformAnalysis';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';
import './InsightsDashboard.css';

function InsightsDashboard() {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalysis();
  }, []);

  const fetchAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await analyzePlatformMetrics();
      setAnalysis(results);
    } catch (err) {
      console.error('Error fetching analysis:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="insights-dashboard">
        <div className="insights-loading">
          <div className="loading-spinner"></div>
          <p>Analyzing platform data...</p>
          <p className="loading-subtext">Calculating metrics from your actual data</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="insights-dashboard">
        <div className="insights-error">
          <AlertTriangle size={48} />
          <h3>Failed to load analysis</h3>
          <p>{error}</p>
          <button onClick={fetchAnalysis} className="retry-button">
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return null;
  }

  const MetricCard = ({ title, current, target, improvement, icon: Icon, color, format = 'currency', subtitle }) => (
    <div className="insight-metric-card">
      <div className="metric-header">
        <div className="metric-icon" style={{ backgroundColor: `${color}20`, color }}>
          <Icon size={24} />
        </div>
        <div className="metric-title-section">
          <h3>{title}</h3>
          {subtitle && <p className="metric-subtitle">{subtitle}</p>}
        </div>
      </div>
      <div className="metric-values">
        <div className="metric-current">
          <span className="metric-label">Current</span>
          <span className="metric-value">
            {format === 'currency' ? formatCurrency(current) : 
             format === 'percent' ? formatPercent(current) : 
             format === 'number' ? formatNumber(current) : current}
          </span>
        </div>
        <div className="metric-arrow">→</div>
        <div className="metric-target">
          <span className="metric-label">Target</span>
          <span className="metric-value target-value">
            {format === 'currency' ? formatCurrency(target) : 
             format === 'percent' ? formatPercent(target) : 
             format === 'number' ? formatNumber(target) : target}
          </span>
        </div>
      </div>
      <div className="metric-improvement">
        <TrendingUp size={16} />
        <span className={`improvement-value ${improvement >= 0 ? 'positive' : 'negative'}`}>
          {improvement >= 0 ? '+' : ''}{formatPercent(improvement / 100)}
        </span>
        <span className="improvement-label">improvement</span>
      </div>
    </div>
  );

  return (
    <div className="insights-dashboard">
      <div className="insights-header">
        <div className="insights-title-section">
          <BarChart3 size={32} />
          <div>
            <h2>AI Pod Insights Dashboard</h2>
            <p>Comprehensive analysis based on your actual platform data - 12 months performance metrics</p>
          </div>
        </div>
        <button onClick={fetchAnalysis} className="refresh-button" title="Refresh analysis">
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {/* Data Overview */}
      <div className="data-overview">
        <div className="overview-card">
          <span className="overview-label">Campaigns Analyzed</span>
          <span className="overview-value">{formatNumber(analysis.dataCounts.campaigns)}</span>
        </div>
        <div className="overview-card">
          <span className="overview-label">Keywords Tracked</span>
          <span className="overview-value">{formatNumber(analysis.dataCounts.keywords)}</span>
        </div>
        <div className="overview-card">
          <span className="overview-label">Locations Monitored</span>
          <span className="overview-value">{formatNumber(analysis.dataCounts.locations)}</span>
        </div>
        <div className="overview-card">
          <span className="overview-label">Ads Analyzed</span>
          <span className="overview-value">{formatNumber(analysis.dataCounts.ads)}</span>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="insights-metrics-grid">
        <MetricCard
          title="ROAS Uplift Potential"
          current={analysis.roas.current}
          target={analysis.roas.optimized}
          improvement={analysis.roas.uplift}
          icon={TrendingUp}
          color="#8b5cf6"
          format="number"
          subtitle={`Current: ${analysis.roas.current.toFixed(2)} → Target: ${analysis.roas.optimized.toFixed(2)}`}
        />
        <MetricCard
          title="Cost Per Conversion Reduction"
          current={analysis.costPerConversion.current}
          target={analysis.costPerConversion.optimized}
          improvement={-analysis.costPerConversion.reduction}
          icon={DollarSign}
          color="#10b981"
          format="currency"
          subtitle={`Reduce by ${Math.abs(analysis.costPerConversion.reduction).toFixed(1)}%`}
        />
        <MetricCard
          title="Conversion Efficiency Improvement"
          current={analysis.conversionEfficiency.current}
          target={analysis.conversionEfficiency.optimized}
          improvement={analysis.conversionEfficiency.improvement}
          icon={Target}
          color="#3b82f6"
          format="percent"
          subtitle={`Current: ${analysis.conversionEfficiency.current.toFixed(2)}% → Target: ${analysis.conversionEfficiency.optimized.toFixed(2)}%`}
        />
        <MetricCard
          title="Profit Uplift Potential"
          current={analysis.profit.current}
          target={analysis.profit.optimized}
          improvement={analysis.profit.uplift}
          icon={Zap}
          color="#f59e0b"
          format="currency"
          subtitle={`Increase profit by ${formatCurrency(analysis.profit.optimized - analysis.profit.current)}`}
        />
        <MetricCard
          title="Geographic Conversion Quality"
          current={analysis.geographic.current}
          target={analysis.geographic.optimized}
          improvement={analysis.geographic.improvement}
          icon={MapPin}
          color="#ec4899"
          format="percent"
          subtitle={`Focus on top ${analysis.geographic.topLocationsCount} locations`}
        />
        <MetricCard
          title="Immediate Waste Elimination"
          current={analysis.waste.total}
          target={0}
          improvement={-100}
          icon={AlertTriangle}
          color="#ef4444"
          format="currency"
          subtitle={`€${analysis.waste.total.toLocaleString('en-US', {minimumFractionDigits: 2})} can be eliminated`}
        />
      </div>

      {/* Detailed Breakdowns */}
      <div className="insights-details">
        {/* ROAS Breakdown */}
        <div className="detail-section">
          <h3>ROAS Performance Segments</h3>
          <div className="segment-grid">
            <div className="segment-card negative">
              <div className="segment-header">
                <span className="segment-label">Negative ROAS (&lt;1.0)</span>
                <span className="segment-count">{analysis.roas.segments.negative.count} campaigns</span>
              </div>
              <div className="segment-value">{formatCurrency(analysis.roas.segments.negative.spend)}</div>
              <div className="segment-action">Pause these campaigns immediately</div>
            </div>
            <div className="segment-card low">
              <div className="segment-header">
                <span className="segment-label">Low ROAS (1.0-1.5)</span>
                <span className="segment-count">{analysis.roas.segments.low.count} campaigns</span>
              </div>
              <div className="segment-value">{formatCurrency(analysis.roas.segments.low.spend)}</div>
              <div className="segment-action">Reduce budget by 50%</div>
            </div>
            <div className="segment-card medium">
              <div className="segment-header">
                <span className="segment-label">Medium ROAS (1.5-2.5)</span>
                <span className="segment-count">{analysis.roas.segments.medium.count} campaigns</span>
              </div>
              <div className="segment-value">{formatCurrency(analysis.roas.segments.medium.spend)}</div>
              <div className="segment-action">Maintain current budget</div>
            </div>
            <div className="segment-card high">
              <div className="segment-header">
                <span className="segment-label">High ROAS (≥2.5)</span>
                <span className="segment-count">{analysis.roas.segments.high.count} campaigns</span>
              </div>
              <div className="segment-value">{formatCurrency(analysis.roas.segments.high.spend)}</div>
              <div className="segment-action">Increase budget by 50%</div>
            </div>
          </div>
        </div>

        {/* Waste Breakdown */}
        <div className="detail-section">
          <h3>Waste Breakdown</h3>
          <div className="waste-grid">
            <div className="waste-card">
              <AlertTriangle size={20} />
              <div className="waste-info">
                <span className="waste-label">Bot Traffic</span>
                <span className="waste-value">{formatCurrency(analysis.waste.botTraffic.amount)}</span>
                <span className="waste-count">{analysis.waste.botTraffic.count} campaigns affected</span>
              </div>
            </div>
            <div className="waste-card">
              <TrendingDown size={20} />
              <div className="waste-info">
                <span className="waste-label">Negative ROAS</span>
                <span className="waste-value">{formatCurrency(analysis.waste.negativeROAS.amount)}</span>
                <span className="waste-count">{analysis.waste.negativeROAS.count} campaigns losing money</span>
              </div>
            </div>
            <div className="waste-card">
              <Target size={20} />
              <div className="waste-info">
                <span className="waste-label">Zero Conversions</span>
                <span className="waste-value">{formatCurrency(analysis.waste.zeroConversion.amount)}</span>
                <span className="waste-count">{analysis.waste.zeroConversion.count} campaigns with no conversions</span>
              </div>
            </div>
            <div className="waste-card">
              <AlertTriangle size={20} />
              <div className="waste-info">
                <span className="waste-label">Low Engagement</span>
                <span className="waste-value">{formatCurrency(analysis.waste.lowEngagement.amount)}</span>
                <span className="waste-count">High cost, low engagement campaigns</span>
              </div>
            </div>
          </div>
          <div className="total-waste">
            <span className="total-waste-label">Total Identifiable Waste</span>
            <span className="total-waste-value">{formatCurrency(analysis.waste.total)}</span>
          </div>
        </div>

        {/* Revenue Upside */}
        <div className="detail-section">
          <h3>Revenue Upside Identified</h3>
          <div className="revenue-grid">
            <div className="revenue-card near-term">
              <div className="revenue-header">
                <span className="revenue-label">Near-Term (3-6 months)</span>
                <span className="revenue-badge">Quick Wins</span>
              </div>
              <div className="revenue-value">{formatCurrency(analysis.revenueUpside.nearTerm)}</div>
              <div className="revenue-details">
                <span>Current Revenue: {formatCurrency(analysis.revenueUpside.current)}</span>
                <span>New Revenue: {formatCurrency(analysis.revenueUpside.nearTermTotal)}</span>
              </div>
            </div>
            <div className="revenue-card scalable">
              <div className="revenue-header">
                <span className="revenue-label">Scalable (12-24 months)</span>
                <span className="revenue-badge">Long-Term</span>
              </div>
              <div className="revenue-value">{formatCurrency(analysis.revenueUpside.scalable)}</div>
              <div className="revenue-details">
                <span>Current Revenue: {formatCurrency(analysis.revenueUpside.current)}</span>
                <span>New Revenue: {formatCurrency(analysis.revenueUpside.scalableTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InsightsDashboard;
