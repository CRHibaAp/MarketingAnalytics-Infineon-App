import { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, MousePointerClick, Target, Award, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { supabase } from '../lib/supabase';
import './Dashboard.css';

function Dashboard({ stats }) {
    const [topCampaigns, setTopCampaigns] = useState([]);
    const [topLocations, setTopLocations] = useState([]);
    const [performanceData, setPerformanceData] = useState([]);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            const { data: campaignsData } = await supabase
                .from('campaigns')
                .select('*')
                .order('cost', { ascending: false })
                .limit(1000);

            const campaignMap = {};
            campaignsData?.forEach(camp => {
                if (!camp.campaign || camp.campaign.trim() === '') return;
                if (!campaignMap[camp.campaign]) {
                    campaignMap[camp.campaign] = {
                        name: camp.campaign,
                        cost: 0,
                        clicks: 0,
                        conversions: 0,
                        engagements: 0
                    };
                }
                campaignMap[camp.campaign].cost += parseFloat(camp.cost) || 0;
                campaignMap[camp.campaign].clicks += parseInt(camp.clicks) || 0;
                campaignMap[camp.campaign].engagements += parseInt(camp.engagements) || 0;
            });

            const campaignArray = Object.values(campaignMap)
                .sort((a, b) => b.cost - a.cost)
                .slice(0, 8);

            setTopCampaigns(campaignArray);

            const { data: locationsData } = await supabase
                .from('locations')
                .select('*')
                .order('cost', { ascending: false })
                .limit(5000);

            const locationMap = {};
            locationsData?.forEach(loc => {
                if (!loc.location || loc.location.trim() === '') return;
                if (!locationMap[loc.location]) {
                    locationMap[loc.location] = {
                        name: loc.location,
                        cost: 0,
                        clicks: 0
                    };
                }
                locationMap[loc.location].cost += parseFloat(loc.cost) || 0;
                locationMap[loc.location].clicks += parseInt(loc.clicks) || 0;
            });

            const locationArray = Object.values(locationMap)
                .sort((a, b) => b.cost - a.cost)
                .slice(0, 6);

            setTopLocations(locationArray);

            const perfData = Object.values(campaignMap)
                .sort((a, b) => b.clicks - a.clicks)
                .slice(0, 6)
                .map(c => ({
                    name: c.name ? (c.name.split('-')[1]?.substring(0, 15) || c.name.substring(0, 15) || 'Campaign') : 'Campaign',
                    cost: parseFloat(c.cost.toFixed(2)),
                    clicks: c.clicks,
                    conversions: parseFloat(c.conversions || 0)
                }));

            setPerformanceData(perfData);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        }
    };

    const statCards = [
        {
            title: 'Total Spend',
            value: `€${parseFloat(stats.totalCost).toLocaleString()}`,
            icon: DollarSign,
            color: '#0066cc',
            change: '+12.5%'
        },
        {
            title: 'Total Clicks',
            value: parseInt(stats.totalClicks).toLocaleString(),
            icon: MousePointerClick,
            color: '#00b4d8',
            change: '+8.2%'
        },
        {
            title: 'Conversions',
            value: parseFloat(stats.totalConversions).toLocaleString(),
            icon: Target,
            color: '#10b981',
            change: '+15.7%'
        },
        {
            title: 'Avg CTR',
            value: `${stats.avgCTR}%`,
            icon: TrendingUp,
            color: '#f59e0b',
            change: '+3.4%'
        }
    ];

    const COLORS = ['#0066cc', '#00b4d8', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <div>
                    <h2>Campaign Performance Overview</h2>
                    <p>Real-time analytics and insights</p>
                </div>
            </div>

            <div className="stats-grid">
                {statCards.map((stat, index) => {
                    const Icon = stat.icon;
                    return (
                        <div key={index} className="stat-card" style={{ '--accent-color': stat.color }}>
                            <div className="stat-icon" style={{ background: `${stat.color}15` }}>
                                <Icon size={24} style={{ color: stat.color }} />
                            </div>
                            <div className="stat-content">
                                <p className="stat-label">{stat.title}</p>
                                <h3 className="stat-value">{stat.value}</h3>
                                <span className="stat-change positive">{stat.change}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="charts-grid">
                <div className="chart-card">
                    <div className="chart-header">
                        <div>
                            <h3>Top Campaigns by Spend</h3>
                            <p>Cost distribution across campaigns</p>
                        </div>
                        <BarChart2 size={20} />
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={performanceData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                            <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{
                                    background: 'white',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px',
                                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                }}
                            />
                            <Bar dataKey="cost" fill="#0066cc" radius={[8, 8, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="chart-card">
                    <div className="chart-header">
                        <div>
                            <h3>Clicks & Campaigns</h3>
                            <p>Click performance across top campaigns</p>
                        </div>
                        <TrendingUp size={20} />
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={performanceData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
                            <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{
                                    background: 'white',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '8px',
                                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                }}
                            />
                            <Line type="monotone" dataKey="clicks" stroke="#00b4d8" strokeWidth={3} dot={{ fill: '#00b4d8', r: 4 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="tables-grid">
                <div className="table-card">
                    <div className="table-header">
                        <h3>Top Performing Campaigns</h3>
                        <Award size={20} />
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Campaign</th>
                                    <th>Spend</th>
                                    <th>Clicks</th>
                                    <th>Conv.</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topCampaigns.map((campaign, index) => (
                                    <tr key={index}>
                                        <td className="campaign-name">{campaign.name}</td>
                                        <td className="cost-cell">€{campaign.cost.toFixed(2)}</td>
                                        <td>{campaign.clicks.toLocaleString()}</td>
                                        <td>{campaign.conversions.toFixed(1)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="table-card">
                    <div className="table-header">
                        <h3>Top Locations by Performance</h3>
                        <Award size={20} />
                    </div>
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Location</th>
                                    <th>Spend</th>
                                    <th>Clicks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topLocations.map((location, index) => (
                                    <tr key={index}>
                                        <td className="location-name">{location.name}</td>
                                        <td className="cost-cell">€{location.cost.toFixed(2)}</td>
                                        <td>{location.clicks.toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
