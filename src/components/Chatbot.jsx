import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Lightbulb, History, Trash2, RefreshCw, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { generateContextualSuggestions } from '../utils/chatSuggestions';
import ChartRenderer from './ChartRenderer';
import './Chatbot.css';

function Chatbot() {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [conversationHistory, setConversationHistory] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [conversationId, setConversationId] = useState(null);
    const [showHistory, setShowHistory] = useState(false);
    const [pastConversations, setPastConversations] = useState([]);
    const [contextualSuggestions, setContextualSuggestions] = useState([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Load or create conversation when chatbot opens
    useEffect(() => {
        if (isOpen && !conversationId) {
            loadOrCreateConversation();
        }
    }, [isOpen]);

    useEffect(() => {
        const loadSuggestions = async () => {
            setLoadingSuggestions(true);
            console.log('Loading chatbot suggestions based on conversation history');
            try {
                const suggestions = await generateContextualSuggestions({
                    conversationHistory,
                    viewType: 'general'
                });
                console.log('Chatbot suggestions loaded:', suggestions);
                setContextualSuggestions(suggestions);
            } catch (error) {
                console.error('Error loading chatbot suggestions:', error);
            } finally {
                setLoadingSuggestions(false);
            }
        };
        loadSuggestions();
    }, [conversationHistory, isOpen]);

    useEffect(() => {
        const handleOpenWithQuery = (event) => {
            setIsOpen(true);
            setTimeout(() => {
                setInputValue(event.detail);
                setShowSuggestions(false);
            }, 100);
        };

        window.addEventListener('openChatWithQuery', handleOpenWithQuery);
        return () => window.removeEventListener('openChatWithQuery', handleOpenWithQuery);
    }, []);

    const loadOrCreateConversation = async () => {
        try {
            // Create a new conversation
            const { data: newConversation, error } = await supabase
                .from('chat_conversations')
                .insert({ title: 'New Conversation' })
                .select()
                .single();

            if (error) throw error;

            setConversationId(newConversation.id);

            // Add welcome message
            const welcomeMessage = {
                id: Date.now(),
                text: "Hello! I'm Marketing Chatbot, your intelligent analytics advisor. I can help you explore your campaign data and provide insights. What would you like to know?",
                sender: 'bot',
                timestamp: new Date()
            };

            setMessages([welcomeMessage]);

            // Save welcome message to database
            await supabase
                .from('chat_messages')
                .insert({
                    conversation_id: newConversation.id,
                    role: 'assistant',
                    content: welcomeMessage.text
                });
        } catch (error) {
            console.error('Error creating conversation:', error);
        }
    };

    const loadPastConversations = async () => {
        try {
            const { data, error } = await supabase
                .from('chat_conversations')
                .select('*')
                .order('updated_at', { ascending: false })
                .limit(10);

            if (error) throw error;
            setPastConversations(data || []);
        } catch (error) {
            console.error('Error loading conversations:', error);
        }
    };

    const loadConversation = async (convId) => {
        try {
            const { data: messages, error } = await supabase
                .from('chat_messages')
                .select('*')
                .eq('conversation_id', convId)
                .order('created_at', { ascending: true });

            if (error) throw error;

            const loadedMessages = messages.map((msg, index) => ({
                id: index + 1,
                text: msg.content,
                sender: msg.role === 'user' ? 'user' : 'bot',
                timestamp: new Date(msg.created_at),
                chartData: msg.chart_data
            }));

            setMessages(loadedMessages);
            setConversationId(convId);
            setShowHistory(false);

            // Rebuild conversation history for AI context
            const history = messages.map(msg => ({
                role: msg.role,
                content: msg.content
            }));
            setConversationHistory(history.slice(-10));
        } catch (error) {
            console.error('Error loading conversation:', error);
        }
    };

    const startNewConversation = () => {
        setConversationId(null);
        setMessages([]);
        setConversationHistory([]);
        setShowHistory(false);
        loadOrCreateConversation();
    };

    const deleteConversation = async (convId, e) => {
        e.stopPropagation();

        try {
            const { error } = await supabase
                .from('chat_conversations')
                .delete()
                .eq('id', convId);

            if (error) throw error;

            if (convId === conversationId) {
                startNewConversation();
            }
            loadPastConversations();
        } catch (error) {
            console.error('Error deleting conversation:', error);
            alert('Failed to delete conversation');
        }
    };

    const handleSendMessage = async () => {
        if (!inputValue.trim() || !conversationId) return;

        const userMessage = {
            id: messages.length + 1,
            text: inputValue,
            sender: 'user',
            timestamp: new Date()
        };

        const messageText = inputValue;
        setMessages(prev => [...prev, userMessage]);
        setInputValue('');
        setIsTyping(true);

        try {
            // Save user message to database
            await supabase
                .from('chat_messages')
                .insert({
                    conversation_id: conversationId,
                    role: 'user',
                    content: messageText
                });

            const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-assistant`;

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
                },
                body: JSON.stringify({
                    message: messageText,
                    conversationHistory: conversationHistory
                }),
            });

            if (!response.ok) {
                let errorData = {};
                try {
                    const text = await response.text();
                    errorData = text ? JSON.parse(text) : {};
                } catch (e) {
                    console.error('Failed to parse error response:', e);
                }
                const errorMsg = errorData.error || errorData.details || `Failed to get response from chatbot (Status: ${response.status})`;
                console.error('API Error Response:', errorData);
                throw new Error(errorMsg);
            }

            const data = await response.json();
            
            if (data.error) {
                console.error('Error in response data:', data);
                throw new Error(data.error || data.details || 'An error occurred while processing your request');
            }

            console.log('Chatbot response data:', data);
            console.log('Chart data received:', data.chartData);

            const newHistory = [
                ...conversationHistory,
                { role: 'user', content: messageText },
                { role: 'assistant', content: data.response }
            ];
            setConversationHistory(newHistory.slice(-10));

            const botMessage = {
                id: messages.length + 2,
                text: data.response,
                sender: 'bot',
                timestamp: new Date(),
                chartData: data.chartData || null
            };

            console.log('Bot message created:', botMessage);

            setMessages(prev => [...prev, botMessage]);

            // Save bot message to database
            await supabase
                .from('chat_messages')
                .insert({
                    conversation_id: conversationId,
                    role: 'assistant',
                    content: data.response,
                    chart_data: data.chartData
                });

            // Update conversation title with first user message
            if (messages.length === 1) {
                const title = messageText.substring(0, 50) + (messageText.length > 50 ? '...' : '');
                await supabase
                    .from('chat_conversations')
                    .update({ title })
                    .eq('id', conversationId);
            }
        } catch (error) {
            console.error('Chatbot error:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
            
            let errorText = "I'm having trouble connecting right now. Please try again in a moment.";
            
            if (error instanceof Error) {
                errorText = error.message || errorText;
            } else if (typeof error === 'string') {
                errorText = error;
            } else if (error && typeof error === 'object' && 'message' in error) {
                errorText = String(error.message);
            }
            
            const errorMessage = {
                id: messages.length + 2,
                text: errorText,
                sender: 'bot',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };


    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleQuickAction = (action) => {
        setInputValue(action);
        setShowSuggestions(false);
    };

    const refreshSuggestions = async () => {
        setLoadingSuggestions(true);
        try {
            const suggestions = await generateContextualSuggestions({
                conversationHistory,
                viewType: 'general'
            });
            setContextualSuggestions(suggestions);
        } catch (error) {
            console.error('Error refreshing suggestions:', error);
        } finally {
            setLoadingSuggestions(false);
        }
    };

    return (
        <>
            <button
                className={`chatbot-toggle ${isOpen ? 'hidden' : ''}`}
                onClick={() => setIsOpen(true)}
                title="Open chat assistant"
            >
                <Bot size={24} />
            </button>

            {isOpen && (
                <div className="chatbot-container">
                    <div className="chatbot-header">
                        <div className="chatbot-header-content">
                            <Bot size={24} />
                            <div>
                                <h3>Marketing Chatbot</h3>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                className="chatbot-history-btn"
                                onClick={() => {
                                    setShowHistory(!showHistory);
                                    if (!showHistory) loadPastConversations();
                                }}
                                title="View chat history"
                            >
                                <History size={20} />
                            </button>
                            <button
                                className="chatbot-close"
                                onClick={() => setIsOpen(false)}
                                title="Close chat"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>

                    {showHistory ? (
                        <div className="chat-history">
                            <div style={{ padding: '16px', borderBottom: '1px solid #e2e8f0' }}>
                                <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', color: '#1e293b' }}>Chat History</h3>
                                <button
                                    onClick={startNewConversation}
                                    style={{
                                        padding: '8px 16px',
                                        backgroundColor: '#10b981',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '14px',
                                        width: '100%'
                                    }}
                                >
                                    Start New Conversation
                                </button>
                            </div>
                            <div style={{ padding: '16px', overflowY: 'auto', maxHeight: '400px' }}>
                                {pastConversations.length === 0 ? (
                                    <p style={{ color: '#64748b', fontSize: '14px' }}>No past conversations</p>
                                ) : (
                                    pastConversations.map(conv => (
                                        <div
                                            key={conv.id}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                padding: '12px',
                                                marginBottom: '8px',
                                                backgroundColor: conv.id === conversationId ? '#f0fdf4' : '#f8fafc',
                                                border: conv.id === conversationId ? '2px solid #10b981' : '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseEnter={(e) => {
                                                if (conv.id !== conversationId) {
                                                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                if (conv.id !== conversationId) {
                                                    e.currentTarget.style.backgroundColor = '#f8fafc';
                                                }
                                            }}
                                        >
                                            <div onClick={() => loadConversation(conv.id)} style={{ flex: 1 }}>
                                                <p style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: '500', color: '#1e293b' }}>
                                                    {conv.title}
                                                </p>
                                                <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                                                    {new Date(conv.updated_at).toLocaleString()}
                                                </p>
                                            </div>
                                            <button
                                                onClick={(e) => deleteConversation(conv.id, e)}
                                                style={{
                                                    padding: '6px',
                                                    backgroundColor: 'transparent',
                                                    border: '1px solid #ef4444',
                                                    borderRadius: '4px',
                                                    color: '#ef4444',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    transition: 'all 0.2s',
                                                    marginLeft: '8px'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.backgroundColor = '#ef4444';
                                                    e.currentTarget.style.color = 'white';
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.backgroundColor = 'transparent';
                                                    e.currentTarget.style.color = '#ef4444';
                                                }}
                                                title="Delete conversation"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="chatbot-messages">
                            {messages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`message ${message.sender === 'user' ? 'message-user' : 'message-bot'}`}
                                >
                                    <div className="message-avatar">
                                        {message.sender === 'user' ? <User size={16} /> : <Bot size={16} />}
                                    </div>
                                    <div className="message-content">
                                        <p style={{ whiteSpace: 'pre-wrap' }}>{message.text}</p>
                                        {message.chartData && (
                                            <ChartRenderer chartData={message.chartData} compact={true} />
                                        )}
                                        <span className="message-time">
                                            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </div>
                            ))}

                            {isTyping && (
                                <div className="message message-bot">
                                    <div className="message-avatar">
                                        <Bot size={16} />
                                    </div>
                                    <div className="message-content">
                                        <div className="typing-indicator">
                                            <span></span>
                                            <span></span>
                                            <span></span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>
                    )}

                    {showSuggestions && (
                        <div className="quick-actions">
                            <div className="suggestions-header">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Lightbulb size={16} />
                                    <span>Smart AI Suggestions</span>
                                    {loadingSuggestions && <Loader size={14} className="spinning" />}
                                </div>
                                <button
                                    onClick={refreshSuggestions}
                                    disabled={loadingSuggestions}
                                    style={{
                                        padding: '4px 8px',
                                        backgroundColor: '#10b981',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: loadingSuggestions ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        fontSize: '11px',
                                        opacity: loadingSuggestions ? 0.6 : 1
                                    }}
                                >
                                    <RefreshCw size={12} className={loadingSuggestions ? 'spinning' : ''} />
                                    Refresh
                                </button>
                            </div>
                            {loadingSuggestions ? (
                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                                    <Loader size={20} className="spinning" style={{ margin: '0 auto 8px' }} />
                                    <p style={{ fontSize: '12px', margin: 0 }}>Analyzing your data...</p>
                                </div>
                            ) : contextualSuggestions.length === 0 ? (
                                <p style={{ textAlign: 'center', color: '#64748b', padding: '20px', fontSize: '12px', margin: 0 }}>
                                    No suggestions available
                                </p>
                            ) : (
                                contextualSuggestions.map((action, index) => (
                                    <button
                                        key={index}
                                        className="quick-action-btn"
                                        onClick={() => handleQuickAction(action)}
                                    >
                                        {action}
                                    </button>
                                ))
                            )}
                        </div>
                    )}

                    <div className="chatbot-input">
                        <button
                            className="suggestions-btn"
                            onClick={() => setShowSuggestions(!showSuggestions)}
                            title="Show suggestions"
                        >
                            <Lightbulb size={20} />
                        </button>
                        <input
                            type="text"
                            placeholder="Ask me anything about your analytics..."
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyPress={handleKeyPress}
                            onFocus={() => setShowSuggestions(false)}
                        />
                        <button
                            className="send-button"
                            onClick={handleSendMessage}
                            disabled={!inputValue.trim()}
                        >
                            <Send size={20} />
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}

export default Chatbot;
