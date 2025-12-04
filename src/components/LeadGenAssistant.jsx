import { useState, useEffect, useRef } from 'react';
import { FileText, Target, Shield, Sparkles, ExternalLink, Loader, Eye, Info, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import './LeadGenAssistant.css';

const Tooltip = ({ children, content }) => {
    const [visible, setVisible] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef(null);
    const tooltipRef = useRef(null);

    const updatePosition = () => {
        if (!triggerRef.current || !tooltipRef.current) return;

        const triggerRect = triggerRef.current.getBoundingClientRect();
        const tooltipRect = tooltipRef.current.getBoundingClientRect();

        const margin = 20;
        const offset = 12;

        let top;
        let left;

        const spaceBelow = window.innerHeight - triggerRect.bottom;
        const spaceAbove = triggerRect.top;
        const spaceRight = window.innerWidth - triggerRect.right;
        const spaceLeft = triggerRect.left;

        if (spaceLeft >= tooltipRect.width + offset) {
            left = triggerRect.left - tooltipRect.width - offset;
            top = triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2);
        } else if (spaceBelow >= tooltipRect.height + offset) {
            top = triggerRect.bottom + offset;
            left = triggerRect.right - tooltipRect.width;
        } else if (spaceAbove >= tooltipRect.height + offset) {
            top = triggerRect.top - tooltipRect.height - offset;
            left = triggerRect.right - tooltipRect.width;
        } else if (spaceRight >= tooltipRect.width + offset) {
            top = triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2);
            left = triggerRect.right + offset;
        } else {
            top = triggerRect.top + (triggerRect.height / 2) - (tooltipRect.height / 2);
            left = triggerRect.left - tooltipRect.width - offset;
        }

        if (left < margin) {
            left = margin;
        }
        if (left + tooltipRect.width > window.innerWidth - margin) {
            left = window.innerWidth - tooltipRect.width - margin;
        }

        if (top < margin) {
            top = margin;
        }
        if (top + tooltipRect.height > window.innerHeight - margin) {
            top = window.innerHeight - tooltipRect.height - margin;
        }

        setPosition({ top, left });
    };

    const handleMouseEnter = () => {
        setVisible(true);
        setTimeout(updatePosition, 0);
    };

    return (
        <div
            className="info-tooltip"
            ref={triggerRef}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={() => setVisible(false)}
        >
            {children}
            {visible && (
                <div
                    ref={tooltipRef}
                    className="tooltip-content"
                    style={{
                        position: 'fixed',
                        top: `${position.top}px`,
                        left: `${position.left}px`,
                        opacity: 1
                    }}
                >
                    {content}
                </div>
            )}
        </div>
    );
};

const extractCampaignsFromData = (allData, categoryCode, subcategoryName) => {
    const campaignsMap = new Map();

    allData.forEach(row => {
        let campaign = row.Campaign || row.campaign || '';
        if (!campaign || campaign === '--') return;

        campaign = String(campaign).trim();
        if (!campaign) return;

        const parts = campaign.split('_');
        if (parts.length < 2) return;

        const prefix = parts[0];
        const prefixParts = prefix.split('-');
        if (prefixParts.length < 2) return;

        const division = prefixParts[1];
        const productInfo = parts.slice(1).join('_');
        const productLine = productInfo.split('.')[0];

        if (division.toLowerCase() === categoryCode.toLowerCase() &&
            productLine.toLowerCase() === subcategoryName.toLowerCase()) {

            if (!campaignsMap.has(campaign)) {
                const id = campaign.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                campaignsMap.set(campaign, {
                    id,
                    name: campaign,
                    description: `Infineon ${productLine} campaign`,
                    metrics: {
                        division,
                        productLine
                    }
                });
            }
        }
    });

    return Array.from(campaignsMap.values()).slice(0, 50);
};

