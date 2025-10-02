import React, { useState } from 'react';
import { extractLeadsFromPage } from '../services/leadExtraction';
import { chromeStorage } from '../services/chromeStorage';

function Popup() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [leads, setLeads] = useState([]);
  const [selectedLeads, setSelectedLeads] = useState(new Set());

  const handleExtractLeads = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await extractLeadsFromPage();
      
      if (result.success) {
        setLeads(result.leads);
        
        // Store in Chrome storage
        await chromeStorage.createSession(result.leads, result.sourceUrl);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDashboard = () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/dashboard/dashboard.html') });
  };

  const toggleLeadSelection = (index, checked) => {
    setSelectedLeads(prev => {
      const newSelected = new Set([...prev]); // Create a new Set from previous values
      if (checked) {
        newSelected.add(index);
      } else {
        newSelected.delete(index);
      }
      return newSelected;
    });
  };

  return (
    <div className="popup-container">
      <div className="header">
        <h1 className="title">Lead Extractor</h1>
      </div>
      
      <div className="action-buttons">
        <button
          onClick={handleExtractLeads}
          disabled={loading}
          className="btn btn-primary"
        >
          {loading && <span className="loading-spinner" />}
          {loading ? 'Extracting Leads...' : 'Extract Leads from Current Page'}
        </button>
        <button
          onClick={handleViewDashboard}
          className="btn btn-secondary"
        >
          View Leads Dashboard
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Leads List */}
      {leads.length > 0 && (
        <div>
          <div className="status-bar">
            <h2 className="title">Extracted Leads</h2>
            <span>
              {selectedLeads.size} of {leads.length} selected
            </span>
          </div>
          <div className="leads-list">
            {leads.map((lead, index) => (
              <div
                key={index}
                className="lead-item"
              >
                <div className="lead-header">
                  <input
                    type="checkbox"
                    checked={selectedLeads.has(index)}
                    onChange={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleLeadSelection(index, e.target.checked);
                    }}
                    onClick={(e) => e.preventDefault()}
                    className="lead-checkbox"
                  />
                  <div className="lead-content">
                    {lead.company && (
                      <div className="company-name">{lead.company}</div>
                    )}
                    {(lead.name || lead.position) && (
                      <div className="contact-name">
                        {lead.name}
                        {lead.position && <span className="contact-position">{lead.position}</span>}
                      </div>
                    )}
                    <div className="contact-details">
                      {lead.email && (
                        <span className="contact-email">{lead.email}</span>
                      )}
                      {lead.phone && (
                        <span className="contact-phone">{lead.phone}</span>
                      )}
                      {lead.location && (
                        <div className="contact-location">{lead.location}</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button
            disabled={selectedLeads.size === 0}
            className="btn btn-success"
            style={{ marginTop: '1rem' }}
          >
            Create {selectedLeads.size} Lead{selectedLeads.size !== 1 ? 's' : ''} in CRM
          </button>
        </div>
      )}

      {/* Status */}
      {loading && !leads.length && (
        <div className="status-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="loading-spinner" />
            Analyzing page content...
          </div>
        </div>
      )}
    </div>
  );
}

export default Popup;
