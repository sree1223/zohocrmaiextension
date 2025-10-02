import React, { useState, useEffect } from 'react';
import { chromeStorage } from '../services/chromeStorage';
import LeadTable from './components/LeadTable/LeadTable';
import CreatedLeadsTable from './components/CreatedLeadsTable/CreatedLeadsTable';
import AllLeadsTable from './components/AllLeadsTable/AllLeadsTable';
import ChatView from './components/ChatView/ChatView';
import { CompactHeader, CompactTabs, Button, Card } from './components/CompactUI';
import './Dashboard.compact.css';

export const Dashboard = () => {
  const [sessions, setSessions] = useState({});
  const [selectedSession, setSelectedSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLeads, setSelectedLeads] = useState(new Set());
  const [isCreatingLeads, setIsCreatingLeads] = useState(false);
  const [zohoDomain, setZohoDomain] = useState('crm.zoho.in');
  const [showDomainSettings, setShowDomainSettings] = useState(false);
  const [zohoOrgId, setZohoOrgId] = useState(null);

  // Track the current session ID
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  // Tab state
  const [activeTab, setActiveTab] = useState('all-leads');
  const [createdLeads, setCreatedLeads] = useState([]);
  const [createdLeadsCount, setCreatedLeadsCount] = useState(0);
  const [recycleBinCount, setRecycleBinCount] = useState(0);
  const [selectedLeadForChat, setSelectedLeadForChat] = useState(null);
  
  // Settings state
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  
  // AI features state
  const [selectedLeadForAI, setSelectedLeadForAI] = useState(null);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  
  // Expanded lead view
  const [expandedLeadId, setExpandedLeadId] = useState(null);

  useEffect(() => {
    loadSessions();
    loadZohoDomain();
    loadZohoOrgConfig();
    loadCreatedLeads();
    loadGeminiApiKey();
    loadRecycleBinCount();
  }, []);

  const loadZohoDomain = async () => {
    try {
      const result = await chrome.storage.sync.get(['zohoDomain']);
      if (result.zohoDomain) {
        setZohoDomain(result.zohoDomain);
      }
    } catch (err) {
      console.error('Error loading Zoho domain:', err);
    }
  };

  const saveZohoDomain = async (domain) => {
    try {
      await chrome.storage.sync.set({ zohoDomain: domain });
      setZohoDomain(domain);
      setShowDomainSettings(false);
    } catch (err) {
      console.error('Error saving Zoho domain:', err);
    }
  };

  const loadZohoOrgConfig = async () => {
    try {
      const config = await chromeStorage.getZohoOrgConfig();
      if (config && config.orgId) {
        setZohoOrgId(config.orgId);
        if (config.domain) {
          setZohoDomain(config.domain);
        }
      }
    } catch (err) {
      console.error('Error loading Zoho org config:', err);
    }
  };

  const loadCreatedLeads = async () => {
    try {
      const leads = await chromeStorage.getCreatedLeads();
      setCreatedLeads(leads);
      setCreatedLeadsCount(leads.length);
    } catch (err) {
      console.error('Error loading created leads:', err);
    }
  };

  const loadGeminiApiKey = async () => {
    try {
      const result = await chrome.storage.sync.get(['geminiApiKey']);
      if (result.geminiApiKey) {
        setGeminiApiKey(result.geminiApiKey);
      }
    } catch (err) {
      console.error('Error loading Gemini API key:', err);
    }
  };

  const loadRecycleBinCount = async () => {
    try {
      const deletedSessions = await chromeStorage.getDeletedLeads();
      const count = Object.values(deletedSessions).reduce((total, session) => total + session.leads.length, 0);
      setRecycleBinCount(count);
    } catch (err) {
      console.error('Error loading recycle bin count:', err);
    }
  };

  const handleDeleteLead = async (sessionId, leadId) => {
    try {
      await chromeStorage.softDeleteLead(sessionId, leadId);
      await loadSessions();
      await loadRecycleBinCount();
      alert('Lead moved to recycle bin');
    } catch (err) {
      console.error('Error deleting lead:', err);
      setError(`Failed to delete lead: ${err.message}`);
    }
  };

  const handleRestoreLead = async (sessionId, leadId) => {
    try {
      await chromeStorage.restoreLead(sessionId, leadId);
      await loadSessions();
      await loadRecycleBinCount();
      alert('Lead restored successfully');
    } catch (err) {
      console.error('Error restoring lead:', err);
      setError(`Failed to restore lead: ${err.message}`);
    }
  };

  const handleAddLabel = async (sessionId, leadId, label) => {
    try {
      await chromeStorage.addLabel(sessionId, leadId, label);
      await loadSessions();
    } catch (err) {
      console.error('Error adding label:', err);
      setError(`Failed to add label: ${err.message}`);
    }
  };

  const handleRemoveLabel = async (sessionId, leadId, label) => {
    try {
      await chromeStorage.removeLabel(sessionId, leadId, label);
      await loadSessions();
    } catch (err) {
      console.error('Error removing label:', err);
      setError(`Failed to remove label: ${err.message}`);
    }
  };

  const handleCreateInCRM = async (selectedLeads) => {
    if (selectedLeads.length === 0) {
      alert('Please select leads to create');
      return;
    }

    setIsCreatingLeads(true);
    setError(null);

    try {
      const leadsData = selectedLeads.map(item => item.lead);
      
      console.log('Creating leads:', leadsData);

      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'createLeadsInZoho',
          leads: leadsData,
          zohoDomain: zohoDomain,
          zohoOrgId: zohoOrgId,
        }, (response) => {
          resolve(response);
        });
      });

      if (response.success) {
        alert(`Successfully created ${leadsData.length} leads in Zoho CRM!`);
        await loadCreatedLeads();
        setActiveTab('created');
      } else {
        throw new Error(response.error || 'Failed to create leads');
      }
    } catch (err) {
      console.error('Error creating leads:', err);
      setError(`Failed to create leads: ${err.message}`);
    } finally {
      setIsCreatingLeads(false);
    }
  };

  const handleEmptyRecycleBin = async () => {
    if (window.confirm(`Permanently delete all ${recycleBinCount} leads from recycle bin?\n\nThis action cannot be undone!`)) {
      try {
        await chromeStorage.emptyRecycleBin();
        await loadSessions();
        await loadRecycleBinCount();
        alert('Recycle bin emptied successfully');
      } catch (err) {
        console.error('Error emptying recycle bin:', err);
        setError(`Failed to empty recycle bin: ${err.message}`);
      }
    }
  };

  const saveGeminiApiKey = async (key) => {
    try {
      await chrome.storage.sync.set({ geminiApiKey: key });
      setGeminiApiKey(key);
      setShowApiKeyInput(false);
      alert('Gemini API key saved successfully!');
    } catch (err) {
      console.error('Error saving Gemini API key:', err);
      alert('Failed to save API key: ' + err.message);
    }
  };

  const loadSessions = async () => {
    try {
      setLoading(true);
      const data = await chromeStorage.getAllSessions();
      setSessions(data);
      
      // Select the most recent session if exists
      const sessionIds = Object.keys(data);
      if (sessionIds.length > 0) {
        const mostRecent = sessionIds.reduce((a, b) => {
          return data[a].timestamp > data[b].timestamp ? a : b;
        });
        setSelectedSessionId(mostRecent);
        setSelectedSession(data[mostRecent]);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error loading sessions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSelectedLeads = async () => {
    if (selectedLeads.size === 0) {
      alert('Please select leads to create');
      return;
    }

    setIsCreatingLeads(true);
    setError(null);

    try {
      // Get selected lead data
      const selectedLeadData = Array.from(selectedLeads).map(leadId => {
        return selectedSession.leads.find(lead => lead.id === leadId);
      }).filter(Boolean);

      console.log('Creating leads:', selectedLeadData);

      // Send to background script to create leads in Zoho
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'createLeadsInZoho',
          leads: selectedLeadData,
          zohoDomain: zohoDomain,
          zohoOrgId: zohoOrgId,
          sessionId: selectedSessionId
        }, (response) => {
          resolve(response);
        });
      });

      if (response.success) {
        // Show success message
        alert(`Successfully created ${selectedLeadData.length} leads in Zoho CRM!`);
        
        // Refresh created leads list
        await loadCreatedLeads();
        
        // Clear selection
        setSelectedLeads(new Set());
        
        // Update the session metadata
        setSelectedSession(prev => ({
          ...prev,
          metadata: {
            ...prev.metadata,
            selectedCount: 0,
            createdCount: (prev.metadata.createdCount || 0) + selectedLeadData.length
          }
        }));

        // Switch to created leads tab to show results
        setActiveTab('created');
      } else {
        throw new Error(response.error || 'Failed to create leads');
      }

    } catch (err) {
      console.error('Error creating leads:', err);
      setError(`Failed to create leads: ${err.message}`);
    } finally {
      setIsCreatingLeads(false);
    }
  };

  const handleOpenLeadInCRM = (lead) => {
    const crmUrl = `https://${lead.zohoDomain}/crm/${lead.zohoOrgId}/tab/Leads/${lead.zohoCrmId}`;
    window.open(crmUrl, '_blank');
  };

  const handleDeleteCreatedLead = async (leadId) => {
    if (confirm('Are you sure you want to remove this lead from the list?')) {
      try {
        await chromeStorage.deleteCreatedLead(leadId);
        await loadCreatedLeads();
      } catch (err) {
        console.error('Error deleting created lead:', err);
        setError(`Failed to delete lead: ${err.message}`);
      }
    }
  };

  const handleDetectOrgId = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'detectZohoOrgId',
          zohoDomain: zohoDomain
        }, (response) => {
          resolve(response);
        });
      });

      if (response.success) {
        setZohoOrgId(response.orgId);
        alert(`Successfully detected Zoho Org ID: ${response.orgId}`);
        await loadZohoOrgConfig();
      } else {
        throw new Error(response.error || 'Failed to detect org ID');
      }
    } catch (err) {
      console.error('Error detecting org ID:', err);
      setError(`Failed to detect org ID: ${err.message}`);
      alert('Please make sure you are logged into Zoho CRM and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLeadSelection = (selectedIds) => {
    setSelectedLeads(new Set(selectedIds));
    // Update the session metadata
    setSelectedSession(prev => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        selectedCount: selectedIds.length
      }
    }));
  };

  if (loading) {
    return (
      <div className="dashboard loading">
        <div className="loader">Loading sessions...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard error">
        <div className="error-message">
          Error: {error}
          <button onClick={loadSessions}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <CompactHeader
        zohoDomain={zohoDomain}
        showDomainSettings={showDomainSettings}
        setShowDomainSettings={setShowDomainSettings}
        saveZohoDomain={saveZohoDomain}
        zohoOrgId={zohoOrgId}
        handleDetectOrgId={handleDetectOrgId}
        sessions={sessions}
        createdLeadsCount={createdLeadsCount}
        recycleBinCount={recycleBinCount}
      />

      <main className="flex flex-1 overflow-hidden">
        <aside className="w-60 bg-white border-r border-gray-200 overflow-y-auto flex-shrink-0">
          <div className="px-3 py-2 border-b border-gray-200">
            <h2 className="text-sm font-semibold text-gray-900">Extraction Sessions</h2>
          </div>
          {Object.entries(sessions).length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-gray-500">
              No lead extraction sessions yet
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {Object.entries(sessions)
                .sort(([,a], [,b]) => new Date(b.timestamp) - new Date(a.timestamp))
                .map(([sessionId, session]) => (
                  <li 
                    key={sessionId}
                    className={`px-3 py-2 cursor-pointer transition-colors ${
                      selectedSessionId === sessionId 
                        ? 'bg-primary-50 border-l-2 border-primary-600' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => {
                      setSelectedSessionId(sessionId);
                      setSelectedSession(session);
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-gray-700">
                        {new Date(session.timestamp).toLocaleDateString()}
                      </span>
                      <span className="text-xxs px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {session.leads.length}
                      </span>
                    </div>
                    <div className="text-xxs text-gray-500 truncate">
                      {new URL(session.sourceUrl).hostname}
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </aside>

        <section className="flex-1 flex flex-col overflow-hidden">
          <CompactTabs
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            counts={{
              allLeads: Object.values(sessions).reduce((total, session) => total + session.leads.filter(l => !l.deleted).length, 0),
              sessions: Object.keys(sessions).length,
              created: createdLeadsCount,
              recycleBin: recycleBinCount,
            }}
          />
          <div className="flex-1 overflow-y-auto px-4 py-3">

          {activeTab === 'all-leads' ? (
            <div className="space-y-3">
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-gray-900 mb-1">All Extracted Leads</h2>
                <p className="text-xs text-gray-500">
                  View and manage all extracted leads from all sessions in one place
                </p>
              </div>
              <AllLeadsTable
                sessions={sessions}
                onDeleteLead={handleDeleteLead}
                onAddLabel={handleAddLabel}
                onRemoveLabel={handleRemoveLabel}
                onCreateInCRM={handleCreateInCRM}
                showRecycleBin={false}
              />
            </div>
          ) : activeTab === 'extracted' ? (
            selectedSession ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 mb-1">
                      Leads from {new URL(selectedSession.sourceUrl).hostname}
                    </h2>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleCreateSelectedLeads}
                    disabled={selectedLeads.size === 0 || isCreatingLeads}
                  >
                    {isCreatingLeads ? (
                      <>⏳ Creating...</>
                    ) : (
                      <>🚀 Create Selected ({selectedLeads.size})</>
                    )}
                  </Button>
                </div>
                
                <Card padding="none">
                  <LeadTable 
                    leads={selectedSession.leads}
                    onUpdate={async (leadId, updates) => {
                      try {
                        if (!selectedSessionId) {
                          throw new Error('No session selected');
                        }
                        await chromeStorage.updateLead(selectedSessionId, leadId, updates);
                        await loadSessions();
                      } catch (err) {
                        console.error('Error updating lead:', err);
                        setError(err.message);
                      }
                    }}
                    onSelect={handleLeadSelection}
                  />
                </Card>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="text-3xl mb-2">📥</div>
                  <p className="text-sm text-gray-500">Select a session to view leads</p>
                </div>
              </div>
            )
          ) : activeTab === 'created' ? (
            <CreatedLeadsTable 
              createdLeads={createdLeads}
              createdLeadsCount={createdLeadsCount}
              onDeleteLead={handleDeleteCreatedLead}
              onOpenInCRM={handleOpenLeadInCRM}
            />
          ) : activeTab === 'recycle-bin' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 mb-1">🗑️ Recycle Bin</h2>
                  <p className="text-xs text-gray-500">
                    Deleted leads are stored here. You can restore them or permanently delete.
                  </p>
                </div>
                {recycleBinCount > 0 && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleEmptyRecycleBin}
                  >
                    Empty Bin ({recycleBinCount})
                  </Button>
                )}
              </div>
              <AllLeadsTable
                sessions={sessions}
                onRestoreLead={handleRestoreLead}
                showRecycleBin={true}
              />
            </div>
          ) : activeTab === 'chat' ? (
            <div className="space-y-3">
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-gray-900 mb-1">💬 AI Chat Assistant</h2>
                <p className="text-xs text-gray-500">
                  Chat with AI about your leads, get insights, draft emails, and more
                </p>
              </div>
              <Card padding="none">
                <ChatView 
                  selectedLead={selectedLeadForChat}
                  relatedRecords={null}
                  onSendMessage={(message, context) => {
                    console.log('Chat message:', message, context);
                  }}
                />
              </Card>
            </div>
          ) : activeTab === 'ai' ? (
            <div className="space-y-3">
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-gray-900 mb-1">🤖 AI-Powered Features</h2>
                <p className="text-xs text-gray-500">Advanced AI tools to enhance your lead management</p>
              </div>
              
              {!geminiApiKey ? (
                <Card padding="lg">
                  <div className="text-center py-8">
                    <div className="text-4xl mb-3">⚠️</div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">Gemini API Key Required</h3>
                    <p className="text-xs text-gray-500 mb-4">
                      To use AI features, please configure your Gemini API key in the Settings tab.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setActiveTab('settings')}
                    >
                      Go to Settings
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Card padding="md" className="hover:shadow-md transition-shadow">
                    <div className="text-2xl mb-2">📧</div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1">Generate Email</h3>
                    <p className="text-xs text-gray-500 mb-3">Create personalized follow-up emails</p>
                    <Button variant="secondary" size="sm" disabled={!selectedSession}>
                      Generate
                    </Button>
                  </Card>
                  
                  <Card padding="md" className="hover:shadow-md transition-shadow">
                    <div className="text-2xl mb-2">✨</div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1">Enrich Lead Data</h3>
                    <p className="text-xs text-gray-500 mb-3">Get additional insights about leads</p>
                    <Button variant="secondary" size="sm" disabled={!selectedSession}>
                      Enrich
                    </Button>
                  </Card>
                  
                  <Card padding="md" className="hover:shadow-md transition-shadow">
                    <div className="text-2xl mb-2">📊</div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1">Data Analysis</h3>
                    <p className="text-xs text-gray-500 mb-3">Analyze and get actionable insights</p>
                    <Button variant="secondary" size="sm" disabled={!selectedSession}>
                      Analyze
                    </Button>
                  </Card>
                  
                  <Card padding="md" className="hover:shadow-md transition-shadow">
                    <div className="text-2xl mb-2">🎯</div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1">Lead Scoring</h3>
                    <p className="text-xs text-gray-500 mb-3">AI-powered quality scoring</p>
                    <Button variant="secondary" size="sm" disabled={!selectedSession}>
                      Score
                    </Button>
                  </Card>
                  
                  <Card padding="md" className="hover:shadow-md transition-shadow">
                    <div className="text-2xl mb-2">📝</div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1">Generate Tasks</h3>
                    <p className="text-xs text-gray-500 mb-3">AI-suggested follow-up tasks</p>
                    <Button variant="secondary" size="sm" disabled={!selectedSession}>
                      Generate
                    </Button>
                  </Card>
                  
                  <Card padding="md" className="hover:shadow-md transition-shadow">
                    <div className="text-2xl mb-2">💡</div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-1">Smart Insights</h3>
                    <p className="text-xs text-gray-500 mb-3">Intelligent recommendations</p>
                    <Button variant="secondary" size="sm" disabled={!selectedSession}>
                      Insights
                    </Button>
                  </Card>
                </div>
              )}
            </div>
          ) : activeTab === 'settings' ? (
            <div className="space-y-3">
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-gray-900 mb-1">⚙️ Settings & Configuration</h2>
                <p className="text-xs text-gray-500">Manage your extension settings and integrations</p>
              </div>
              
              <div className="space-y-3">
                {/* AI Configuration */}
                <Card padding="md">
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">🤖 Gemini AI Configuration</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Configure your Gemini API key to enable AI-powered features like lead enrichment, 
                    email generation, and data analysis.
                  </p>
                  
                  <div className="flex items-center justify-between mb-3 py-2 px-3 bg-gray-50 rounded">
                    <span className="text-xs font-medium text-gray-700">API Key Status</span>
                    <div className="flex items-center gap-1.5">
                      {geminiApiKey ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-success-500"></span>
                          <span className="text-xs text-success-600">Configured & Active</span>
                        </>
                      ) : (
                        <>
                          <span className="w-2 h-2 rounded-full bg-danger-500"></span>
                          <span className="text-xs text-danger-600">Not configured</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {showApiKeyInput ? (
                    <div className="space-y-2">
                      <input
                        type="password"
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
                        placeholder="Enter your Gemini API key"
                        defaultValue={geminiApiKey}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            saveGeminiApiKey(e.target.value);
                          }
                        }}
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={(e) => {
                            const input = e.target.closest('div').previousSibling;
                            saveGeminiApiKey(input.value);
                          }}
                        >
                          💾 Save API Key
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setShowApiKeyInput(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowApiKeyInput(true)}
                      >
                        {geminiApiKey ? '🔄 Update API Key' : '➕ Configure API Key'}
                      </Button>
                      {geminiApiKey && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (window.confirm('Remove Gemini API key? AI features will be disabled.')) {
                              saveGeminiApiKey('');
                              alert('API key removed successfully');
                            }
                          }}
                        >
                          🗑️ Remove API Key
                        </Button>
                      )}
                    </div>
                  )}
                  
                  <div className="mt-3 p-2.5 bg-blue-50 rounded text-xs">
                    <strong className="text-gray-900">How to get a Gemini API key:</strong>
                    <ol className="mt-1.5 ml-4 space-y-1 text-gray-600">
                      <li>Visit <a href="https://makersuite.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">Google AI Studio</a></li>
                      <li>Sign in with your Google account</li>
                      <li>Click "Get API Key" and create a new key</li>
                      <li>Copy the key and paste it here</li>
                    </ol>
                  </div>
                </Card>

                {/* Zoho CRM Configuration */}
                <Card padding="md">
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">🌐 Zoho CRM Configuration</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Your Zoho CRM domain and organization settings. Org ID is required for creating leads in CRM.
                  </p>
                  
                  <div className="flex items-center justify-between mb-2 py-2 px-3 bg-gray-50 rounded">
                    <span className="text-xs font-medium text-gray-700">Domain</span>
                    <span className="text-xs text-gray-900">{zohoDomain}</span>
                  </div>
                  
                  <div className="flex items-center justify-between mb-3 py-2 px-3 bg-gray-50 rounded">
                    <span className="text-xs font-medium text-gray-700">Organization ID</span>
                    <span className="text-xs">
                      {zohoOrgId ? (
                        <span className="text-success-600">✓ {zohoOrgId}</span>
                      ) : (
                        <span className="text-warning-600">⚠️ Not configured</span>
                      )}
                    </span>
                  </div>
                  
                  <div className="flex gap-2">
                    {!zohoOrgId ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleDetectOrgId}
                      >
                        🔍 Auto-Detect Org ID
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={handleDetectOrgId}
                        >
                          🔄 Re-detect Org ID
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (window.confirm('Reset Organization ID? You will need to reconfigure before creating leads in CRM.')) {
                              chromeStorage.set({ zohoOrgId: null }).then(() => {
                                setZohoOrgId(null);
                                alert('Organization ID reset successfully');
                              });
                            }
                          }}
                        >
                          🗑️ Reset Org ID
                        </Button>
                      </>
                    )}
                  </div>
                  
                  {!zohoOrgId && (
                    <div className="mt-3 p-2.5 bg-warning-50 border border-warning-200 rounded text-xs">
                      <strong className="text-warning-900">⚠️ Important:</strong>
                      <span className="text-warning-700"> Organization ID is required to create leads in Zoho CRM. 
                      Click "Auto-Detect" while on a Zoho CRM page, or leads will be stored locally only.</span>
                    </div>
                  )}
                </Card>

                {/* Data Management */}
                <Card padding="md">
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">📊 Data & Storage Management</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    View and manage your stored lead data, sessions, and local storage.
                  </p>
                  
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    <div className="text-center p-2 bg-gray-50 rounded">
                      <div className="text-xl mb-1">📁</div>
                      <div className="text-base font-semibold text-gray-900">{Object.keys(sessions).length}</div>
                      <div className="text-xxs text-gray-500">Sessions</div>
                    </div>
                    
                    <div className="text-center p-2 bg-gray-50 rounded">
                      <div className="text-xl mb-1">🎯</div>
                      <div className="text-base font-semibold text-gray-900">
                        {Object.values(sessions).reduce((total, session) => total + session.leads.length, 0)}
                      </div>
                      <div className="text-xxs text-gray-500">Leads</div>
                    </div>
                    
                    <div className="text-center p-2 bg-gray-50 rounded">
                      <div className="text-xl mb-1">✅</div>
                      <div className="text-base font-semibold text-gray-900">{createdLeadsCount}</div>
                      <div className="text-xxs text-gray-500">Created</div>
                    </div>
                    
                    <div className="text-center p-2 bg-gray-50 rounded">
                      <div className="text-xl mb-1">💾</div>
                      <div className="text-base font-semibold text-gray-900">
                        {(() => {
                          const totalData = JSON.stringify({ sessions, createdLeads });
                          const kb = (totalData.length / 1024).toFixed(1);
                          return kb + ' KB';
                        })()}
                      </div>
                      <div className="text-xxs text-gray-500">Storage</div>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const dataStr = JSON.stringify({ sessions, createdLeads }, null, 2);
                        const blob = new Blob([dataStr], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `zoho-leads-backup-${new Date().toISOString().split('T')[0]}.json`;
                        a.click();
                        alert('Data exported successfully!');
                      }}
                    >
                      📥 Export All Data
                    </Button>
                    
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = '.json';
                        input.onchange = async (e) => {
                          const file = e.target.files[0];
                          const text = await file.text();
                          const data = JSON.parse(text);
                          if (window.confirm('Import data? This will replace current data.')) {
                            await chromeStorage.set(data);
                            window.location.reload();
                          }
                        };
                        input.click();
                      }}
                    >
                      📤 Import Data
                    </Button>
                  </div>
                </Card>

                {/* Danger Zone - Delete Operations */}
                <Card padding="md" className="border-danger-200 bg-danger-50">
                  <h3 className="text-sm font-semibold text-danger-900 mb-2">⚠️ Danger Zone</h3>
                  <p className="text-xs text-danger-700 mb-3">
                    Permanently delete data. These actions cannot be undone!
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2 bg-white rounded border border-danger-200">
                      <div>
                        <h4 className="text-xs font-semibold text-gray-900 mb-0.5">🗑️ Delete All Extracted Leads</h4>
                        <p className="text-xxs text-gray-600">Remove all extraction sessions (does not affect CRM)</p>
                      </div>
                      <Button
                        variant="danger"
                        size="xs"
                        onClick={() => {
                          const count = Object.values(sessions).reduce((t, s) => t + s.leads.length, 0);
                          if (window.confirm(`Delete ALL ${count} extracted leads from ${Object.keys(sessions).length} sessions?\n\nThis will NOT delete leads already created in Zoho CRM.\n\nThis action cannot be undone!`)) {
                            chromeStorage.set({ sessions: {} }).then(() => {
                              setSessions({});
                              setSelectedSession(null);
                              setSelectedSessionId(null);
                              alert('All extracted leads deleted successfully');
                            });
                          }
                        }}
                        disabled={Object.keys(sessions).length === 0}
                      >
                        Delete
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-2 bg-white rounded border border-danger-200">
                      <div>
                        <h4 className="text-xs font-semibold text-gray-900 mb-0.5">🗑️ Delete Created History</h4>
                        <p className="text-xxs text-gray-600">Remove local record of CRM leads (does not affect CRM)</p>
                      </div>
                      <Button
                        variant="danger"
                        size="xs"
                        onClick={() => {
                          if (window.confirm(`Delete history of ${createdLeadsCount} leads created in CRM?\n\nThis will only remove the local record. Leads in Zoho CRM will not be affected.\n\nThis action cannot be undone!`)) {
                            chromeStorage.set({ createdLeads: [] }).then(() => {
                              setCreatedLeads([]);
                              alert('Created leads history deleted successfully');
                            });
                          }
                        }}
                        disabled={createdLeadsCount === 0}
                      >
                        Delete
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-2 bg-white rounded border border-danger-200">
                      <div>
                        <h4 className="text-xs font-semibold text-gray-900 mb-0.5">🗑️ Delete Current Session</h4>
                        <p className="text-xxs text-gray-600">Remove only the currently selected extraction session</p>
                      </div>
                      <Button
                        variant="danger"
                        size="xs"
                        onClick={() => {
                          if (!selectedSessionId) {
                            alert('No session selected');
                            return;
                          }
                          const session = sessions[selectedSessionId];
                          if (window.confirm(`Delete session from ${new Date(selectedSessionId).toLocaleString()}?\n\nThis will delete ${session.leads.length} leads from this session.\n\nThis action cannot be undone!`)) {
                            const newSessions = { ...sessions };
                            delete newSessions[selectedSessionId];
                            chromeStorage.set({ sessions: newSessions }).then(() => {
                              setSessions(newSessions);
                              setSelectedSession(null);
                              setSelectedSessionId(null);
                              alert('Session deleted successfully');
                            });
                          }
                        }}
                        disabled={!selectedSessionId}
                      >
                        Delete
                      </Button>
                    </div>

                    <div className="flex items-center justify-between p-2 bg-white rounded border-2 border-danger-500">
                      <div>
                        <h4 className="text-xs font-semibold text-danger-900 mb-0.5">💣 Clear All Extension Data</h4>
                        <p className="text-xxs text-danger-700">Reset extension to factory settings (everything deleted!)</p>
                      </div>
                      <Button
                        variant="danger"
                        size="xs"
                        onClick={() => {
                          if (window.confirm('⚠️ CRITICAL WARNING ⚠️\n\nThis will delete:\n• All extraction sessions\n• All extracted leads\n• Created leads history\n• AI configuration\n• All settings\n\nLeads in Zoho CRM will NOT be affected.\n\nAre you ABSOLUTELY SURE?')) {
                            if (window.confirm('This is your FINAL warning!\n\nClick OK to proceed with complete data deletion.')) {
                              chromeStorage.clear().then(() => {
                                alert('All data cleared. Extension reset to factory settings.');
                                window.location.reload();
                              });
                            }
                          }
                        }}
                      >
                        ⚠️ Clear All
                      </Button>
                    </div>
                  </div>
                </Card>

                {/* App Info */}
                <Card padding="md">
                  <h3 className="text-sm font-semibold text-gray-900 mb-2">ℹ️ Application Information</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Extension version, build info, and system details.
                  </p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 bg-gray-50 rounded">
                      <div className="text-xxs text-gray-500 mb-0.5">Extension Version</div>
                      <div className="text-xs font-semibold text-gray-900">1.1.0</div>
                    </div>
                    <div className="p-2 bg-gray-50 rounded">
                      <div className="text-xxs text-gray-500 mb-0.5">Build</div>
                      <div className="text-xs font-semibold text-gray-900">Production</div>
                    </div>
                    <div className="p-2 bg-gray-50 rounded">
                      <div className="text-xxs text-gray-500 mb-0.5">Last Updated</div>
                      <div className="text-xs font-semibold text-gray-900">{new Date().toLocaleDateString()}</div>
                    </div>
                    <div className="p-2 bg-gray-50 rounded">
                      <div className="text-xxs text-gray-500 mb-0.5">Browser</div>
                      <div className="text-xs font-semibold text-gray-900">{navigator.userAgent.includes('Chrome') ? 'Chrome/Edge' : 'Other'}</div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          ) : activeTab === 'about' ? (
            <div className="space-y-3">
              <Card padding="lg" className="text-center">
                <div className="text-5xl mb-2">🚀</div>
                <h1 className="text-base font-bold text-gray-900 mb-1">Zoho CRM Lead Extractor</h1>
                <p className="text-xs text-gray-500">Version 1.1.0</p>
              </Card>

              <Card padding="md">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">✨ Key Features</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex gap-2 p-2 bg-gray-50 rounded">
                    <span className="text-xl flex-shrink-0">📥</span>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Lead Extraction</h4>
                      <p className="text-xxs text-gray-600">Extract business leads from any webpage</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 p-2 bg-gray-50 rounded">
                    <span className="text-xl flex-shrink-0">📊</span>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Smart Dashboard</h4>
                      <p className="text-xxs text-gray-600">Manage and organize leads efficiently</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 p-2 bg-gray-50 rounded">
                    <span className="text-xl flex-shrink-0">🔗</span>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Zoho Integration</h4>
                      <p className="text-xxs text-gray-600">Create leads directly in Zoho CRM</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 p-2 bg-gray-50 rounded">
                    <span className="text-xl flex-shrink-0">🤖</span>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">AI-Powered</h4>
                      <p className="text-xxs text-gray-600">Leverage Gemini AI for insights</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 p-2 bg-gray-50 rounded">
                    <span className="text-xl flex-shrink-0">💾</span>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Session Management</h4>
                      <p className="text-xxs text-gray-600">Track all extraction sessions</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 p-2 bg-gray-50 rounded">
                    <span className="text-xl flex-shrink-0">🎯</span>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Bulk Operations</h4>
                      <p className="text-xxs text-gray-600">Create multiple leads at once</p>
                    </div>
                  </div>
                </div>
              </Card>

              <Card padding="md">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">📖 How to Use</h3>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">1</div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Setup Configuration</h4>
                      <p className="text-xxs text-gray-600">Configure your Zoho Org ID and Gemini API key</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">2</div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Extract Leads</h4>
                      <p className="text-xxs text-gray-600">Visit any webpage and extract business leads</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">3</div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Review & Select</h4>
                      <p className="text-xxs text-gray-600">Open dashboard and review extracted leads</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <div className="w-6 h-6 rounded-full bg-primary-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">4</div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-900">Create in CRM</h4>
                      <p className="text-xxs text-gray-600">Click "Create Selected" to add to Zoho CRM</p>
                    </div>
                  </div>
                </div>
              </Card>

              <Card padding="md">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">🆘 Support & Resources</h3>
                <div className="space-y-2">
                  <a href="https://github.com/yourusername/zoho-lead-extractor" target="_blank" rel="noopener noreferrer" 
                     className="flex items-center gap-2 p-2 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                    <span className="text-xl">📚</span>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-gray-900">Documentation</div>
                      <div className="text-xxs text-gray-600">Complete guide and API reference</div>
                    </div>
                  </a>
                  
                  <a href="https://github.com/yourusername/zoho-lead-extractor/issues" target="_blank" rel="noopener noreferrer"
                     className="flex items-center gap-2 p-2 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                    <span className="text-xl">🐛</span>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-gray-900">Report Issues</div>
                      <div className="text-xxs text-gray-600">Found a bug? Let us know</div>
                    </div>
                  </a>
                  
                  <a href="mailto:support@example.com"
                     className="flex items-center gap-2 p-2 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                    <span className="text-xl">💬</span>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-gray-900">Contact Support</div>
                      <div className="text-xxs text-gray-600">Get help from our team</div>
                    </div>
                  </a>
                </div>
              </Card>

              <Card padding="sm" className="text-center">
                <p className="text-xs text-gray-600 mb-1">
                  Built with ❤️ using React, Vite, and Chrome Extensions API
                </p>
                <p className="text-xs text-gray-600">
                  Powered by <strong>Google Gemini AI</strong> & <strong>Zoho CRM</strong>
                </p>
              </Card>
            </div>
          ) : null}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
