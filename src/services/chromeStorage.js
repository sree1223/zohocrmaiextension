/**
 * Chrome Storage Service
 * Handles all interactions with Chrome's storage API for lead management
 */

class ChromeStorageService {
  constructor() {
    this.storageKey = 'extractedLeads';
  }

  /**
   * Get all stored lead sessions
   * @returns {Promise<Object>} The stored lead data
   */
  async getAllSessions() {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      return data[this.storageKey]?.sessions || {};
    } catch (error) {
      console.error('Error fetching sessions:', error);
      return {};
    }
  }

  /**
   * Get a specific session by ID
   * @param {string} sessionId The session ID to fetch
   * @returns {Promise<Object|null>} The session data or null if not found
   */
  async getSession(sessionId) {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      return data[this.storageKey]?.sessions?.[sessionId] || null;
    } catch (error) {
      console.error('Error fetching session:', error);
      return null;
    }
  }

  /**
   * Create a new session with extracted leads
   * @param {Array} leads Array of extracted leads
   * @param {string} sourceUrl URL where leads were extracted from
   * @returns {Promise<string>} The new session ID
   */
  async createSession(leads, sourceUrl) {
    try {
      const sessionId = new Date().toISOString();
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey] || { sessions: {}, stats: { totalSessions: 0, totalLeads: 0 } };

      // Add new session
      currentData.sessions[sessionId] = {
        timestamp: new Date().toISOString(),
        sourceUrl,
        leads: leads.map(lead => ({
          ...lead,
          id: crypto.randomUUID(),
          status: 'pending',
          notes: '',
          enriched: false,
          lastModified: new Date().toISOString()
        })),
        metadata: {
          totalLeads: leads.length,
          selectedCount: 0,
          createdCount: 0,
          ignoredCount: 0
        }
      };

      // Update stats
      currentData.stats = {
        totalSessions: Object.keys(currentData.sessions).length,
        totalLeads: Object.values(currentData.sessions).reduce((total, session) => total + session.leads.length, 0),
        lastExtraction: new Date().toISOString()
      };

      // Save to storage
      await chrome.storage.local.set({ [this.storageKey]: currentData });
      return sessionId;
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  }

  /**
   * Update lead status in a session
   * @param {string} sessionId The session ID
   * @param {string} leadId The lead ID
   * @param {Object} updates The updates to apply
   */
  async updateLead(sessionId, leadId, updates) {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey];

      if (!currentData?.sessions?.[sessionId]) {
        throw new Error('Session not found');
      }

      const session = currentData.sessions[sessionId];
      const leadIndex = session.leads.findIndex(lead => lead.id === leadId);

      if (leadIndex === -1) {
        throw new Error('Lead not found');
      }

      // Update lead
      session.leads[leadIndex] = {
        ...session.leads[leadIndex],
        ...updates,
        lastModified: new Date().toISOString()
      };

      // Update metadata
      session.metadata = {
        totalLeads: session.leads.length,
        selectedCount: session.leads.filter(lead => lead.status === 'selected').length,
        createdCount: session.leads.filter(lead => lead.status === 'created').length,
        ignoredCount: session.leads.filter(lead => lead.status === 'ignored').length
      };

      await chrome.storage.local.set({ [this.storageKey]: currentData });
    } catch (error) {
      console.error('Error updating lead:', error);
      throw error;
    }
  }

  /**
   * Soft delete a lead (move to recycle bin)
   * @param {string} sessionId The session ID
   * @param {string} leadId The lead ID
   */
  async softDeleteLead(sessionId, leadId) {
    try {
      await this.updateLead(sessionId, leadId, {
        deleted: true,
        deletedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error soft deleting lead:', error);
      throw error;
    }
  }

  /**
   * Restore a lead from recycle bin
   * @param {string} sessionId The session ID
   * @param {string} leadId The lead ID
   */
  async restoreLead(sessionId, leadId) {
    try {
      await this.updateLead(sessionId, leadId, {
        deleted: false,
        deletedAt: null,
        restoredAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error restoring lead:', error);
      throw error;
    }
  }

  /**
   * Add a label to a lead
   * @param {string} sessionId The session ID
   * @param {string} leadId The lead ID
   * @param {string} label The label to add
   */
  async addLabel(sessionId, leadId, label) {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey];

      if (!currentData?.sessions?.[sessionId]) {
        throw new Error('Session not found');
      }

      const session = currentData.sessions[sessionId];
      const leadIndex = session.leads.findIndex(lead => lead.id === leadId);

      if (leadIndex === -1) {
        throw new Error('Lead not found');
      }

      const lead = session.leads[leadIndex];
      const labels = lead.labels || [];
      
      // Check if label already exists
      if (!labels.includes(label)) {
        labels.push(label);
        await this.updateLead(sessionId, leadId, { labels });
      }
    } catch (error) {
      console.error('Error adding label:', error);
      throw error;
    }
  }

  /**
   * Remove a label from a lead
   * @param {string} sessionId The session ID
   * @param {string} leadId The lead ID
   * @param {string} label The label to remove
   */
  async removeLabel(sessionId, leadId, label) {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey];

      if (!currentData?.sessions?.[sessionId]) {
        throw new Error('Session not found');
      }

      const session = currentData.sessions[sessionId];
      const leadIndex = session.leads.findIndex(lead => lead.id === leadId);

      if (leadIndex === -1) {
        throw new Error('Lead not found');
      }

      const lead = session.leads[leadIndex];
      const labels = (lead.labels || []).filter(l => l !== label);
      
      await this.updateLead(sessionId, leadId, { labels });
    } catch (error) {
      console.error('Error removing label:', error);
      throw error;
    }
  }

  /**
   * Permanently delete leads from recycle bin
   * @param {string} sessionId The session ID
   * @param {string} leadId The lead ID
   */
  async permanentlyDeleteLead(sessionId, leadId) {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey];

      if (!currentData?.sessions?.[sessionId]) {
        throw new Error('Session not found');
      }

      const session = currentData.sessions[sessionId];
      session.leads = session.leads.filter(lead => lead.id !== leadId);

      // Update metadata
      session.metadata = {
        totalLeads: session.leads.length,
        selectedCount: session.leads.filter(lead => lead.status === 'selected').length,
        createdCount: session.leads.filter(lead => lead.status === 'created').length,
        ignoredCount: session.leads.filter(lead => lead.status === 'ignored').length
      };

      await chrome.storage.local.set({ [this.storageKey]: currentData });
    } catch (error) {
      console.error('Error permanently deleting lead:', error);
      throw error;
    }
  }

  /**
   * Get all deleted leads from recycle bin
   * @returns {Promise<Object>} Sessions with only deleted leads
   */
  async getDeletedLeads() {
    try {
      const sessions = await this.getAllSessions();
      const deletedSessions = {};

      Object.entries(sessions).forEach(([sessionId, session]) => {
        const deletedLeads = session.leads.filter(lead => lead.deleted === true);
        if (deletedLeads.length > 0) {
          deletedSessions[sessionId] = {
            ...session,
            leads: deletedLeads
          };
        }
      });

      return deletedSessions;
    } catch (error) {
      console.error('Error fetching deleted leads:', error);
      return {};
    }
  }

  /**
   * Empty recycle bin (permanently delete all deleted leads)
   */
  async emptyRecycleBin() {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey];

      if (!currentData?.sessions) {
        return;
      }

      // Remove all deleted leads from all sessions
      Object.keys(currentData.sessions).forEach(sessionId => {
        const session = currentData.sessions[sessionId];
        session.leads = session.leads.filter(lead => !lead.deleted);
        
        // Update metadata
        session.metadata = {
          totalLeads: session.leads.length,
          selectedCount: session.leads.filter(lead => lead.status === 'selected').length,
          createdCount: session.leads.filter(lead => lead.status === 'created').length,
          ignoredCount: session.leads.filter(lead => lead.status === 'ignored').length
        };
      });

      await chrome.storage.local.set({ [this.storageKey]: currentData });
    } catch (error) {
      console.error('Error emptying recycle bin:', error);
      throw error;
    }
  }

  /**
   * Delete a session
   * @param {string} sessionId The session ID to delete
   */
  async deleteSession(sessionId) {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey];

      if (!currentData?.sessions?.[sessionId]) {
        throw new Error('Session not found');
      }

      delete currentData.sessions[sessionId];

      // Update stats
      currentData.stats = {
        totalSessions: Object.keys(currentData.sessions).length,
        totalLeads: Object.values(currentData.sessions).reduce((total, session) => total + session.leads.length, 0),
        lastExtraction: currentData.stats.lastExtraction
      };

      await chrome.storage.local.set({ [this.storageKey]: currentData });
    } catch (error) {
      console.error('Error deleting session:', error);
      throw error;
    }
  }

  /**
   * Update session metadata
   * @param {string} sessionId The session ID to update
   * @param {Object} updates The updates to apply to the session
   */
  async updateSession(sessionId, updates) {
    try {
      const data = await chrome.storage.local.get(this.storageKey);
      const currentData = data[this.storageKey];

      if (!currentData?.sessions?.[sessionId]) {
        throw new Error('Session not found');
      }

      // Update session data
      currentData.sessions[sessionId] = {
        ...currentData.sessions[sessionId],
        ...updates,
        metadata: {
          ...currentData.sessions[sessionId].metadata,
          ...updates.metadata
        }
      };

      await chrome.storage.local.set({ [this.storageKey]: currentData });
    } catch (error) {
      console.error('Error updating session:', error);
      throw error;
    }
  }

  /**
   * Clear all stored lead data
   */
  async clearAllData() {
    try {
      await chrome.storage.local.remove(this.storageKey);
    } catch (error) {
      console.error('Error clearing data:', error);
      throw error;
    }
  }

  /**
   * Store created lead information
   * @param {Object} leadInfo - Lead information including Zoho CRM ID
   * @returns {Promise<void>}
   */
  async addCreatedLead(leadInfo) {
    try {
      const createdLeadsKey = 'createdLeads';
      const data = await chrome.storage.local.get(createdLeadsKey);
      const createdLeads = data[createdLeadsKey] || [];

      const newLead = {
        id: crypto.randomUUID(),
        zohoCrmId: leadInfo.zohoCrmId,
        zohoOrgId: leadInfo.zohoOrgId,
        companyName: leadInfo.companyName || leadInfo.company,
        contactName: leadInfo.contactName || leadInfo.name,
        email: leadInfo.email,
        phone: leadInfo.phone,
        status: leadInfo.status || 'created',
        createdAt: new Date().toISOString(),
        sourceSessionId: leadInfo.sourceSessionId,
        zohoDomain: leadInfo.zohoDomain || 'crm.zoho.in'
      };

      createdLeads.push(newLead);
      await chrome.storage.local.set({ [createdLeadsKey]: createdLeads });
      
      return newLead;
    } catch (error) {
      console.error('Error adding created lead:', error);
      throw error;
    }
  }

  /**
   * Get all created leads
   * @returns {Promise<Array>}
   */
  async getCreatedLeads() {
    try {
      const createdLeadsKey = 'createdLeads';
      const data = await chrome.storage.local.get(createdLeadsKey);
      return data[createdLeadsKey] || [];
    } catch (error) {
      console.error('Error fetching created leads:', error);
      return [];
    }
  }

  /**
   * Get created leads count
   * @returns {Promise<number>}
   */
  async getCreatedLeadsCount() {
    try {
      const leads = await this.getCreatedLeads();
      return leads.length;
    } catch (error) {
      console.error('Error getting created leads count:', error);
      return 0;
    }
  }

  /**
   * Delete a created lead record
   * @param {string} leadId - The ID of the created lead to delete
   * @returns {Promise<void>}
   */
  async deleteCreatedLead(leadId) {
    try {
      const createdLeadsKey = 'createdLeads';
      const data = await chrome.storage.local.get(createdLeadsKey);
      const createdLeads = data[createdLeadsKey] || [];
      
      const updatedLeads = createdLeads.filter(lead => lead.id !== leadId);
      await chrome.storage.local.set({ [createdLeadsKey]: updatedLeads });
    } catch (error) {
      console.error('Error deleting created lead:', error);
      throw error;
    }
  }

  /**
   * Store or update Zoho org configuration
   * @param {Object} config - Org configuration
   * @returns {Promise<void>}
   */
  async saveZohoOrgConfig(config) {
    try {
      const configKey = 'zohoOrgConfig';
      await chrome.storage.sync.set({ 
        [configKey]: {
          orgId: config.orgId,
          domain: config.domain || 'crm.zoho.in',
          lastUpdated: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error saving Zoho org config:', error);
      throw error;
    }
  }

  /**
   * Get Zoho org configuration
   * @returns {Promise<Object|null>}
   */
  async getZohoOrgConfig() {
    try {
      const configKey = 'zohoOrgConfig';
      const data = await chrome.storage.sync.get(configKey);
      return data[configKey] || null;
    } catch (error) {
      console.error('Error getting Zoho org config:', error);
      return null;
    }
  }
}

export const chromeStorage = new ChromeStorageService();
