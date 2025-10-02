import React, { useState, useEffect } from 'react';
import { chromeStorage } from '../services/chromeStorage.js';

const Sidepanel = () => {
  const [activeTab, setActiveTab] = useState('quick-actions');
  const [sessions, setSessions] = useState({});
  const [recentLeads, setRecentLeads] = useState([]);
  const [stats, setStats] = useState({
    totalLeads: 0,
    totalSessions: 0,
    createdInCRM: 0,
    deletedLeads: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load sessions
      const result = await chrome.storage.local.get('sessions');
      const sessionsData = result.sessions || {};
      setSessions(sessionsData);

      // Get recent leads (last 10)
      const allLeads = [];
      Object.entries(sessionsData || {}).forEach(([timestamp, session]) => {
        session.leads?.forEach(lead => {
          if (!lead.deleted) {
            allLeads.push({
              ...lead,
              sessionId: timestamp,
              sessionSource: session.source || 'Unknown'
            });
          }
        });
      });
      
      // Sort by most recent and take 10
      allLeads.sort((a, b) => b.id - a.id);
      setRecentLeads(allLeads.slice(0, 10));

      // Calculate stats
      const totalLeads = allLeads.length;
      const totalSessions = Object.keys(sessionsData || {}).length;
      const createdResult = await chrome.storage.local.get('createdLeads');
      const createdLeads = createdResult.createdLeads || [];
      
      // Count deleted leads
      const deletedCount = Object.values(sessionsData).reduce((count, session) => {
        return count + (session.leads?.filter(l => l.deleted)?.length || 0);
      }, 0);

      setStats({
        totalLeads,
        totalSessions,
        createdInCRM: createdLeads.length,
        deletedLeads: deletedCount
      });

    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDashboard = () => {
    chrome.runtime.sendMessage({
      action: 'openDashboard',
      tab: 'all-leads'
    });
  };

  const handleExtractLeads = async () => {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Send message to content script
    chrome.tabs.sendMessage(tab.id, {
      action: 'extractLeads'
    });
    
    showNotification('Extracting leads from current page...');
  };

  const handleSyncData = async () => {
    await loadData();
    showNotification('Data synced successfully!');
  };

  const showNotification = (message) => {
    // Simple notification in sidepanel
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 3000);
  };

  const QuickActionsTab = () => (
    <div className="tab-content">
      <div className="section">
        <h3 className="section-title">🎯 Quick Actions</h3>
        
        <div className="action-grid">
          <button className="action-btn primary" onClick={handleOpenDashboard}>
            <span className="icon">📊</span>
            <div className="action-text">
              <div className="action-label">Full Dashboard</div>
              <div className="action-desc">Open in new tab</div>
            </div>
          </button>

          <button className="action-btn" onClick={handleExtractLeads}>
            <span className="icon">🎯</span>
            <div className="action-text">
              <div className="action-label">Extract Leads</div>
              <div className="action-desc">From current page</div>
            </div>
          </button>

          <button className="action-btn" onClick={handleSyncData}>
            <span className="icon">🔄</span>
            <div className="action-text">
              <div className="action-label">Sync Data</div>
              <div className="action-desc">Refresh all data</div>
            </div>
          </button>

          <button className="action-btn" onClick={() => setActiveTab('ai-chat')}>
            <span className="icon">🧠</span>
            <div className="action-text">
              <div className="action-label">AI Chat</div>
              <div className="action-desc">Ask anything</div>
            </div>
          </button>
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">📊 Statistics</h3>
        
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.totalLeads}</div>
            <div className="stat-label">Total Leads</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-value">{stats.totalSessions}</div>
            <div className="stat-label">Sessions</div>
          </div>
          
          <div className="stat-card success">
            <div className="stat-value">{stats.createdInCRM}</div>
            <div className="stat-label">Created in CRM</div>
          </div>
          
          <div className="stat-card danger">
            <div className="stat-value">{stats.deletedLeads}</div>
            <div className="stat-label">In Recycle Bin</div>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <h3 className="section-title">📋 Recent Leads</h3>
          <button className="text-btn" onClick={handleOpenDashboard}>
            View All →
          </button>
        </div>
        
        {loading ? (
          <div className="loading">Loading...</div>
        ) : recentLeads.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📭</span>
            <p>No leads extracted yet</p>
            <button className="action-btn small" onClick={handleExtractLeads}>
              Extract Leads
            </button>
          </div>
        ) : (
          <div className="leads-list">
            {recentLeads.map(lead => (
              <div key={`${lead.sessionId}-${lead.id}`} className="lead-card">
                <div className="lead-header">
                  <span className="lead-company">{lead.companyName || 'Unknown Company'}</span>
                  {lead.labels && lead.labels.length > 0 && (
                    <span className="lead-badge">{lead.labels[0]}</span>
                  )}
                </div>
                <div className="lead-info">
                  <div className="lead-row">
                    <span className="lead-icon">👤</span>
                    <span className="lead-text">{lead.contactName || 'No name'}</span>
                  </div>
                  {lead.email && (
                    <div className="lead-row">
                      <span className="lead-icon">✉️</span>
                      <span className="lead-text">{lead.email}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const AIChatTab = () => (
    <div className="tab-content">
      <div className="chat-container">
        <div className="chat-header">
          <h3>💬 AI Assistant</h3>
          <p className="chat-subtitle">Ask questions about your leads</p>
        </div>
        
        <div className="chat-messages">
          <div className="empty-state">
            <span className="empty-icon">🤖</span>
            <p>Chat interface coming soon!</p>
            <p className="small-text">This will connect to Gemini AI</p>
          </div>
        </div>
        
        <div className="chat-input-container">
          <input 
            type="text" 
            className="chat-input" 
            placeholder="Ask AI anything..."
            disabled
          />
          <button className="send-btn" disabled>
            <span>➤</span>
          </button>
        </div>
      </div>
    </div>
  );

  const SettingsTab = () => (
    <div className="tab-content">
      <div className="section">
        <h3 className="section-title">⚙️ Quick Settings</h3>
        
        <div className="settings-list">
          <button className="setting-item" onClick={handleOpenDashboard}>
            <span className="setting-icon">🔧</span>
            <div className="setting-text">
              <div className="setting-label">Full Settings</div>
              <div className="setting-desc">Open dashboard settings</div>
            </div>
            <span className="arrow">→</span>
          </button>

          <button className="setting-item" onClick={() => chrome.runtime.openOptionsPage()}>
            <span className="setting-icon">🎨</span>
            <div className="setting-text">
              <div className="setting-label">Extension Options</div>
              <div className="setting-desc">Configure extension</div>
            </div>
            <span className="arrow">→</span>
          </button>
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">ℹ️ About</h3>
        <div className="about-content">
          <p className="about-text">
            <strong>Zoho CRM AI Assistant</strong>
          </p>
          <p className="about-text small">Version 1.1.0</p>
          <p className="about-text small">
            Extract leads, manage CRM data, and use AI-powered insights.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="sidepanel">
      {/* Header */}
      <div className="sidepanel-header">
        <div className="header-content">
          <span className="header-icon">⚡</span>
          <div className="header-text">
            <h1 className="header-title">Zoho CRM</h1>
            <p className="header-subtitle">AI Assistant</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'quick-actions' ? 'active' : ''}`}
          onClick={() => setActiveTab('quick-actions')}
        >
          <span className="tab-icon">🎯</span>
          <span className="tab-label">Quick</span>
        </button>
        
        <button
          className={`tab-btn ${activeTab === 'ai-chat' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai-chat')}
        >
          <span className="tab-icon">💬</span>
          <span className="tab-label">Chat</span>
        </button>
        
        <button
          className={`tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <span className="tab-icon">⚙️</span>
          <span className="tab-label">Settings</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="tab-container">
        {activeTab === 'quick-actions' && <QuickActionsTab />}
        {activeTab === 'ai-chat' && <AIChatTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </div>
    </div>
  );
};

export default Sidepanel;
