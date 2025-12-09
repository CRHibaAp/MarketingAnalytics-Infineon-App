import { useState, useEffect } from 'react';
import { Lightbulb, ChevronDown, ChevronUp, RefreshCw, Loader } from 'lucide-react';
import { generateContextualSuggestions } from '../utils/chatSuggestions';
import './ViewSuggestions.css';

function ViewSuggestions({ viewType, onSuggestionClick }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);

    const loadSuggestions = async () => {
        setIsLoading(true);
        console.log('Loading intelligent suggestions for:', viewType);
        try {
            const newSuggestions = await generateContextualSuggestions({ viewType });
            console.log('Generated suggestions:', newSuggestions);
            setSuggestions(newSuggestions);
            setLastUpdated(new Date());
        } catch (error) {
            console.error('Error loading suggestions:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadSuggestions();
    }, [viewType]);

    const handleRefresh = async (e) => {
        e.stopPropagation();
        await loadSuggestions();
    };

    return (
        <div className={`view-suggestions ${isExpanded ? 'expanded' : ''}`}>
            <button
                className="suggestions-toggle"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="suggestions-toggle-left">
                    <Lightbulb size={18} />
                    <span>Smart AI Suggestions</span>
                    {isLoading ? (
                        <Loader size={14} className="spinning" style={{ marginLeft: '8px' }} />
                    ) : (
                        <span className="suggestions-count">{suggestions.length} data-driven</span>
                    )}
                </div>
                {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {isExpanded && (
                <div className="suggestions-content">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <p className="suggestions-intro" style={{ margin: 0 }}>
                            Intelligent questions based on your real {viewType} data:
                        </p>
                        <button
                            onClick={handleRefresh}
                            disabled={isLoading}
                            style={{
                                padding: '6px 12px',
                                backgroundColor: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: isLoading ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '12px',
                                opacity: isLoading ? 0.6 : 1
                            }}
                        >
                            <RefreshCw size={14} className={isLoading ? 'spinning' : ''} />
                            Refresh
                        </button>
                    </div>
                    {lastUpdated && (
                        <p style={{ fontSize: '11px', color: '#64748b', margin: '0 0 12px 0' }}>
                            Updated: {lastUpdated.toLocaleTimeString()}
                        </p>
                    )}
                    <div className="suggestions-grid">
                        {isLoading ? (
                            <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                                <Loader size={24} className="spinning" style={{ margin: '0 auto 8px' }} />
                                <p>Analyzing your data...</p>
                            </div>
                        ) : suggestions.length === 0 ? (
                            <p style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>
                                No suggestions available
                            </p>
                        ) : (
                            suggestions.map((suggestion, index) => (
                                <button
                                    key={index}
                                    className="suggestion-card"
                                    onClick={() => {
                                        onSuggestionClick(suggestion);
                                        setIsExpanded(false);
                                    }}
                                >
                                    <Lightbulb size={14} className="suggestion-icon" />
                                    <span>{suggestion}</span>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default ViewSuggestions;
