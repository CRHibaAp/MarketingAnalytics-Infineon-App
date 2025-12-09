import { useState } from 'react';
import { Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';
import { generateContextualSuggestions } from '../utils/chatSuggestions';
import './ViewSuggestions.css';

function ViewSuggestions({ viewType, onSuggestionClick }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const suggestions = generateContextualSuggestions({ viewType });

    return (
        <div className={`view-suggestions ${isExpanded ? 'expanded' : ''}`}>
            <button
                className="suggestions-toggle"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="suggestions-toggle-left">
                    <Lightbulb size={18} />
                    <span>AI Suggestions</span>
                    <span className="suggestions-count">{suggestions.length}</span>
                </div>
                {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {isExpanded && (
                <div className="suggestions-content">
                    <p className="suggestions-intro">
                        Try asking these intelligent questions about your {viewType} data:
                    </p>
                    <div className="suggestions-grid">
                        {suggestions.map((suggestion, index) => (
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
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default ViewSuggestions;
