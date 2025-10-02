import { GeminiHelper } from '../services/geminiHelper';
import './popup.css';

class LeadExtractorPopup {
  constructor() {
    this.isExtracting = false;
    this.extractedLeads = [];
    this.selectedLeads = new Set();
    this.initializeUI();
    this.attachEventListeners();
  }

  initializeUI() {
    // Create main container
    const container = document.createElement('div');
    container.className = 'lead-extractor-container';
    
    // Create header
    const header = document.createElement('div');
    header.className = 'header';
    header.innerHTML = `
      <h1>Web Lead Extractor</h1>
      <button id="extractLeadsBtn" class="primary-button">
        <span class="icon">🔍</span> Extract Leads
      </button>
    `;

    // Create content area
    const content = document.createElement('div');
    content.className = 'content';
    content.innerHTML = `
      <div id="initialView" class="view">
        <div class="welcome-message">
          <h2>Welcome to Lead Extractor</h2>
          <p>Click "Extract Leads" to analyze the current webpage and find potential leads.</p>
        </div>
      </div>
      <div id="loadingView" class="view hidden">
        <div class="loading-spinner"></div>
        <p>Analyzing webpage content...</p>
      </div>
      <div id="dashboardView" class="view hidden">
        <div class="dashboard-header">
          <h2>Extracted Leads</h2>
          <div class="actions">
            <button id="selectAllBtn" class="secondary-button">Select All</button>
            <button id="createLeadsBtn" class="primary-button" disabled>
              Create Selected Leads
            </button>
          </div>
        </div>
        <div id="leadsContainer" class="leads-container"></div>
      </div>
    `;

    // Add everything to the document
    container.appendChild(header);
    container.appendChild(content);
    document.body.appendChild(container);
  }

  attachEventListeners() {
    // Extract leads button
    document.getElementById('extractLeadsBtn').addEventListener('click', () => {
      this.startLeadExtraction();
    });

    // Select all button
    document.getElementById('selectAllBtn').addEventListener('click', () => {
      this.toggleSelectAll();
    });

    // Create leads button
    document.getElementById('createLeadsBtn').addEventListener('click', () => {
      this.createSelectedLeads();
    });
  }

  async startLeadExtraction() {
    if (this.isExtracting) return;
    
    this.isExtracting = true;
    this.showView('loadingView');

    try {
      // Get current tab's content
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Execute content script to get page content
      const result = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          return {
            title: document.title,
            content: document.body.innerText,
            url: window.location.href,
            metaDescription: document.querySelector('meta[name="description"]')?.content || ''
          };
        }
      });

      const pageContent = result[0].result;
      
      // Extract leads using GeminiHelper
      this.extractedLeads = await GeminiHelper.extractLeadsFromWebpage(pageContent);
      
      // Show dashboard with leads
      this.showLeadsDashboard();
    } catch (error) {
      console.error('Lead extraction error:', error);
      // Show error in UI
      this.showError('Failed to extract leads: ' + error.message);
    } finally {
      this.isExtracting = false;
    }
  }

  showLeadsDashboard() {
    const leadsContainer = document.getElementById('leadsContainer');
    leadsContainer.innerHTML = '';

    this.extractedLeads.forEach((lead, index) => {
      const leadCard = this.createLeadCard(lead, index);
      leadsContainer.appendChild(leadCard);
    });

    this.showView('dashboardView');
    this.updateCreateButton();
  }

  createLeadCard(lead, index) {
    const card = document.createElement('div');
    card.className = 'lead-card';
    card.innerHTML = `
      <div class="lead-select">
        <input type="checkbox" id="lead-${index}" class="lead-checkbox" />
      </div>
      <div class="lead-details">
        <h3>${lead.name || 'Unnamed Lead'}</h3>
        <div class="lead-info">
          <p><strong>Company:</strong> ${lead.company || 'N/A'}</p>
          <p><strong>Position:</strong> ${lead.position || 'N/A'}</p>
          <p><strong>Email:</strong> ${lead.email || 'N/A'}</p>
          <p><strong>Phone:</strong> ${lead.phone || 'N/A'}</p>
        </div>
        <div class="lead-source">
          <small>Source: ${lead.source || 'Website'}</small>
        </div>
      </div>
    `;

    const checkbox = card.querySelector(`#lead-${index}`);
    checkbox.addEventListener('change', (e) => {
      if (e.target.checked) {
        this.selectedLeads.add(index);
      } else {
        this.selectedLeads.delete(index);
      }
      this.updateCreateButton();
    });

    return card;
  }

  toggleSelectAll() {
    const checkboxes = document.querySelectorAll('.lead-checkbox');
    const allSelected = this.selectedLeads.size === this.extractedLeads.length;

    checkboxes.forEach((checkbox, index) => {
      checkbox.checked = !allSelected;
      if (!allSelected) {
        this.selectedLeads.add(index);
      } else {
        this.selectedLeads.clear();
      }
    });

    this.updateCreateButton();
  }

  async createSelectedLeads() {
    const selectedLeads = Array.from(this.selectedLeads).map(index => this.extractedLeads[index]);
    
    try {
      // Create leads in Zoho CRM
      const response = await chrome.runtime.sendMessage({
        action: 'createLeadsInZoho',
        leads: selectedLeads
      });

      if (response.success) {
        this.showSuccess(`Successfully created ${selectedLeads.length} leads in Zoho CRM`);
        // Clear selection
        this.selectedLeads.clear();
        this.updateCreateButton();
      } else {
        this.showError('Failed to create leads: ' + response.error);
      }
    } catch (error) {
      console.error('Error creating leads:', error);
      this.showError('Failed to create leads: ' + error.message);
    }
  }

  showView(viewId) {
    document.querySelectorAll('.view').forEach(view => {
      view.classList.add('hidden');
    });
    document.getElementById(viewId).classList.remove('hidden');
  }

  updateCreateButton() {
    const createBtn = document.getElementById('createLeadsBtn');
    createBtn.disabled = this.selectedLeads.size === 0;
    createBtn.textContent = `Create Selected Leads (${this.selectedLeads.size})`;
  }

  showError(message) {
    // Implement error notification
    console.error(message);
    // You can add a toast or notification UI here
  }

  showSuccess(message) {
    // Implement success notification
    console.log(message);
    // You can add a toast or notification UI here
  }
}

// Initialize popup
document.addEventListener('DOMContentLoaded', () => {
  new LeadExtractorPopup();
});
