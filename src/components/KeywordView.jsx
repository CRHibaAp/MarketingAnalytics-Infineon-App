import { useState, useEffect } from 'react';
import { Search, Filter, Download, Hash, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './TableView.css';

function KeywordView() {
    const [keywords, setKeywords] = useState([]);
    const [filteredKeywords, setFilteredKeywords] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);

    useEffect(() => {
        loadKeywords();
    }, []);

    useEffect(() => {
        filterKeywords();
    }, [searchTerm, keywords, selectedSheetType]);

    const loadKeywords = async () => {
        try {
            const { data } = await supabase
                .from('keywords')
                .select('*')
                .order('cost', { ascending: false })
                .limit(25000);

            const sheetTypeSet = new Set();
            const expenseTrendSet = new Set();

            data?.forEach(kw => {
                if (kw.sheet_types && Array.isArray(kw.sheet_types)) {
                    kw.sheet_types.forEach(type => sheetTypeSet.add(type));
                }
            });

            setKeywords(data || []);
            setFilteredKeywords(data || []);
            setSheetTypes(['All', ...Array.from(sheetTypeSet).sort()]);
        } catch (error) {
            console.error('Error loading keywords:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterKeywords = () => {
        let expandedKeywords = [];

        keywords.forEach(keyword => {
            if (keyword.sheet_types && keyword.sheet_types.length > 0) {
                keyword.sheet_types.forEach(sheetType => {
                    expandedKeywords.push({
                        ...keyword,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedKeywords.push({
                    ...keyword,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedKeywords;

        if (searchTerm) {
            filtered = filtered.filter(keyword =>
                (keyword.keyword && keyword.keyword.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.location && keyword.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (keyword.campaign && keyword.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(keyword =>
                keyword.sheet_type === selectedSheetType
            );
        }

        setFilteredKeywords(filtered);
    };

    const clearFilters = () => {
        setSelectedSheetType('All');
        setSearchTerm('');
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading keywords...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Keyword Performance</h2>
                    <p>Detailed keyword analytics and performance metrics</p>
                </div>
            </div>

            <div className="view-controls">
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search keywords, locations, or campaigns..."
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
                    <span className="table-count">
                        <Hash size={16} />
                        {filteredKeywords.length} keywords
                    </span>
                    <span className="table-total">Total Spend: ${filteredKeywords.reduce((sum, k) => sum + (parseFloat(k.cost) || 0), 0).toFixed(2)}</span>
                </div>
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Location</th>
                                <th>Campaign</th>
                                <th>Sheet Type</th>
                                <th>Cost</th>
                                <th>Clicks</th>
                                <th>CTR</th>
                                <th>Conversions</th>
                                <th>Interactions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredKeywords.map((keyword, index) => (
                                <tr key={index}>
                                    <td className="campaign-cell">{keyword.location || '--'}</td>
                                    <td className="campaign-cell">{keyword.campaign}</td>
                                    <td><span className="badge-sheet">{keyword.sheet_type}</span></td>
                                    <td className="highlight-cell">€{parseFloat(keyword.cost).toFixed(2)}</td>
                                    <td>{parseInt(keyword.clicks).toLocaleString()}</td>
                                    <td>{parseFloat(keyword.ctr).toFixed(2)}%</td>
                                    <td>{parseFloat(keyword.conversions).toFixed(1)}</td>
                                    <td>{parseInt(keyword.interactions).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default KeywordView;
