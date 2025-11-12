# Infineon Campaign Analytics Dashboard

A modern, interactive analytics dashboard for visualizing and analyzing Infineon's advertising campaign performance across multiple channels and regions.

## Features

- **Real-time Dashboard**: Overview of key metrics including spend, clicks, conversions, and CTR
- **Campaign Analytics**: Detailed performance tracking for all campaigns
- **Location Insights**: Geographic analysis of campaign performance
- **Ad Performance**: Individual ad-level metrics and analytics
- **Interactive Charts**: Beautiful visualizations using Recharts
- **Search & Filters**: Quickly find and filter data
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Modern UI**: Clean, professional interface with smooth animations

## Tech Stack

- **Frontend**: React + Vite
- **Database**: Supabase (PostgreSQL)
- **Charts**: Recharts
- **Icons**: Lucide React
- **Styling**: Custom CSS with CSS Variables

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Supabase account and project

### Installation

1. Install dependencies:
```bash
npm install
```

2. Environment variables are already configured in `.env`

3. Import data (if not already done):
```bash
node import_data.js
```

4. Start the development server:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
```

## Data Structure

The dashboard analyzes 4 main datasets:

- **Campaigns**: Campaign-level performance metrics
- **Locations**: Geographic performance data
- **Ads**: Individual ad performance
- **Keywords**: Keyword-level analytics (available in database)

## Features Overview

### Dashboard
- Key performance indicators (KPIs)
- Top campaigns by spend
- Clicks & conversions trends
- Top performing locations
- Interactive charts and visualizations

### Campaign View
- Complete campaign listing
- Cost, clicks, and CTR analysis
- Conversion tracking
- Average cost per click

### Location View
- Geographic performance breakdown
- Regional spend analysis
- Location-based conversions
- Campaign-location correlation

### Ad View
- Individual ad performance
- Impression and engagement metrics
- Revenue tracking
- Direct links to ad destinations

## Database Schema

Tables created in Supabase:
- `campaigns` - Campaign summary data
- `locations` - Geographic performance
- `keywords` - Keyword performance
- `ads` - Individual ad metrics

All tables have RLS (Row Level Security) enabled with public read access.

## Design Highlights

- **Color Palette**: Professional blues and greens with accent colors
- **Typography**: Inter font family for modern readability
- **Animations**: Smooth transitions and hover effects
- **Accessibility**: Proper contrast ratios and semantic HTML
- **Performance**: Optimized charts and data rendering

## License

Private project for Infineon Technologies campaign analysis.
