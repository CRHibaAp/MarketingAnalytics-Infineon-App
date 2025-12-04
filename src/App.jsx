import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, MapPin, Target, Euro, MousePointerClick, Hash, Moon, Sun, Bot, Database, Users, Briefcase } from 'lucide-react';
import Dashboard from './components/Dashboard';
import CampaignView from './components/CampaignView';
import LocationView from './components/LocationView';
import AdView from './components/AdView';
import KeywordView from './components/KeywordView';
import Chatbot from './components/Chatbot';
import ChatbotView from './components/ChatbotView';
import DataExplorer from './components/DataExplorer';
import LeadGenAssistant from './components/LeadGenAssistant';
import SalesAssistant from './components/SalesAssistant';
import { supabase } from './lib/supabase';
import './App.css';

function App() {
    const [activeView, setActiveView] = useState('dashboard');
    const [selectedFilter, setSelectedFilter] = useState(null);
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem('darkMode');
        return saved !== null ? JSON.parse(saved) : false;
    });
    const [sidebarVisible, setSidebarVisible] = useState(true);
    const [stats, setStats] = useState({
        totalCampaigns: 0,
        totalCost: 0,
        totalClicks: 0,
        totalConversions: 0,
        avgCTR: 0,
        totalRevenue: 0
    });
    const [loading, setLoading] = useState(true);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [animationDirection, setAnimationDirection] = useState(null);

    useEffect(() => {
        loadStats();

        // Auto-refresh every 30 seconds
        const refreshInterval = setInterval(() => {
            loadStats();
        }, 30000);

        return () => clearInterval(refreshInterval);
    }, []);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
        localStorage.setItem('darkMode', JSON.stringify(darkMode));
    }, [darkMode]);

    const toggleTheme = () => {
        setDarkMode(!darkMode);
    };

    const toggleSidebar = () => {
        setSidebarVisible(!sidebarVisible);
    };

    const loadStats = async () => {
        try {
            const [campaignsRes, locationsRes, adsRes] = await Promise.all([
                supabase.from('campaigns').select('*'),
                supabase.from('locations').select('*'),
                supabase.from('ads').select('*')
            ]);

            const campaignsData = campaignsRes.data || [];
            const locationsData = locationsRes.data || [];
            const adsData = adsRes.data || [];

            const campaignMap = {};
            campaignsData.forEach(camp => {
                if (!camp.campaign || camp.campaign.trim() === '') return;
                if (!campaignMap[camp.campaign]) {
                    campaignMap[camp.campaign] = {
                        cost: 0,
                        clicks: 0,
                        conversions: 0,
                        ctr: 0,
                        count: 0
                    };
                }
                campaignMap[camp.campaign].cost += parseFloat(camp.cost) || 0;
                campaignMap[camp.campaign].clicks += parseInt(camp.clicks) || 0;
                campaignMap[camp.campaign].conversions += parseFloat(camp.conversions) || 0;
                campaignMap[camp.campaign].ctr += parseFloat(camp.ctr) || 0;
                campaignMap[camp.campaign].count += 1;
            });

            const uniqueCampaigns = Object.values(campaignMap);
            const totalCost = uniqueCampaigns.reduce((sum, c) => sum + c.cost, 0);
            const totalClicks = uniqueCampaigns.reduce((sum, c) => sum + c.clicks, 0);
            const totalConversions = uniqueCampaigns.reduce((sum, c) => sum + c.conversions, 0);

            const totalCTRSum = uniqueCampaigns.reduce((sum, c) => sum + c.ctr, 0);
            const avgCTR = uniqueCampaigns.length > 0 ? totalCTRSum / uniqueCampaigns.length : 0;

            const adMap = {};
            adsData.forEach(ad => {
                const adName = ad.ad_name || '--';
                if (!adName || adName.trim() === '' || adName === '--') return;
                if (!adMap[adName]) {
                    adMap[adName] = { revenue: 0 };
                }
                adMap[adName].revenue += parseFloat(ad.revenue) || 0;
            });

            const totalRevenue = Object.values(adMap).reduce((sum, ad) => sum + ad.revenue, 0);

            setStats({
                totalCampaigns: uniqueCampaigns.length,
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

    const navigationGroups = [
        {
            items: [
                { id: 'dashboard', label: 'Overview', icon: BarChart3 }
            ]
        },
        {
            title: 'CAMPAIGN ANALYTICS',
            items: [
                { id: 'campaigns', label: 'Campaigns', icon: Target },
                { id: 'locations', label: 'Locations', icon: MapPin },
                { id: 'keywords', label: 'Keywords', icon: Hash },
                { id: 'ads', label: 'Ads', icon: TrendingUp },
                { id: 'data-explorer', label: 'Data Explorer', icon: Database }
            ]
        },
        {
            title: 'AI ASSISTANTS',
            items: [
                { id: 'lead-gen', label: 'Lead Gen Assistant', icon: Users },
                { id: 'sales-assistant', label: 'Sales Assistant', icon: Briefcase },
                { id: 'chatbot', label: 'Lexora AI', icon: Bot }
            ]
        }
    ];

    const handleNavigateToSales = () => {
        setAnimationDirection('enter');
        setIsTransitioning(true);
        setTimeout(() => {
            setActiveView('sales-assistant');
            setIsTransitioning(false);
        }, 300);
    };

    const handleBackToMain = () => {
        setAnimationDirection('exit');
        setIsTransitioning(true);
        setTimeout(() => {
            setActiveView('dashboard');
            setIsTransitioning(false);
            setAnimationDirection(null);
        }, 300);
    };

    if (activeView === 'sales-assistant') {
        return (
            <div className={`view-transition ${animationDirection === 'enter' ? 'slide-in-right' : animationDirection === 'exit' ? 'slide-out-right' : ''}`}>
                <SalesAssistant onBackToLexora={handleBackToMain} />
            </div>
        );
    }

    return (
        <div className={`app view-transition ${animationDirection === 'enter' ? 'slide-out-left' : animationDirection === 'exit' ? 'slide-in-left' : ''}`}>
            <aside className={`sidebar ${sidebarVisible ? 'visible' : 'hidden'}`}>
                <div className="sidebar-header">
                    <div className="logo" onClick={toggleSidebar}>
                        <h1>Lexora</h1>
                    </div>
                </div>

                <nav className="nav">
                    {navigationGroups.map((group, groupIndex) => (
                        <div key={groupIndex} className="nav-group">
                            {group.title && <div className="nav-group-title">{group.title}</div>}
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.id}
                                        className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                                        onClick={() => {
                                            if (item.id === 'sales-assistant') {
                                                handleNavigateToSales();
                                            } else {
                                                setActiveView(item.id);
                                                if (item.id === 'dashboard') {
                                                    setSelectedFilter(null);
                                                }
                                            }
                                        }}
                                    >
                                        <Icon size={20} />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <button className="theme-toggle" onClick={toggleTheme} title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
                        {darkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                </div>
            </aside>

            {!sidebarVisible && (
                <button className="floating-toggle" onClick={toggleSidebar} title="Show sidebar">
                    <BarChart3 size={24} />
                </button>
            )}

            <main className={`main-content ${sidebarVisible ? '' : 'full-width'}`}>
                <div className="content-wrapper">
                    {loading ? (
                        <div className="loading-container">
                            <div className="spinner"></div>
                            <p>Loading analytics data...</p>
                        </div>
                    ) : (
                        <>
                            {activeView === 'dashboard' && <Dashboard stats={stats} onNavigate={(view, filter) => {
                                setActiveView(view);
                                setSelectedFilter(filter);
                            }} />}
                            {activeView === 'campaigns' && <CampaignView selectedFilter={selectedFilter} onClearFilter={() => setSelectedFilter(null)} />}
                            {activeView === 'locations' && <LocationView selectedFilter={selectedFilter} onClearFilter={() => setSelectedFilter(null)} />}
                            {activeView === 'keywords' && <KeywordView selectedFilter={selectedFilter} onClearFilter={() => setSelectedFilter(null)} />}
                            {activeView === 'ads' && <AdView selectedFilter={selectedFilter} onClearFilter={() => setSelectedFilter(null)} />}
                            {activeView === 'data-explorer' && <DataExplorer />}
                            {activeView === 'lead-gen' && <LeadGenAssistant />}
                            {activeView === 'chatbot' && <ChatbotView />}
                        </>
                    )}
                </div>
            </main>

            <Chatbot />
        </div>
    );
}

export default App;
