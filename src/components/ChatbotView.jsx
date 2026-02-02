import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Lightbulb, History, Trash2, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { suggestedQuestions } from '../utils/chatSuggestions';
import ChartRenderer from './ChartRenderer';
import './Chatbot.css';

function ChatbotView() {
    const [messages, setMessages] = useState([]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [conversationHistory, setConversationHistory] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(true);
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

    useEffect(() => {
        loadOrCreateConversation();
    }, []);

    const loadOrCreateConversation = async () => {
        try {
            const { data: newConversation, error } = await supabase
                .from('chat_conversations')
                .insert({ title: 'New Conversation' })
                .select()
                .single();

            if (error) throw error;

            setConversationId(newConversation.id);

            const welcomeMessage = {
                id: Date.now(),
                text: "Hello! I'm Marketing Chatbot. I analyze your campaign performance, ROI trends, and spending patterns to help identify optimization opportunities. What would you like to explore?",
                sender: 'bot',
                timestamp: new Date()
            };

            setMessages([welcomeMessage]);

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
                .limit(20);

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

    const handleSendMessage = async (messageToSend = null) => {
        const textToSend = messageToSend || inputValue;
        if (!textToSend.trim() || !conversationId) return;

        const userMessage = {
            id: messages.length + 1,
            text: textToSend,
            sender: 'user',
            timestamp: new Date()
        };

        const messageText = textToSend;
        setMessages(prev => [...prev, userMessage]);
        setInputValue('');
        setIsTyping(true);

        try {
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
                    conversationHistory: conversationHistory.slice(-5)
                })
            });

            if (!response.ok) {
                let errorData = {};
                try {
                    const text = await response.text();
                    errorData = text ? JSON.parse(text) : {};
                } catch (e) {
                    console.error('Failed to parse error response:', e);
                }
                const errorMsg = errorData.error || errorData.details || `Failed to get response (Status: ${response.status})`;
                console.error('API Error Response:', errorData);
                throw new Error(errorMsg);
            }

            const data = await response.json();
            
            if (data.error) {
                console.error('Error in response data:', data);
                throw new Error(data.error || data.details || 'An error occurred while processing your request');
            }

            const botMessage = {
                id: messages.length + 2,
                text: data.response,
                sender: 'bot',
                timestamp: new Date(),
                chartData: data.chartData || null
            };

            setMessages(prev => [...prev, botMessage]);
            setConversationHistory(prev => [
                ...prev,
                { role: 'user', content: messageText },
                { role: 'assistant', content: data.response }
            ]);

            await supabase
                .from('chat_messages')
                .insert({
                    conversation_id: conversationId,
                    role: 'assistant',
                    content: data.response,
                    chart_data: data.chartData
                });

            if (messages.length === 1) {
                const title = messageText.substring(0, 50) + (messageText.length > 50 ? '...' : '');
                await supabase
                    .from('chat_conversations')
                    .update({ title })
                    .eq('id', conversationId);
            }
        } catch (error) {
            console.error('Error sending message:', error);
            console.error('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
            
            let errorText = "I apologize, but I'm having trouble connecting right now. Please try again in a moment.";
            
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

    const handleQuickPrompt = (prompt) => {
        handleSendMessage(prompt);
    };

    return (
        <div className="chatbot-view-container">
            <div className="chatbot-view-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <div className="chatbot-view-title">
                            <h2>Marketing Chatbot</h2>
                        </div>
                        <p className="chatbot-view-subtitle">Get instant answers about campaign performance, ROI trends, and optimization opportunities through natural conversation</p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button
                            onClick={() => {
                                setShowHistory(!showHistory);
                                if (!showHistory) loadPastConversations();
                            }}
                            style={{
                                padding: '10px 16px',
                                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                                border: '1px solid rgba(255, 255, 255, 0.3)',
                                borderRadius: '8px',
                                color: 'white',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'}
                        >
                            <History size={18} />
                            {showHistory ? 'Hide History' : 'Show History'}
                        </button>
                        <button
                            onClick={startNewConversation}
                            style={{
                                padding: '10px 16px',
                                backgroundColor: '#10b981',
                                border: 'none',
                                borderRadius: '8px',
                                color: 'white',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                fontSize: '14px',
                                fontWeight: '500',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#059669'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#10b981'}
                        >
                            <Plus size={18} />
                            New Chat
                        </button>
                    </div>
                </div>
            </div>

            <div className="chatbot-view-content">
                {showHistory ? (
                    <div style={{ padding: '24px', overflowY: 'auto' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '20px', fontSize: '20px', color: 'var(--color-text)' }}>Chat History</h3>
                        <div style={{ display: 'grid', gap: '12px' }}>
                            {pastConversations.length === 0 ? (
                                <p style={{ color: 'var(--color-text-light)', fontSize: '14px' }}>No past conversations</p>
                            ) : (
                                pastConversations.map(conv => (
                                    <div
                                        key={conv.id}
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: '16px',
                                            backgroundColor: conv.id === conversationId ? 'rgba(16, 185, 129, 0.1)' : 'var(--color-bg-secondary)',
                                            border: conv.id === conversationId ? '2px solid #10b981' : '1px solid var(--color-border)',
                                            borderRadius: '12px',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s'
                                        }}
                                        onClick={() => loadConversation(conv.id)}
                                        onMouseEnter={(e) => {
                                            if (conv.id !== conversationId) {
                                                e.currentTarget.style.backgroundColor = 'var(--color-bg)';
                                                e.currentTarget.style.borderColor = '#3b82f6';
                                            }
                                        }}
                                        onMouseLeave={(e) => {
                                            if (conv.id !== conversationId) {
                                                e.currentTarget.style.backgroundColor = 'var(--color-bg-secondary)';
                                                e.currentTarget.style.borderColor = 'var(--color-border)';
                                            }
                                        }}
                                    >
                                        <div style={{ flex: 1 }}>
                                            <p style={{ margin: '0 0 6px 0', fontSize: '15px', fontWeight: '600', color: 'var(--color-text)' }}>
                                                {conv.title}
                                            </p>
                                            <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-light)' }}>
                                                {new Date(conv.updated_at).toLocaleString()}
                                            </p>
                                        </div>
                                        <button
                                            onClick={(e) => deleteConversation(conv.id, e)}
                                            style={{
                                                padding: '8px',
                                                backgroundColor: 'transparent',
                                                border: '1px solid #ef4444',
                                                borderRadius: '6px',
                                                color: '#ef4444',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                transition: 'all 0.2s'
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
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="chatbot-messages-full">
                        {messages.map((message) => (
                            <div key={message.id} className={`message ${message.sender}`}>
                                <div className="message-avatar">
                                    {message.sender === 'bot' ? <Bot size={20} /> : <User size={20} />}
                                </div>
                                <div className="message-content">
                                    <div className="message-text">{message.text}</div>
                                    {message.chartData && (
                                        <ChartRenderer chartData={message.chartData} compact={false} />
                                    )}
                                    <div className="message-timestamp">
                                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {isTyping && (
                            <div className="message bot">
                                <div className="message-avatar">
                                    <Bot size={20} />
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

                <div className="chatbot-view-input">
                    <div className="quick-prompts-horizontal">
                        {suggestedQuestions.map((prompt, index) => (
                            <button
                                key={index}
                                className="quick-prompt-btn-horizontal"
                                onClick={() => handleQuickPrompt(prompt)}
                            >
                                {prompt}
                            </button>
                        ))}
                    </div>
                    <div className="chatbot-view-input-row">
                        <button
                            className="suggestions-btn"
                            onClick={() => setShowSuggestions(!showSuggestions)}
                            title="Show suggestions"
                            style={{ display: 'none' }}
                        >
                            <Lightbulb size={20} />
                        </button>
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Ask me about your analytics..."
                            className="chatbot-input-field"
                        />
                        <button
                            onClick={handleSendMessage}
                            disabled={!inputValue.trim()}
                            className="send-btn"
                        >
                            <Send size={20} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ChatbotView;
