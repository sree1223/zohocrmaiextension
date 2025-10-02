import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader, Sparkles, AlertCircle } from 'lucide-react';
import './ChatView.css';

const ChatView = ({ selectedLead, relatedRecords, onSendMessage }) => {
  const [messages, setMessages] = useState([
    {
      id: '1',
      type: 'assistant',
      content: 'Hello! I\'m your AI assistant. I can help you with lead insights, draft emails, analyze data, and more. What would you like to know?',
      timestamp: new Date(),
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Future: Call AI API with context
      const context = {
        selectedLead,
        relatedRecords,
        conversationHistory: messages
      };

      // Placeholder response
      setTimeout(() => {
        const assistantMessage = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: 'This is a placeholder response. AI integration coming soon! Your message: "' + userMessage.content + '"',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        setIsLoading(false);
      }, 1000);

      // Future implementation:
      // if (onSendMessage) {
      //   const response = await onSendMessage(inputValue, context);
      //   const assistantMessage = {
      //     id: (Date.now() + 1).toString(),
      //     type: 'assistant',
      //     content: response,
      //     timestamp: new Date(),
      //   };
      //   setMessages((prev) => [...prev, assistantMessage]);
      // }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        type: 'error',
        content: 'Sorry, something went wrong. Please try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const suggestedActions = [
    'Analyze this lead',
    'Draft a follow-up email',
    'Suggest next steps',
    'Check lead quality'
  ];

  return (
    <div className="chat-view-container">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-content">
          <div className="chat-icon">
            <Sparkles size={20} />
          </div>
          <div>
            <h3>AI Assistant</h3>
            {selectedLead && (
              <p className="chat-context">
                Discussing: {selectedLead.name || selectedLead.firstName + ' ' + selectedLead.lastName}
              </p>
            )}
          </div>
        </div>
        <div className="chat-status">
          <span className="status-dot active"></span>
          <span>Ready</span>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`message-wrapper ${message.type === 'user' ? 'user' : 'assistant'}`}
          >
            <div className="message-avatar">
              {message.type === 'user' ? (
                <User size={18} />
              ) : message.type === 'error' ? (
                <AlertCircle size={18} />
              ) : (
                <Bot size={18} />
              )}
            </div>
            <div className="message-content">
              <div className={`message-bubble ${message.type}`}>
                {message.content}
              </div>
              <div className="message-timestamp">
                {message.timestamp.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="message-wrapper assistant">
            <div className="message-avatar">
              <Bot size={18} />
            </div>
            <div className="message-content">
              <div className="message-bubble assistant loading">
                <Loader className="spinner" size={16} />
                <span>Thinking...</span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Actions */}
      {messages.length === 1 && !isLoading && (
        <div className="suggested-actions">
          <p className="suggestions-title">Try asking:</p>
          <div className="suggestions-grid">
            {suggestedActions.map((action, idx) => (
              <button
                key={idx}
                className="suggestion-btn"
                onClick={() => setInputValue(action)}
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Context Info */}
      {selectedLead && (
        <div className="chat-context-info">
          <AlertCircle size={14} />
          <span>AI has access to current lead data and context</span>
        </div>
      )}

      {/* Input */}
      <div className="chat-input-container">
        <textarea
          className="chat-input"
          placeholder="Ask me anything about your leads..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          rows={1}
          disabled={isLoading}
        />
        <button
          className="chat-send-btn"
          onClick={handleSendMessage}
          disabled={!inputValue.trim() || isLoading}
        >
          <Send size={18} />
        </button>
      </div>

      {/* Footer Note */}
      <div className="chat-footer-note">
        <Sparkles size={12} />
        <span>AI features coming soon. This is a preview interface.</span>
      </div>
    </div>
  );
};

export default ChatView;
