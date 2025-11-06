import { useState, useEffect } from 'react';
import { Search, Filter, Download, MapPin, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './TableView.css';

function LocationView() {
    const [locations, setLocations] = useState([]);
    const [filteredLocations, setFilteredLocations] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [selectedSheetType, setSelectedSheetType] = useState('All');
    const [showFilters, setShowFilters] = useState(false);
    const [sheetTypes, setSheetTypes] = useState([]);

    useEffect(() => {
        loadLocations();
    }, []);

    useEffect(() => {
        filterLocations();
    }, [searchTerm, locations, selectedSheetType]);

    const loadLocations = async () => {
        try {
            const { data } = await supabase
                .from('locations')
                .select('*')
                .order('cost', { ascending: false })
                .limit(25000);

            const sheetTypeSet = new Set();

            data?.forEach(loc => {
                if (loc.sheet_types && Array.isArray(loc.sheet_types)) {
                    loc.sheet_types.forEach(type => sheetTypeSet.add(type));
                }
            });

            setLocations(data || []);
            setFilteredLocations(data || []);
            setSheetTypes(['All', ...Array.from(sheetTypeSet).sort()]);
        } catch (error) {
            console.error('Error loading locations:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterLocations = () => {
        let expandedLocations = [];

        locations.forEach(location => {
            if (location.sheet_types && location.sheet_types.length > 0) {
                location.sheet_types.forEach(sheetType => {
                    expandedLocations.push({
                        ...location,
                        sheet_type: sheetType
                    });
                });
            } else {
                expandedLocations.push({
                    ...location,
                    sheet_type: 'Standard'
                });
            }
        });

        let filtered = expandedLocations;

        if (searchTerm) {
            filtered = filtered.filter(location =>
                location.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (location.campaign && location.campaign.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (selectedSheetType !== 'All') {
            filtered = filtered.filter(location =>
                location.sheet_type === selectedSheetType
            );
        }

        setFilteredLocations(filtered);
    };

    const clearFilters = () => {
        setSelectedSheetType('All');
        setSearchTerm('');
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading locations...</p>
            </div>
        );
    }

    return (
        <div className="table-view">
            <div className="view-header">
                <div>
                    <h2>Location Performance</h2>
                    <p>Geographic insights with sheet types and trends</p>
                </div>
            </div>

            <div className="view-controls">
                <div className="search-box">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search locations or campaigns..."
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
                        <MapPin size={16} />
                        {filteredLocations.length} locations
                    </span>
                    <span className="table-total">Total Spend: ${filteredLocations.reduce((sum, l) => sum + (parseFloat(l.cost) || 0), 0).toFixed(2)}</span>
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
                                <th>ROAS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLocations.map((location, index) => (
                                <tr key={index}>
                                    <td className="location-cell">
                                        <MapPin size={14} />
                                        {location.location}
                                    </td>
                                    <td className="campaign-cell">{location.campaign}</td>
                                    <td><span className="badge-sheet">{location.sheet_type}</span></td>
                                    <td className="highlight-cell">€{parseFloat(location.cost).toFixed(2)}</td>
                                    <td>{parseInt(location.clicks).toLocaleString()}</td>
                                    <td>{parseFloat(location.ctr).toFixed(2)}%</td>
                                    <td>{parseFloat(location.conversions).toFixed(1)}</td>
                                    <td className="revenue-cell">{parseFloat(location.roas || 0).toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default LocationView;
