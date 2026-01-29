import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, MapPin, Target, Euro, MousePointerClick, Hash, Moon, Sun, Bot, Database, Users, Activity, Shield, Award, ChevronDown, ChevronRight } from 'lucide-react';
import Dashboard from './components/Dashboard';
import CampaignView from './components/CampaignView';
import LocationView from './components/LocationView';
import AdView from './components/AdView';
import KeywordView from './components/KeywordView';
import TrafficView from './components/TrafficView';
import CompetitorView from './components/CompetitorView';
import KeywordRankingView from './components/KeywordRankingView';
import Chatbot from './components/Chatbot';
import ChatbotView from './components/ChatbotView';
import DataExplorer from './components/DataExplorer';
import LeadGenAssistant from './components/LeadGenAssistant';
import Auth from './components/Auth';
import { supabase } from './lib/supabase';
import './App.css';

function App() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [activeView, setActiveView] = useState('dashboard');
    const [selectedFilter, setSelectedFilter] = useState(null);
    const [darkMode, setDarkMode] = useState(false);
    const [sidebarVisible, setSidebarVisible] = useState(true);
    const [showSettings, setShowSettings] = useState(false);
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
    const [authTransition, setAuthTransition] = useState('idle');
    const [collapsedGroups, setCollapsedGroups] = useState({});

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            setAuthLoading(false);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            (async () => {
                setUser(session?.user ?? null);
            })();
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (user) {
            loadStats();

            const refreshInterval = setInterval(() => {
                loadStats();
            }, 30000);

            return () => clearInterval(refreshInterval);
        }
    }, [user]);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('darkMode', JSON.stringify(darkMode));
    }, [darkMode]);

    useEffect(() => {
        if (!user) return;

        const INACTIVITY_TIMEOUT = 15 * 60 * 1000;
        let inactivityTimer;

        const resetTimer = () => {
            clearTimeout(inactivityTimer);
            inactivityTimer = setTimeout(async () => {
                await supabase.auth.signOut();
                setUser(null);
            }, INACTIVITY_TIMEOUT);
        };

        const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'mousemove'];
        activityEvents.forEach(event => {
            document.addEventListener(event, resetTimer);
        });

        resetTimer();

        return () => {
            clearTimeout(inactivityTimer);
            activityEvents.forEach(event => {
                document.removeEventListener(event, resetTimer);
            });
        };
    }, [user]);

    const toggleTheme = () => {
        setDarkMode(!darkMode);
    };

    const toggleSidebar = () => {
        setSidebarVisible(!sidebarVisible);
    };

    const toggleGroup = (groupIndex) => {
        setCollapsedGroups(prev => ({
            ...prev,
            [groupIndex]: !prev[groupIndex]
        }));
    };

    const handleSignOut = async () => {
        setAuthTransition('logout');
        setTimeout(async () => {
            await supabase.auth.signOut();
            setUser(null);
            setShowSettings(false);
            setAuthTransition('idle');
        }, 400);
    };

    const handleAuthSuccess = (user) => {
        setAuthTransition('login');
        setTimeout(() => {
            setUser(user);
            setAuthTransition('idle');
        }, 400);
    };

    const loadStats = async () => {
        try {
            const [campaignsRes, locationsRes, adsRes, keywordsRes] = await Promise.all([
                supabase.from('campaigns').select('*'),
                supabase.from('locations').select('*'),
                supabase.from('ads').select('*'),
                supabase.from('keywords').select('*')
            ]);

            const campaignsData = campaignsRes.data || [];
            const locationsData = locationsRes.data || [];
            const adsData = adsRes.data || [];
            const keywordsData = keywordsRes.data || [];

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

            const campaignsCost = campaignsData.reduce((sum, c) => sum + (parseFloat(c.cost) || 0), 0);
            const adsCost = adsData.reduce((sum, a) => sum + (parseFloat(a.cost) || 0), 0);
            const keywordsCost = keywordsData.reduce((sum, k) => sum + (parseFloat(k.cost) || 0), 0);
            const locationsCost = locationsData.reduce((sum, l) => sum + (parseFloat(l.cost) || 0), 0);
            const totalCost = campaignsCost + adsCost + keywordsCost + locationsCost;

            const campaignsClicks = campaignsData.reduce((sum, c) => sum + (parseInt(c.clicks) || 0), 0);
            const adsClicks = adsData.reduce((sum, a) => sum + (parseInt(a.clicks) || 0), 0);
            const keywordsClicks = keywordsData.reduce((sum, k) => sum + (parseInt(k.clicks) || 0), 0);
            const locationsClicks = locationsData.reduce((sum, l) => sum + (parseInt(l.clicks) || 0), 0);
            const totalClicks = campaignsClicks + adsClicks + keywordsClicks + locationsClicks;

            const campaignsConversions = campaignsData.reduce((sum, c) => sum + (parseFloat(c.conversions) || 0), 0);
            const adsConversions = adsData.reduce((sum, a) => sum + (parseFloat(a.conversions) || 0), 0);
            const keywordsConversions = keywordsData.reduce((sum, k) => sum + (parseFloat(k.conversions) || 0), 0);
            const locationsConversions = locationsData.reduce((sum, l) => sum + (parseFloat(l.conversions) || 0), 0);
            const totalConversions = campaignsConversions + adsConversions + keywordsConversions + locationsConversions;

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
            title: 'AD EXPENSE ANALYTICS',
            items: [
                { id: 'campaigns', label: 'Campaigns', icon: Target },
                { id: 'locations', label: 'Locations', icon: MapPin },
                { id: 'keywords', label: 'Keywords', icon: Hash },
                { id: 'ads', label: 'Ads', icon: TrendingUp },
                { id: 'data-explorer', label: 'Data Explorer', icon: Database }
            ]
        },
        {
            title: 'CONTENT ENGAGEMENT ANALYTICS',
            items: [
                { id: 'traffic', label: 'Traffic', icon: Activity },
                { id: 'competitors', label: 'Competitors', icon: Shield },
                { id: 'keyword-rankings', label: 'Keyword Rankings', icon: Award }
            ]
        },
        {
            title: 'AI ASSISTANTS',
            items: [
                { id: 'lead-gen', label: 'Guided Sales Agent', icon: Users },
                { id: 'chatbot', label: 'Marketing Chatbot', icon: Bot }
            ]
        }
    ];

    const handleNavigateToLeadGen = () => {
        setAnimationDirection('enter');
        setIsTransitioning(true);
        setTimeout(() => {
            setActiveView('lead-gen');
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

    if (authLoading) {
        return (
            <div className="loading-container">
                <div className="spinner"></div>
                <p>Loading...</p>
            </div>
        );
    }

    if (!user) {
        return (
            <div className={`auth-transition ${authTransition === 'logout' ? 'fade-out' : 'fade-in'}`}>
                <Auth onAuthSuccess={handleAuthSuccess} />
            </div>
        );
    }

    if (activeView === 'lead-gen') {
        return (
            <div className={`view-transition ${animationDirection === 'enter' ? 'slide-in-right' : animationDirection === 'exit' ? 'slide-out-right' : ''}`}>
                <LeadGenAssistant onBackToLexora={handleBackToMain} />
            </div>
        );
    }

    return (
        <div className={`app view-transition ${authTransition === 'login' ? 'fade-in' : authTransition === 'logout' ? 'fade-out' : ''} ${animationDirection === 'enter' ? 'slide-out-left' : animationDirection === 'exit' ? 'slide-in-left' : ''}`}>
            <aside className={`sidebar ${sidebarVisible ? 'visible' : 'hidden'}`}>
                <div className="sidebar-header">
                    <div className="logo" onClick={toggleSidebar}>
                        <h1>Lexora</h1>
                    </div>
                </div>

                <nav className="nav">
                    {navigationGroups.map((group, groupIndex) => {
                        const isCollapsed = collapsedGroups[groupIndex];
                        const hasTitle = group.title;

                        return (
                            <div key={groupIndex} className={`nav-group ${isCollapsed ? 'collapsed' : ''}`}>
                                {hasTitle ? (
                                    <button
                                        className="nav-group-title clickable"
                                        onClick={() => toggleGroup(groupIndex)}
                                    >
                                        <span>{group.title}</span>
                                        {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                                    </button>
                                ) : (
                                    group.title && <div className="nav-group-title">{group.title}</div>
                                )}
                                <div className={`nav-group-items ${isCollapsed ? 'hidden' : ''}`}>
                                    {group.items.map((item) => {
                                        const Icon = item.icon;
                                        return (
                                            <button
                                                key={item.id}
                                                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                                                onClick={() => {
                                                    if (item.id === 'lead-gen') {
                                                        handleNavigateToLeadGen();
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
                            </div>
                        );
                    })}
                </nav>

                <div className="sidebar-footer">
                    <button
                        className="settings-toggle"
                        onClick={() => setShowSettings(!showSettings)}
                        title="Settings"
                    >
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" width="20" height="20">
                            <line x1="4" y1="6" x2="20" y2="6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            <line x1="4" y1="18" x2="20" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            <circle cx="8" cy="6" r="2" fill="currentColor" />
                            <circle cx="16" cy="12" r="2" fill="currentColor" />
                            <circle cx="12" cy="18" r="2" fill="currentColor" />
                        </svg>
                    </button>

                    <div className={`settings-menu ${showSettings ? 'show' : ''}`}>
                        <div className="settings-menu-content">
                            <div className="settings-item">
                                <span>Theme</span>
                                <button className="theme-switch" onClick={toggleTheme}>
                                    {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                                    <span>{darkMode ? 'Light' : 'Dark'}</span>
                                </button>
                            </div>
                            <div className="settings-divider"></div>
                            <button className="settings-item sign-out" onClick={handleSignOut}>
                                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" width="18" height="18">
                                    <path d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M16 17L21 12L16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                <span>Sign Out</span>
                            </button>
                        </div>
                    </div>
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
                            {activeView === 'traffic' && <TrafficView />}
                            {activeView === 'data-explorer' && <DataExplorer />}
                            {activeView === 'competitors' && <CompetitorView selectedFilter={selectedFilter} onClearFilter={() => setSelectedFilter(null)} />}
                            {activeView === 'keyword-rankings' && <KeywordRankingView selectedFilter={selectedFilter} onClearFilter={() => setSelectedFilter(null)} />}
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
