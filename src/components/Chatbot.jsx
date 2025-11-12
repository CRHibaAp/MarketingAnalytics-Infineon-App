import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Lightbulb, History, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { supabase } from '../lib/supabase';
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
                text: "Hello! I'm Lexora AI, your intelligent analytics advisor. I can help you explore your campaign data and provide insights. What would you like to know?",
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
        if (!confirm('Are you sure you want to delete this conversation?')) return;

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
                },
                body: JSON.stringify({
                    message: messageText,
                    conversationHistory: conversationHistory
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to get response from chatbot');
            }

            const data = await response.json();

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
            const errorMessage = {
                id: messages.length + 2,
                text: "I'm having trouble connecting right now. Please try again in a moment.",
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

    const quickActions = [
        "Show me a chart of ROAS analysis",
        "Visualize campaigns with high cost",
        "Show me low engagement campaigns",
        "Create a chart for expense trends",
        "Show me a graph of top performing campaigns",
        "Which keywords are most expensive?",
        "Visualize location performance",
        "Show me a chart of top locations by cost",
        "What campaigns have the best ROAS?",
        "Show me ad performance data",
        "Which locations are underperforming?",
        "Create a visualization of keyword costs"
    ];

    const handleQuickAction = (action) => {
        setInputValue(action);
        setShowSuggestions(false);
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
                                <h3>Lexora AI</h3>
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
                                            <div className="chart-container">
                                                {console.log('Rendering chart with data:', message.chartData)}
                                                <h4 style={{ marginTop: '1rem', marginBottom: '0.5rem', fontSize: '0.9rem', color: '#64748b' }}>
                                                    {message.chartData.title}
                                                </h4>
                                                <ResponsiveContainer width="100%" height={300}>
                                                    <BarChart data={message.chartData.data}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                                        <XAxis
                                                            dataKey="name"
                                                            angle={-45}
                                                            textAnchor="end"
                                                            height={100}
                                                            fontSize={11}
                                                            stroke="#334155"
                                                            tick={{ fill: '#334155' }}
                                                        />
                                                        <YAxis
                                                            fontSize={11}
                                                            stroke="#334155"
                                                            tick={{ fill: '#334155' }}
                                                        />
                                                        <Tooltip
                                                            contentStyle={{
                                                                backgroundColor: '#fff',
                                                                border: '1px solid #e2e8f0',
                                                                borderRadius: '8px',
                                                                fontSize: '12px',
                                                                color: '#1e293b'
                                                            }}
                                                            formatter={(value, name, props) => {
                                                                return [value, name];
                                                            }}
                                                            labelFormatter={(label) => {
                                                                return `${label}`;
                                                            }}
                                                            labelStyle={{ fontWeight: 'bold', marginBottom: '4px', color: '#0f172a' }}
                                                        />
                                                        <Legend wrapperStyle={{ color: '#334155' }} />
                                                        {(() => {
                                                            if (!message.chartData.data || message.chartData.data.length === 0) return null;

                                                            const firstItem = message.chartData.data[0];
                                                            const keys = Object.keys(firstItem).filter(key => key !== 'name');

                                                            // Validate that we have actual data keys to display
                                                            if (keys.length === 0) {
                                                                console.error('Chart data has no displayable keys:', message.chartData);
                                                                return null;
                                                            }

                                                            const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#a855f7'];
                                                            let colorIndex = 0;

                                                            return keys
                                                                .map(key => {
                                                                    const color = colors[colorIndex % colors.length];
                                                                    colorIndex++;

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

                                                                    return (
                                                                        <Bar
                                                                            key={key}
                                                                            dataKey={key}
                                                                            fill={color}
                                                                            name={labelMap[key] || key.charAt(0).toUpperCase() + key.slice(1)}
                                                                        />
                                                                    );
                                                                });
                                                        })()}
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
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
                            {quickActions.map((action, index) => (
                                <button
                                    key={index}
                                    className="quick-action-btn"
                                    onClick={() => handleQuickAction(action)}
                                >
                                    {action}
                                </button>
                            ))}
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