function LeadGenAssistant() {
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedSubcategory, setSelectedSubcategory] = useState(null);
    const [products, setProducts] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState('');
    const [allCampaignData, setAllCampaignData] = useState([]);
    const [previewData, setPreviewData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [searchingLeads, setSearchingLeads] = useState(false);
    const [generatingSalesAsset, setGeneratingSalesAsset] = useState(false);
    const [generatingIntelligence, setGeneratingIntelligence] = useState(false);
    const [leads, setLeads] = useState([]);
    const [salesAsset, setSalesAsset] = useState(null);
    const [intelligence, setIntelligence] = useState([]);
    const [error, setError] = useState(null);
    const [showPreview, setShowPreview] = useState(false);

    useEffect(() => {
        loadCategories();
        loadAllCampaignData();
    }, []);

    useEffect(() => {
        if (selectedCategory) {
            loadSubcategories(selectedCategory.id);
        }
    }, [selectedCategory]);

    useEffect(() => {
        if (selectedCategory && selectedSubcategory && allCampaignData.length > 0) {
            try {
                const extractedProducts = extractCampaignsFromData(
                    allCampaignData,
                    selectedCategory.code,
                    selectedSubcategory.name
                );
                setProducts(extractedProducts);
                if (extractedProducts.length > 0 && !selectedProduct) {
                    setSelectedProduct(extractedProducts[0].id);
                }
                setPreviewData(extractedProducts.slice(0, 10));
            } catch (err) {
                console.error('Error extracting campaigns:', err);
                setError('Failed to extract campaign data');
                setProducts([]);
                setPreviewData([]);
            }
        } else {
            setProducts([]);
            setPreviewData([]);
            setSelectedProduct('');
        }
    }, [selectedCategory, selectedSubcategory, allCampaignData]);

    const loadCategories = async () => {
        setLoadingCategories(true);
        try {
            const { data, error } = await supabase
                .from('product_categories')
                .select('*')
                .order('name');

            if (error) throw error;
            setCategories(data || []);
        } catch (err) {
            console.error('Error loading categories:', err);
            setError('Failed to load categories');
        } finally {
            setLoadingCategories(false);
        }
    };

    const loadSubcategories = async (categoryId) => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('product_subcategories')
                .select('*')
                .eq('category_id', categoryId)
                .order('name');

            if (error) throw error;
            setSubcategories(data || []);
            if (data && data.length > 0) {
                setSelectedSubcategory(data[0]);
            }
        } catch (err) {
            console.error('Error loading subcategories:', err);
            setError('Failed to load subcategories');
        } finally {
            setLoading(false);
        }
    };

    const loadAllCampaignData = async () => {
        setLoading(true);
        try {
            const allData = [];
            const dataTypes = ['Ad', 'Campaign', 'Keyword', 'Location'];
            const files = ['ROAS.csv'];

            for (const dataType of dataTypes) {
                for (const file of files) {
                    try {
                        const filePath = `/data/${dataType}/${file}`;
                        const response = await fetch(filePath);
                        if (response.ok) {
                            const csvText = await response.text();
                            const data = parseCSV(csvText);
                            allData.push(...data);
                        }
                    } catch (err) {
                        console.log(`Could not load ${dataType}/${file}:`, err.message);
                    }
                }
            }

            setAllCampaignData(allData);
        } catch (err) {
            console.error('Error loading campaign data:', err);
        } finally {
            setLoading(false);
        }
    };

    const parseCSV = (csvText) => {
        const lines = csvText.trim().split('\n');
        if (lines.length === 0) return [];

        const headers = lines[0].split(',').map(h => h.trim());
        const data = [];

        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            const row = {};

            headers.forEach((header, index) => {
                const value = values[index];
                if (header === 'Campaign' || header === 'campaign') {
                    row[header] = value;
                } else {
                    row[header] = isNaN(value) || value === '' ? value : parseFloat(value);
                }
            });

            data.push(row);
        }

        return data;
    };

    const handlePreviewData = () => {
        setShowPreview(true);
    };

    const getSelectedProductData = () => {
        return products.find(p => p.id === selectedProduct);
    };

    const handleCreateSalesAsset = async () => {
        if (!selectedProduct) {
            setError('Please select a product first');
            return;
        }

        setGeneratingSalesAsset(true);
        setError(null);
        setSalesAsset(null);

        try {
            const productData = getSelectedProductData();

            if (!productData) {
                throw new Error('Product data not found. Please select a product from the dropdown.');
            }

            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-sales-asset`;

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                    productName: productData.name,
                    productDescription: productData.description,
                    metrics: productData.metrics
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `API error: ${response.status}`);
            }

            const result = await response.json();

            if (result.success) {
                setSalesAsset(result.salesAsset);
            } else {
                throw new Error(result.error || 'Failed to generate sales asset');
            }
        } catch (err) {
            console.error('Error generating sales asset:', err);
            setError(err.message);
        } finally {
            setGeneratingSalesAsset(false);
        }
    };

    const handleGenerateIntelligence = async () => {
        if (!selectedProduct) {
            setError('Please select a product first');
            return;
        }

        setGeneratingIntelligence(true);
        setError(null);
        setIntelligence([]);

        try {
            const productData = getSelectedProductData();

            if (!productData) {
                throw new Error('Product data not found. Please select a product from the dropdown.');
            }

            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-competitive-intelligence`;

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                    productName: productData.name,
                    productDescription: productData.description,
                    metrics: productData.metrics
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `API error: ${response.status}`);
            }

            const result = await response.json();

            if (result.success) {
                setIntelligence(result.intelligence || []);
            } else {
                throw new Error(result.error || 'Failed to generate competitive intelligence');
            }
        } catch (err) {
            console.error('Error generating intelligence:', err);
            setError(err.message);
        } finally {
            setGeneratingIntelligence(false);
        }
    };

    const handleFindLeads = async () => {
        if (!selectedProduct || products.length === 0) {
            setError('Please select a campaign first.');
            return;
        }

        setSearchingLeads(true);
        setError(null);
        setLeads([]);

        try {
            const productData = getSelectedProductData();
            if (!productData) {
                throw new Error('Product data not found');
            }

            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/serper-lead-search`;

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                    category: selectedCategory?.name || '',
                    subcategory: selectedSubcategory?.name || '',
                    productName: productData.name,
                    productDescription: productData.description
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `API error: ${response.status}`);
            }

            const result = await response.json();

            if (result.success) {
                setLeads(result.leads || []);
            } else {
                throw new Error(result.error || 'Failed to search for leads');
            }
        } catch (err) {
            console.error('Error finding leads:', err);
            setError(err.message);
        } finally {
            setSearchingLeads(false);
        }
    };

    const getPlatformIcon = (platform) => {
        switch (platform) {
            case 'LinkedIn':
                return '💼';
            case 'Reddit':
                return '🤖';
            case 'Quora':
                return '🔍';
            default:
                return '🌐';
        }
    };

    const handleClearResults = () => {
        setLeads([]);
        setSalesAsset(null);
        setIntelligence([]);
        setShowPreview(false);
        setError(null);
    };

    const handleClearDataSource = () => {
        setSelectedCategory(null);
        setSelectedSubcategory(null);
        setSubcategories([]);
        setSelectedProduct('');
        setProducts([]);
        setPreviewData([]);
        setShowPreview(false);
        setError(null);
    };

    const hasDataSelected = selectedCategory !== null || selectedSubcategory !== null || selectedProduct !== '';
    const hasResults = leads.length > 0 || salesAsset !== null || intelligence.length > 0 || showPreview;

    return (
        <div className="lead-gen-container">
            <div className="lead-gen-header">
                <div className="lead-gen-header-content">
                    <div className="lead-gen-icon">
                        <Sparkles size={32} color="#2B4170" />
                    </div>
                    <div className="lead-gen-title-section">
                        <h1>Lead Gen Assistant</h1>
                        <p>Analyze product datasheets, discover competitive keywords, and find potential leads across social platforms</p>
                    </div>
                </div>
            </div>

            <div className="lead-gen-content">
                <div className="data-source-card">
                    <h2>Select Data Source</h2>
                    <p>Choose an Infineon division, product line, and campaign to analyze</p>

                    <div className="data-source-selectors">
                        <div className="selector-group">
                            <label>Division</label>
                            <select
                                value={selectedCategory?.id || ''}
                                onChange={(e) => {
                                    const categoryId = e.target.value;
                                    const category = categories.find(c => c.id === categoryId);
                                    setSelectedCategory(category || null);
                                    setSelectedSubcategory(null);
                                    setSubcategories([]);
                                    setProducts([]);
                                    setSelectedProduct('');
                                    setLeads([]);
                                    setSalesAsset(null);
                                    setIntelligence([]);
                                    setShowPreview(false);
                                }}
                                disabled={loadingCategories}
                            >
                                <option value="">Select a division...</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name} ({cat.code.toUpperCase()})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="selector-group">
                            <label>Product Line</label>
                            <select
                                value={selectedSubcategory?.id || ''}
                                onChange={(e) => {
                                    const subcategoryId = e.target.value;
                                    const subcategory = subcategories.find(s => s.id === subcategoryId);
                                    setSelectedSubcategory(subcategory || null);
                                    setProducts([]);
                                    setSelectedProduct('');
                                    setLeads([]);
                                    setSalesAsset(null);
                                    setIntelligence([]);
                                    setShowPreview(false);
                                }}
                                disabled={!selectedCategory || loading}
                            >
                                <option value="">Select a product line...</option>
                                {subcategories.map(sub => (
                                    <option key={sub.id} value={sub.id}>
                                        {sub.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="selector-group">
                            <label>Campaign/Product</label>
                            <select
                                value={selectedProduct}
                                onChange={(e) => setSelectedProduct(e.target.value)}
                                disabled={!selectedCategory || !selectedSubcategory || products.length === 0}
                            >
                                {!selectedCategory || !selectedSubcategory ? (
                                    <option value="">Select division and product line first...</option>
                                ) : products.length === 0 ? (
                                    <option value="">No campaigns found for this combination...</option>
                                ) : (
                                    <>
                                        <option value="">Select a campaign...</option>
                                        {products.map(product => (
                                            <option key={product.id} value={product.id}>{product.name}</option>
                                        ))}
                                    </>
                                )}
                            </select>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '20px', flexWrap: 'wrap' }}>
                        {selectedCategory && selectedSubcategory && (
                            <div className="selected-dataset" style={{ flex: 1, minWidth: '200px' }}>
                                Selected: <strong>{selectedCategory.name}</strong> / <strong>{selectedSubcategory.name}</strong>
                                {products.length > 0 && ` (${products.length} campaigns)`}
                            </div>
                        )}
                        <div style={{ display: 'flex', gap: '12px' }}>
                            {hasDataSelected && (
                                <button
                                    onClick={handleClearDataSource}
                                    className="btn-clear-data"
                                    title="Clear data source selection"
                                >
                                    <X size={16} />
                                    Clear Selection
                                </button>
                            )}
                            {hasResults && (
                                <button
                                    onClick={handleClearResults}
                                    className="btn-clear-results"
                                    title="Clear all results"
                                >
                                    <X size={16} />
                                    Clear Results
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="analysis-actions-section">
                    <h2>Analysis Actions</h2>
                    <p>Select an action to analyze the product datasheet and generate AI-powered insights</p>

                    <div className="action-cards-grid">
                        <button
                            className="action-card blue"
                            onClick={handlePreviewData}
                            disabled={loading || products.length === 0}
                        >
                            <div className="action-card-icon">
                                <Eye size={32} />
                            </div>
                            <h3>Preview Data</h3>
                            <p className="action-card-description">
                                View and explore the selected campaigns
                            </p>
                            <div className="action-card-what-it-does">
                                <strong>What it does:</strong>
                                Displays campaigns matching your selected division and product line. Shows campaign names and structure for analysis.
                            </div>
                        </button>

                        <button
                            className="action-card orange"
                            onClick={handleCreateSalesAsset}
                            disabled={!selectedProduct || generatingSalesAsset}
                        >
                            <div className="action-card-icon">
                                {generatingSalesAsset ? <Loader size={32} className="spin" /> : <FileText size={32} />}
                            </div>
                            <h3>Create Sales Asset</h3>
                            <p className="action-card-description">
                                Generate professional marketing materials
                            </p>
                            <div className="action-card-what-it-does">
                                <strong>What it does:</strong>
                                Generates a professional product flyer with compelling description, target market analysis, and business value propositions. Ready to print, save as PDF, or copy to clipboard.
                            </div>
                        </button>

                        <button
                            className="action-card purple"
                            onClick={handleGenerateIntelligence}
                            disabled={!selectedProduct || generatingIntelligence}
                        >
                            <div className="action-card-icon">
                                {generatingIntelligence ? <Loader size={32} className="spin" /> : <Shield size={32} />}
                            </div>
                            <h3>Competitive Intelligence</h3>
                            <p className="action-card-description">
                                Analyze competitors and market position
                            </p>
                            <div className="action-card-what-it-does">
                                <strong>What it does:</strong>
                                Discovers competitive keywords related to your product. Use these for targeted content creation, SEO optimization, and monitoring competitor activity.
                            </div>
                        </button>

                        <button
                            className="action-card green"
                            onClick={handleFindLeads}
                            disabled={loading || searchingLeads || !selectedProduct || products.length === 0}
                        >
                            <div className="action-card-icon">
                                {searchingLeads ? <Loader size={32} className="spin" /> : <Target size={32} />}
                            </div>
                            <h3>Lead Scout</h3>
                            <p className="action-card-description">
                                Find qualified prospects on social platforms
                            </p>
                            <div className="action-card-what-it-does">
                                <strong>What it does:</strong>
                                Queries LinkedIn, Reddit, Quora, and Twitter to find qualified prospects discussing related topics. Shows contact info and engagement metrics for outreach.
                            </div>
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="error-message">
                        {error}
                    </div>
                )}

                {showPreview && previewData.length > 0 && (
                    <div className="results-section">
                        <div className="results-header">
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', width: '100%' }}>
                                <h3 style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: 0, flex: 1, minWidth: 0 }}>
                                    <Eye size={24} color="#3b82f6" style={{ flexShrink: 0, marginTop: '2px' }} />
                                    <span style={{ wordBreak: 'break-word', lineHeight: '1.4' }}>
                                        Campaign Preview
                                    </span>
                                </h3>
                                <Tooltip content="View campaigns matching your selected division and product line. These campaigns are available for lead generation and analysis.">
                                    <Info size={16} color="#94a3b8" style={{ flexShrink: 0, marginTop: '2px' }} />
                                </Tooltip>
                            </div>
                            <p>Showing {previewData.length} campaigns for {selectedCategory?.name} / {selectedSubcategory?.name}</p>
                        </div>
                        <div className="results-content">
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {previewData.map((campaign, idx) => (
                                    <div key={idx} style={{
                                        padding: '16px',
                                        backgroundColor: '#f8fafc',
                                        borderRadius: '8px',
                                        border: '1px solid #e2e8f0'
                                    }}>
                                        <div style={{ fontWeight: '600', fontSize: '14px', color: '#1e293b', marginBottom: '8px' }}>
                                            {campaign.name}
                                        </div>
                                        <div style={{ fontSize: '13px', color: '#64748b' }}>
                                            {campaign.description}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {salesAsset && (
                    <div className="results-section">
                        <div className="results-header">
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', width: '100%' }}>
                                <h3 style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: 0, flex: 1, minWidth: 0 }}>
                                    <Sparkles size={24} color="#f97316" style={{ flexShrink: 0, marginTop: '2px' }} />
                                    <span style={{ wordBreak: 'break-word', lineHeight: '1.4' }}>
                                        Generated Sales Asset: {salesAsset.title}
                                    </span>
                                </h3>
                                <Tooltip content="AI-generated marketing materials including product description, target market analysis, key features, and competitive advantages. Ready for use in sales presentations and marketing campaigns.">
                                    <Info size={16} color="#94a3b8" style={{ flexShrink: 0, marginTop: '2px' }} />
                                </Tooltip>
                            </div>
                        </div>
                        <div className="results-content">
                            <div style={{ marginBottom: '24px' }}>
                                <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>Headline</h4>
                                <p style={{ fontSize: '14px', lineHeight: '1.6' }}>{salesAsset.content.headline}</p>
                            </div>

                            <div style={{ marginBottom: '24px' }}>
                                <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>Description</h4>
                                <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#6b7280' }}>{salesAsset.content.description}</p>
                            </div>

                            <div style={{ marginBottom: '24px' }}>
                                <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>Target Market</h4>
                                <p style={{ fontSize: '14px', lineHeight: '1.6', color: '#6b7280' }}>{salesAsset.content.targetMarket}</p>
                            </div>

                            <div style={{ marginBottom: '24px' }}>
                                <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>Business Value</h4>
                                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                    {Array.isArray(salesAsset.content.businessValue) ?
                                        salesAsset.content.businessValue.map((value, idx) => (
                                            <li key={idx} style={{ fontSize: '14px', lineHeight: '1.8', color: '#6b7280' }}>{value}</li>
                                        )) :
                                        <li style={{ fontSize: '14px', lineHeight: '1.8', color: '#6b7280' }}>{salesAsset.content.businessValue}</li>
                                    }
                                </ul>
                            </div>

                            <div style={{ marginBottom: '24px' }}>
                                <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>Key Features</h4>
                                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                    {salesAsset.content.keyFeatures.map((feature, idx) => (
                                        <li key={idx} style={{ fontSize: '14px', lineHeight: '1.8', color: '#6b7280' }}>{feature}</li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>Competitive Advantages</h4>
                                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                    {salesAsset.content.competitiveAdvantages.map((advantage, idx) => (
                                        <li key={idx} style={{ fontSize: '14px', lineHeight: '1.8', color: '#6b7280' }}>{advantage}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}

                {intelligence.length > 0 && (
                    <div className="results-section">
                        <div className="results-header">
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', width: '100%' }}>
                                <h3 style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: 0, flex: 1, minWidth: 0 }}>
                                    <Shield size={24} color="#a855f7" style={{ flexShrink: 0, marginTop: '2px' }} />
                                    <span style={{ wordBreak: 'break-word', lineHeight: '1.4' }}>
                                        Competitive Intelligence
                                    </span>
                                </h3>
                                <Tooltip content="Detailed competitive analysis showing strengths, weaknesses, market positioning, and strategic recommendations for each major competitor in your product space.">
                                    <Info size={16} color="#94a3b8" style={{ flexShrink: 0, marginTop: '2px' }} />
                                </Tooltip>
                            </div>
                            <p>Analysis of {intelligence.length} key competitors</p>
                        </div>
                        <div className="results-content">
                            {intelligence.map((comp, idx) => (
                                <div key={idx} style={{
                                    marginBottom: idx < intelligence.length - 1 ? '32px' : 0,
                                    paddingBottom: idx < intelligence.length - 1 ? '32px' : 0,
                                    borderBottom: idx < intelligence.length - 1 ? '1px solid #e2e8f0' : 'none'
                                }}>
                                    <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px' }}>{comp.competitor_name}</h4>

                                    <div style={{ marginBottom: '16px' }}>
                                        <h5 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#dc2626' }}>Strengths</h5>
                                        <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                            {comp.strengths.map((strength, sIdx) => (
                                                <li key={sIdx} style={{ fontSize: '13px', lineHeight: '1.6', color: '#6b7280' }}>{strength}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <h5 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#16a34a' }}>Weaknesses</h5>
                                        <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                            {comp.weaknesses.map((weakness, wIdx) => (
                                                <li key={wIdx} style={{ fontSize: '13px', lineHeight: '1.6', color: '#6b7280' }}>{weakness}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <h5 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>Market Position</h5>
                                        <p style={{ fontSize: '13px', lineHeight: '1.6', color: '#6b7280', margin: 0 }}>{comp.market_position}</p>
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <h5 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#3b82f6' }}>Our Advantages</h5>
                                        <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                            {comp.our_advantages.map((advantage, aIdx) => (
                                                <li key={aIdx} style={{ fontSize: '13px', lineHeight: '1.6', color: '#6b7280' }}>{advantage}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div>
                                        <h5 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>Recommendations</h5>
                                        <p style={{ fontSize: '13px', lineHeight: '1.6', color: '#6b7280', margin: 0 }}>{comp.recommendations}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {leads.length > 0 && (
                    <div className="results-section">
                        <div className="results-header">
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', width: '100%' }}>
                                <h3 style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', margin: 0, flex: 1, minWidth: 0 }}>
                                    <Target size={24} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                                    <span style={{ wordBreak: 'break-word', lineHeight: '1.4' }}>
                                        Qualified Prospects Found
                                    </span>
                                </h3>
                                <Tooltip content="Potential customers found on LinkedIn, Reddit, and Quora discussing topics related to your products. Each lead includes intent scoring, context snippets, and direct links for outreach.">
                                    <Info size={16} color="#94a3b8" style={{ flexShrink: 0, marginTop: '2px' }} />
                                </Tooltip>
                            </div>
                            <p>{leads.length} potential leads with contact information</p>
                        </div>
                        <div className="results-content">
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1200px' }}>
                                    <thead>
                                        <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#475569', minWidth: '140px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>Platform</span>
                                                    <Tooltip content="Source platform where the lead was found (LinkedIn, Reddit, or Quora)">
                                                        <Info size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#475569', minWidth: '150px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>Name</span>
                                                    <Tooltip content="User's name or username on the platform">
                                                        <Info size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#475569', minWidth: '180px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>Title</span>
                                                    <Tooltip content="Professional title or role (primarily from LinkedIn profiles)">
                                                        <Info size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#475569', minWidth: '150px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>Company</span>
                                                    <Tooltip content="Company or organization the person works for">
                                                        <Info size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#475569', minWidth: '100px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>Intent</span>
                                                    <Tooltip content="Intent score (1-10) indicating purchase or engagement likelihood based on keywords in their discussion">
                                                        <Info size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#475569', minWidth: '300px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>Context</span>
                                                    <Tooltip content="Preview of the discussion or post content where the lead mentioned relevant topics">
                                                        <Info size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                            <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: '600', color: '#475569', minWidth: '100px' }}>
                                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                                    <span>Action</span>
                                                    <Tooltip content="Link to view the full discussion or profile">
                                                        <Info size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
                                                    </Tooltip>
                                                </div>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {leads.map((lead, index) => (
                                            <tr key={index} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                <td style={{ padding: '12px', minWidth: '140px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ fontSize: '20px' }}>{getPlatformIcon(lead.platform)}</span>
                                                        <span style={{ fontSize: '13px', fontWeight: '500', color: '#475569' }}>{lead.platform}</span>
                                                    </div>
                                                </td>
                                                <td style={{ padding: '12px', fontWeight: '500', fontSize: '13px', minWidth: '150px' }}>
                                                    {lead.name}
                                                </td>
                                                <td style={{ padding: '12px', fontSize: '13px', color: '#6b7280', minWidth: '180px' }}>
                                                    {lead.title || '-'}
                                                </td>
                                                <td style={{ padding: '12px', fontSize: '13px', color: '#6b7280', minWidth: '150px' }}>
                                                    {lead.company || '-'}
                                                </td>
                                                <td style={{ padding: '12px', minWidth: '100px' }}>
                                                    <span style={{
                                                        display: 'inline-block',
                                                        padding: '4px 8px',
                                                        borderRadius: '4px',
                                                        fontSize: '12px',
                                                        fontWeight: '600',
                                                        backgroundColor: lead.intent_score >= 7 ? '#dcfce7' : lead.intent_score >= 5 ? '#fef3c7' : '#fee2e2',
                                                        color: lead.intent_score >= 7 ? '#166534' : lead.intent_score >= 5 ? '#854d0e' : '#991b1b'
                                                    }}>
                                                        {lead.intent_score}/10
                                                    </span>
                                                </td>
                                                <td style={{ padding: '12px', fontSize: '13px', color: '#6b7280', minWidth: '300px', maxWidth: '400px', whiteSpace: 'normal', lineHeight: '1.5' }}>
                                                    {lead.snippet}
                                                </td>
                                                <td style={{ padding: '12px', minWidth: '100px' }}>
                                                    <a
                                                        href={lead.discussion_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn btn-secondary"
                                                        style={{ textDecoration: 'none', fontSize: '13px', padding: '6px 12px', whiteSpace: 'nowrap' }}
                                                    >
                                                        <ExternalLink size={14} />
                                                        View
                                                    </a>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="loading-spinner">
                        <div className="spinner"></div>
                        <p>Loading data...</p>
                    </div>
                )}
            </div>

        </div>
    );
}

export default LeadGenAssistant;
