import { useState, useEffect } from 'react';
import { Search, Filter, Download, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './TableView.css';

function CampaignView() {
    const [campaigns, setCampaigns] = useState([]);
    const [filteredCampaigns, setFilteredCampaigns] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);

    useEffect(() => {
        loadCampaigns();
    }, []);

    useEffect(() => {
        filterCampaigns();
    }, [searchTerm, campaigns, selectedSheetType]);

    const loadCampaigns = async () => {
        try {
            const { data } = await supabase
                .from('campaigns')
                .select('*')
                .order('cost', { ascending: false })
                .limit(5000);

            const sheetTypeSet = new Set();

            data?.forEach(campaign => {
                if (campaign.sheet_types && Array.isArray(campaign.sheet_types)) {
                    campaign.sheet_types.forEach(type => sheetTypeSet.add(type));
                }
            });

            const campaignArray = data?.map(c => ({
                name: c.campaign,
                cost: parseFloat(c.cost) || 0,
                clicks: parseInt(c.clicks) || 0,
                conversions: parseFloat(c.conversions) || 0,
                interactions: parseInt(c.interactions) || 0,
                engagements: parseInt(c.engagements) || 0,
                ctr: parseFloat(c.ctr) || 0,
                avgCost: parseFloat(c.avgcost) || 0,
                sheet_types: c.sheet_types || [],
                max_expenseindex: parseFloat(c.max_expenseindex) || 0
            })) || [];

            setCampaigns(campaignArray);
            setFilteredCampaigns(campaignArray);
            setSheetTypes(['All', ...Array.from(sheetTypeSet).sort()]);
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

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(campaign =>
                campaign.sheet_type === selectedSheetType
            );
        }

        setFilteredCampaigns(filtered);
    };

    const clearFilters = () => {
        setSelectedSheetType('All');
        setSearchTerm('');
    };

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
                    <p>Analyze performance across all campaigns</p>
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
                <div className="control-buttons">
                    <button className="btn-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <Filter size={18} />
                        Filters
                    </button>
                    {(selectedSheetType !== 'All' || searchTerm) && (
                        <button className="btn-secondary" onClick={clearFilters}>
                            <X size={18} />
                            Clear
                        </button>
                    )}
                    <button className="btn-primary">
                        <Download size={18} />
                        Export
                    </button>
                </div>
            </div>

            {showFilters && (
                <div className="filter-panel">
                    <div className="filter-group">
                        <label>Sheet Type:</label>
                        <select value={selectedSheetType} onChange={(e) => setSelectedSheetType(e.target.value)}>
                            {sheetTypes.map(type => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            <div className="data-table-card">
                <div className="table-stats">
                    <span className="table-count">{filteredCampaigns.length} campaigns</span>
                    <span className="table-total">Total Spend: €{campaigns.reduce((sum, c) => sum + c.cost, 0).toFixed(2)}</span>
                </div>
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Campaign Name</th>
                                <th>Sheet Type</th>
                                <th>Cost</th>
                                <th>Clicks</th>
                                <th>CTR</th>
                                <th>Conversions</th>
                                <th>Engagements</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredCampaigns.map((campaign, index) => (
                                <tr key={index}>
                                    <td className="campaign-cell">{campaign.name}</td>
                                    <td><span className="badge-sheet">{campaign.sheet_type}</span></td>
                                    <td className="highlight-cell">€{campaign.cost.toFixed(2)}</td>
                                    <td>{campaign.clicks.toLocaleString()}</td>
                                    <td>{campaign.ctr.toFixed(2)}%</td>
                                    <td>{campaign.conversions.toFixed(1)}</td>
                                    <td className="revenue-cell">{campaign.engagements.toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default CampaignView;
