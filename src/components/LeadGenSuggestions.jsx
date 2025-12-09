import { useState } from 'react';
import { Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';

const suggestionsByModule = {
    'guided-sell': [
        "What's the best product recommendation for an automotive EV traction project?",
        "Show me solutions for customers concerned about efficiency and thermal management",
        "Which Infineon products compete directly with NXP's S32 family?",
        "What are cross-sell opportunities for AURIX microcontrollers?"
    ],
    'live-assist': [
        "How do I handle objections about pricing vs competitors?",
        "What questions should I ask to uncover ASIL-D requirements?",
        "Show me the key talking points for SiC vs IGBT modules",
        "What proof points work best for security provisioning?"
    ],
    'battlecards': [
        "How do I position AURIX against NXP for safety-critical applications?",
        "What are TI's weaknesses in motor control solutions?",
        "Show me pricing intelligence for competing with STMicroelectronics",
        "What trap questions should I avoid when competing with Microchip?"
    ],
    'lead-scout': [
        "What are the best search strategies for finding EV traction engineers?",
        "How do I identify companies moving to 800V architecture?",
        "Show me signals that indicate ASIL-D certification requirements",
        "What keywords indicate datacenter efficiency projects?"
    ],
    'catalog': [
        "Which products are best for high-efficiency power conversion?",
        "Show me all automotive safety-certified microcontrollers",
        "What's the difference between CoolMOS and SiC modules?",
        "Which connectivity solutions work for low-power IoT?"
    ]
};

function LeadGenSuggestions({ module, onSuggestionClick }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const suggestions = suggestionsByModule[module] || [];

    if (suggestions.length === 0) return null;

    return (
        <div className={`lead-gen-suggestions ${isExpanded ? 'expanded' : ''}`}>
            <button
                className="suggestions-toggle"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="suggestions-toggle-left">
                    <Lightbulb size={18} />
                    <span>Smart Assistant Tips</span>
                    <span className="suggestions-count">{suggestions.length}</span>
                </div>
                {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {isExpanded && (
                <div className="suggestions-content">
                    <p className="suggestions-intro">
                        Try these intelligent questions for better sales outcomes:
                    </p>
                    <div className="suggestions-grid-vertical">
                        {suggestions.map((suggestion, index) => (
                            <button
                                key={index}
                                className="suggestion-card-inline"
                                onClick={() => {
                                    if (onSuggestionClick) onSuggestionClick(suggestion);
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

            <style jsx>{`
        .lead-gen-suggestions {
          background: rgba(16, 185, 129, 0.05);
          border: 1px solid rgba(16, 185, 129, 0.2);
          border-radius: 12px;
          overflow: hidden;
          margin-bottom: 24px;
          transition: all 0.3s ease;
        }

        .lead-gen-suggestions.expanded {
          background: rgba(16, 185, 129, 0.08);
          border-color: rgba(16, 185, 129, 0.3);
        }

        .suggestions-toggle {
          width: 100%;
          padding: 16px;
          background: transparent;
          border: none;
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          color: #1e293b;
          font-size: 15px;
          font-weight: 500;
          transition: all 0.2s ease;
        }

        .suggestions-toggle:hover {
          background: rgba(16, 185, 129, 0.1);
        }

        .suggestions-toggle-left {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #10b981;
        }

        .suggestions-count {
          background: rgba(16, 185, 129, 0.2);
          color: #10b981;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;
        }

        .suggestions-content {
          padding: 0 16px 16px;
          animation: slideDown 0.3s ease;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .suggestions-intro {
          margin: 0 0 16px 0;
          color: #64748b;
          font-size: 14px;
        }

        .suggestions-grid-vertical {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .suggestion-card-inline {
          padding: 12px;
          background: rgba(255, 255, 255, 0.6);
          border: 1px solid rgba(16, 185, 129, 0.2);
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s ease;
          text-align: left;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          color: #1e293b;
          font-size: 14px;
          line-height: 1.5;
        }

        .suggestion-card-inline:hover {
          background: rgba(16, 185, 129, 0.1);
          border-color: rgba(16, 185, 129, 0.4);
          transform: translateX(4px);
          box-shadow: 0 2px 8px rgba(16, 185, 129, 0.15);
        }

        .suggestion-icon {
          flex-shrink: 0;
          margin-top: 2px;
          color: #10b981;
        }
      `}</style>
        </div>
    );
}

export default LeadGenSuggestions;
