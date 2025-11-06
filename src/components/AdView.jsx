import { useState, useEffect } from 'react';
import { Search, Filter, Download, ExternalLink, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './TableView.css';

function AdView() {
    const [ads, setAds] = useState([]);
    const [filteredAds, setFilteredAds] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);

    useEffect(() => {
        loadAds();
    }, []);

    useEffect(() => {
        filterAds();
    }, [searchTerm, ads, selectedSheetType]);

    const loadAds = async () => {
        try {
            const { data } = await supabase
                .from('ads')
                .select('*')
                .order('cost', { ascending: false })
                .limit(10000);

            const sheetTypeSet = new Set();
            data?.forEach(ad => {
                if (ad.sheet_types && Array.isArray(ad.sheet_types)) {
                    ad.sheet_types.forEach(type => sheetTypeSet.add(type));
                }
            });

            setAds(data || []);
            setFilteredAds(data || []);
            setSheetTypes(['All', ...Array.from(sheetTypeSet).sort()]);
        } catch (error) {
            console.error('Error loading ads:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterAds = () => {
        let expandedAds = [];

        ads.forEach(ad => {
            if (ad.sheet_types && ad.sheet_types.length > 0) {
                ad.sheet_types.forEach(sheetType => {
                    expandedAds.push({
                        ...ad,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedAds.push({
                    ...ad,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedAds;

        if (searchTerm) {
            filtered = filtered.filter(ad =>
                (ad.campaign && ad.campaign.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (ad.ad_name && ad.ad_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (ad.ad_group && ad.ad_group.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(ad => ad.sheet_type === selectedSheetType);
        }

        setFilteredAds(filtered);
    };

    const clearFilters = () => {
        setSelectedSheetType('All');
        setSearchTerm('');
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading ads...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Ad Performance</h2>
                    <p>Detailed insights into individual ad performance</p>
                </div>
            </div>

            <div className="view-controls">
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search ads, campaigns, or ad groups..."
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
                    <span className="table-count">{filteredAds.length} ads</span>
                    <span className="table-total">
                        Total Revenue: ${filteredAds.reduce((sum, a) => sum + (parseFloat(a.revenue) || 0), 0).toFixed(2)}
                    </span>
                </div>
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Campaign</th>
                                <th>Ad Group</th>
                                <th>Sheet Type</th>
                                <th>Cost</th>
                                <th>Impressions</th>
                                <th>Clicks</th>
                                <th>CTR</th>
                                <th>Engagement Rate</th>
                                <th>Revenue</th>
                                <th>Link</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAds.map((ad, index) => (
                                <tr key={index}>
                                    <td className="campaign-cell">{ad.campaign}</td>
                                    <td>{ad.ad_group || '--'}</td>
                                    <td><span className="badge-sheet">{ad.sheet_type}</span></td>
                                    <td className="highlight-cell">€{parseFloat(ad.cost).toFixed(2)}</td>
                                    <td>{parseInt(ad.impressions || 0).toLocaleString()}</td>
                                    <td>{parseInt(ad.clicks).toLocaleString()}</td>
                                    <td>{parseFloat(ad.ctr).toFixed(2)}%</td>
                                    <td>{parseFloat(ad.engagement_rate || 0).toFixed(2)}%</td>
                                    <td className="revenue-cell">€{parseFloat(ad.revenue || 0).toFixed(2)}</td>
                                    <td>
                                        {ad.final_url && (
                                            <a
                                                href={ad.final_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="url-link"
                                                title={ad.final_url}
                                            >
                                                <ExternalLink size={16} />
                                            </a>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default AdView;
