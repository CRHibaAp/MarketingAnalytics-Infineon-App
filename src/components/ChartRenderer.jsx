import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#a855f7'];

const labelMap = {
    value: 'Value',
    roas: 'ROAS',
    cost: 'Cost (€)',
    clicks: 'Clicks',
    avgCost: 'Avg Cost (€)',
    globalAvg: 'Global Avg (€)',
    engagement: 'Engagement %',
    expenseIndex: 'Expense Index',
    conversions: 'Conversions',
    revenue: 'Revenue (€)',
    engagements: 'Engagements'
};

function ChartRenderer({ chartData, compact = false }) {
    if (!chartData || !chartData.data || chartData.data.length === 0) {
        return null;
    }

    const chartType = chartData.type || 'bar';
    const data = chartData.data;
    const firstItem = data[0];
    const dataKeys = Object.keys(firstItem).filter(key => key !== 'name');

    if (dataKeys.length === 0) {
        console.error('Chart data has no displayable keys:', chartData);
        return null;
    }

    const height = compact ? 300 : 400;

    const renderBarChart = () => (
        <ResponsiveContainer width="100%" height={height}>
            <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={compact ? 100 : 120}
                    fontSize={compact ? 11 : 12}
                    stroke="#64748b"
                    tick={{ fill: '#475569' }}
                    interval={0}
                />
                <YAxis
                    fontSize={compact ? 11 : 12}
                    stroke="#64748b"
                    tick={{ fill: '#475569' }}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#1e293b'
                    }}
                    labelStyle={{ fontWeight: 'bold', marginBottom: '4px', color: '#0f172a' }}
                />
                <Legend
                    wrapperStyle={{ color: '#334155', paddingTop: compact ? '10px' : '20px' }}
                    iconType="square"
                    iconSize={12}
                />
                {dataKeys.map((key, index) => (
                    <Bar
                        key={key}
                        dataKey={key}
                        fill={COLORS[index % COLORS.length]}
                        name={labelMap[key] || key.charAt(0).toUpperCase() + key.slice(1)}
                        radius={[8, 8, 0, 0]}
                    />
                ))}
            </BarChart>
        </ResponsiveContainer>
    );

    const renderLineChart = () => (
        <ResponsiveContainer width="100%" height={height}>
            <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                    dataKey="name"
                    angle={-45}
                    textAnchor="end"
                    height={compact ? 100 : 120}
                    fontSize={compact ? 11 : 12}
                    stroke="#64748b"
                    tick={{ fill: '#475569' }}
                    interval={0}
                />
                <YAxis
                    fontSize={compact ? 11 : 12}
                    stroke="#64748b"
                    tick={{ fill: '#475569' }}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#1e293b'
                    }}
                    labelStyle={{ fontWeight: 'bold', marginBottom: '4px', color: '#0f172a' }}
                />
                <Legend
                    wrapperStyle={{ color: '#334155', paddingTop: compact ? '10px' : '20px' }}
                    iconType="line"
                    iconSize={12}
                />
                {dataKeys.map((key, index) => (
                    <Line
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stroke={COLORS[index % COLORS.length]}
                        strokeWidth={2}
                        name={labelMap[key] || key.charAt(0).toUpperCase() + key.slice(1)}
                        dot={{ fill: COLORS[index % COLORS.length], r: 4 }}
                        activeDot={{ r: 6 }}
                    />
                ))}
            </LineChart>
        </ResponsiveContainer>
    );

    const renderPieChart = () => {
        const pieData = data.map((item, index) => ({
            name: item.name,
            value: item[dataKeys[0]],
            fill: COLORS[index % COLORS.length]
        }));

        return (
            <ResponsiveContainer width="100%" height={height}>
                <PieChart>
                    <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={true}
                        label={(entry) => `${entry.name}: ${entry.value}`}
                        outerRadius={compact ? 80 : 120}
                        fill="#8884d8"
                        dataKey="value"
                    >
                        {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            backgroundColor: '#fff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            fontSize: '12px',
                            color: '#1e293b'
                        }}
                    />
                    <Legend
                        wrapperStyle={{ color: '#334155', paddingTop: compact ? '10px' : '20px' }}
                        iconType="circle"
                        iconSize={12}
                    />
                </PieChart>
            </ResponsiveContainer>
        );
    };

    return (
        <div className={compact ? "chart-container" : "chart-container-full"}>
            <h4 style={{
                marginTop: '1rem',
                marginBottom: '0.5rem',
                fontSize: compact ? '0.9rem' : '1rem',
                fontWeight: '600',
                color: compact ? '#64748b' : '#1e293b'
            }}>
                {chartData.title}
            </h4>
            {chartType === 'bar' && renderBarChart()}
            {chartType === 'line' && renderLineChart()}
            {chartType === 'pie' && renderPieChart()}
        </div>
    );
}

export default ChartRenderer;
