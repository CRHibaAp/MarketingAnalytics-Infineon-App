import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, MapPin, Target, Euro, MousePointerClick, Hash } from 'lucide-react';
import Dashboard from './components/Dashboard';
import CampaignView from './components/CampaignView';
import LocationView from './components/LocationView';
import AdView from './components/AdView';
import KeywordView from './components/KeywordView';
import { supabase } from './lib/supabase';
import './App.css';

function App() {
    const [activeView, setActiveView] = useState('dashboard');
    const [stats, setStats] = useState({
        totalCampaigns: 0,
        totalCost: 0,
        totalClicks: 0,
        totalConversions: 0,
        avgCTR: 0,
        totalRevenue: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    const loadStats = async () => {
        try {
            const [campaignsRes, locationsRes, adsRes] = await Promise.all([
                supabase.from('campaigns').select('*'),
                supabase.from('locations').select('*'),
                supabase.from('ads').select('*')
            ]);

            const campaigns = campaignsRes.data || [];
            const locations = locationsRes.data || [];
            const ads = adsRes.data || [];

            const totalCost = locations.reduce((sum, loc) => sum + (parseFloat(loc.cost) || 0), 0);
            const totalClicks = locations.reduce((sum, loc) => sum + (parseInt(loc.clicks) || 0), 0);
            const totalConversions = locations.reduce((sum, loc) => sum + (parseFloat(loc.conversions) || 0), 0);
            const totalRevenue = ads.reduce((sum, ad) => sum + (parseFloat(ad.revenue) || 0), 0);
            const avgCTR = locations.length > 0
                ? locations.reduce((sum, loc) => sum + (parseFloat(loc.ctr) || 0), 0) / locations.length
                : 0;

            setStats({
                totalCampaigns: campaigns.length,
                totalCost: totalCost.toFixed(2),
                totalClicks,
                totalConversions: totalConversions.toFixed(2),
                avgCTR: avgCTR.toFixed(2),
                totalRevenue: totalRevenue.toFixed(2)
            });
        } catch (error) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const navigation = [
        { id: 'dashboard', label: 'Overview', icon: BarChart3 },
        { id: 'campaigns', label: 'Campaigns', icon: Target },
        { id: 'locations', label: 'Locations', icon: MapPin },
        { id: 'keywords', label: 'Keywords', icon: Hash },
        { id: 'ads', label: 'Ads', icon: TrendingUp }
    ];

    return (
        <div className="app">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="logo">
                        <BarChart3 size={32} strokeWidth={2.5} />
                        <h1>Infineon Analytics</h1>
                    </div>
                </div>

                <nav className="nav">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                                onClick={() => setActiveView(item.id)}
                            >
                                <Icon size={20} />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                <div className="sidebar-footer">
                    <div className="stats-mini">
                        <div className="stat-item">
                            <Euro size={16} />
                            <span>€{stats.totalCost}</span>
                        </div>
                        <div className="stat-item">
                            <MousePointerClick size={16} />
                            <span>{stats.totalClicks.toLocaleString()}</span>
                        </div>
                    </div>
                </div>
            </aside>

            <main className="main-content">
                <div className="content-wrapper">
                    {loading ? (
                        <div className="loading-container">
                            <div className="spinner"></div>
                            <p>Loading analytics data...</p>
                        </div>
                    ) : (
                        <>
                            {activeView === 'dashboard' && <Dashboard stats={stats} />}
                            {activeView === 'campaigns' && <CampaignView />}
                            {activeView === 'locations' && <LocationView />}
                            {activeView === 'keywords' && <KeywordView />}
                            {activeView === 'ads' && <AdView />}
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}

export default App;
