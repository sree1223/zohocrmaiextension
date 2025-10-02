/**
 * ZOHO CRM INTELLIGENCE - CLEAN FLOATING UI
 * Modern, draggable assistant for Zoho CRM
 */

console.log('🚀 Zoho CRM Intelligence Loading...');

// Prevent multiple instances
if (window.zohoFloatingUILoaded) {
  console.log('⚠️ Floating UI already loaded, skipping...');
} else {
  window.zohoFloatingUILoaded = true;

  class ZohoCRMIntelligence {
    constructor() {
      // State
      this.isDragging = false;
      this.dragOffset = { x: 0, y: 0 };
      this.isExpanded = false;
      this.isQuickMenuOpen = false;
      this.currentRecordData = null;
      this.activePanel = 'dashboard';
      this.selectedLeads = new Set();
      this.position = { x: window.innerWidth - 80, y: 20 }; // Top-right default
      
      // Initialize when DOM is ready
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.init());
      } else {
        this.init();
      }
    }

    init() {
      this.injectStyles();
      this.createFloatingButton();
      this.setupEventListeners();
      this.extractRecordData();
      console.log('✅ Zoho CRM Intelligence initialized');
    }

    injectStyles() {
      const style = document.createElement('style');
      style.id = 'zoho-intelligence-styles';
      style.textContent = `
        /* === FLOATING BUTTON (Draggable) === */
        #zoho-intelligence-btn {
          position: fixed;
          top: 20px;
          right: 20px;
          width: 56px;
          height: 56px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 16px;
          border: 3px solid rgba(255, 255, 255, 0.3);
          cursor: grab;
          z-index: 999998;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          color: white;
          box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          user-select: none;
          -webkit-user-select: none;
        }

        #zoho-intelligence-btn:hover {
          transform: scale(1.05);
          box-shadow: 0 12px 32px rgba(102, 126, 234, 0.5);
        }

        #zoho-intelligence-btn:active {
          cursor: grabbing;
          transform: scale(0.98);
        }

        #zoho-intelligence-btn.dragging {
          cursor: grabbing;
          transition: none;
          box-shadow: 0 16px 40px rgba(102, 126, 234, 0.6);
        }

        /* Pulse animation for attention */
        @keyframes pulse {
          0%, 100% { box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4); }
          50% { box-shadow: 0 8px 32px rgba(102, 126, 234, 0.7); }
        }

        #zoho-intelligence-btn.pulse {
          animation: pulse 2s ease-in-out infinite;
        }

        /* === TOAST NOTIFICATIONS === */
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideOut {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(20px);
          }
        }

        /* === QUICK MENU === */
        #zoho-quick-menu {
          position: fixed;
          right: 90px;
          top: 20px;
          background: white;
          border-radius: 12px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
          z-index: 999997;
          opacity: 0;
          transform: translateX(20px);
          pointer-events: none;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          padding: 8px;
          min-width: 200px;
        }

        #zoho-quick-menu.show {
          opacity: 1;
          transform: translateX(0);
          pointer-events: all;
        }

        .quick-menu-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          border: none;
          background: none;
          width: 100%;
          text-align: left;
          font-size: 14px;
          color: #374151;
        }

        .quick-menu-item:hover {
          background: #f3f4f6;
          color: #667eea;
        }

        .quick-menu-item-icon {
          font-size: 18px;
        }

        .quick-menu-divider {
          height: 1px;
          background: #e5e7eb;
          margin: 4px 0;
        }

        .quick-menu-item.primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          font-weight: 600;
        }

        .quick-menu-item.primary:hover {
          background: linear-gradient(135deg, #5568d3 0%, #6a4190 100%);
          color: white;
        }

        /* === EXPANDED PANEL === */
        #zoho-panel {
          position: fixed;
          top: 90px;
          right: 20px;
          width: 420px;
          max-height: 680px;
          background: white;
          border-radius: 20px;
          box-shadow: 
            0 20px 60px rgba(0, 0, 0, 0.15),
            0 0 1px rgba(0, 0, 0, 0.1);
          z-index: 999997;
          overflow: hidden;
          opacity: 0;
          transform: translateY(-20px) scale(0.95);
          pointer-events: none;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          display: flex;
          flex-direction: column;
        }

        #zoho-panel.show {
          opacity: 1;
          transform: translateY(0) scale(1);
          pointer-events: all;
        }

        /* === PANEL HEADER === */
        .zcrm-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 20px;
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .zcrm-title {
          font-size: 18px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .zcrm-close {
          width: 32px;
          height: 32px;
          border: none;
          background: rgba(255, 255, 255, 0.2);
          color: white;
          border-radius: 8px;
          cursor: pointer;
          font-size: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
        }

        .zcrm-close:hover {
          background: rgba(255, 255, 255, 0.3);
        }

        /* === TABS === */
        .zcrm-tabs {
          display: flex;
          background: #f8f9fa;
          padding: 8px;
          gap: 4px;
          border-bottom: 1px solid #e9ecef;
        }

        .zcrm-tab {
          flex: 1;
          padding: 10px 8px;
          border: none;
          background: none;
          cursor: pointer;
          border-radius: 10px;
          font-size: 12px;
          font-weight: 500;
          color: #6c757d;
          transition: all 0.2s;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .zcrm-tab-icon {
          font-size: 18px;
        }

        .zcrm-tab:hover {
          background: white;
          color: #667eea;
        }

        .zcrm-tab.active {
          background: white;
          color: #667eea;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        /* === CONTENT === */
        .zcrm-content {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          max-height: 520px;
        }

        .zcrm-panel {
          display: none;
        }

        .zcrm-panel.active {
          display: block;
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* === SECTION === */
        .zcrm-section {
          margin-bottom: 24px;
        }

        .zcrm-section-title {
          font-size: 14px;
          font-weight: 600;
          color: #212529;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        /* === ACTION GRID === */
        .zcrm-action-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
        }

        .zcrm-action-btn {
          padding: 16px;
          border: 1px solid #e9ecef;
          border-radius: 12px;
          background: white;
          cursor: pointer;
          transition: all 0.2s;
          text-align: center;
          font-size: 13px;
          color: #495057;
          font-weight: 500;
        }

        .zcrm-action-btn:hover {
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
          border-color: #667eea;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.1);
        }

        .zcrm-action-icon {
          font-size: 28px;
          display: block;
          margin-bottom: 8px;
        }

        /* === BUTTON === */
        .zcrm-btn {
          width: 100%;
          padding: 14px 20px;
          border: none;
          border-radius: 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .zcrm-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
        }

        .zcrm-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none;
        }

        .zcrm-btn-secondary {
          background: white;
          color: #667eea;
          border: 2px solid #667eea;
        }

        .zcrm-btn-secondary:hover {
          background: #667eea;
          color: white;
        }

        /* === INFO CARD === */
        .zcrm-info-card {
          background: #f8f9fa;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 16px;
        }

        .zcrm-info-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 10px;
          font-size: 13px;
        }

        .zcrm-info-row:last-child {
          margin-bottom: 0;
        }

        .zcrm-info-label {
          color: #6c757d;
          font-weight: 500;
        }

        .zcrm-info-value {
          color: #212529;
          font-weight: 600;
        }

        /* === DATA DISPLAY === */
        .zcrm-data-list {
          background: white;
          border: 1px solid #e9ecef;
          border-radius: 12px;
          overflow: hidden;
          max-height: 300px;
          overflow-y: auto;
        }

        .zcrm-data-item {
          padding: 12px 16px;
          border-bottom: 1px solid #f8f9fa;
          transition: background 0.2s;
        }

        .zcrm-data-item:last-child {
          border-bottom: none;
        }

        .zcrm-data-item:hover {
          background: #f8f9fa;
        }

        .zcrm-data-key {
          font-size: 11px;
          color: #6c757d;
          font-weight: 500;
          text-transform: uppercase;
          margin-bottom: 4px;
        }

        .zcrm-data-value {
          font-size: 13px;
          color: #212529;
          font-weight: 500;
          word-break: break-word;
        }

        /* === SCROLLBAR === */
        .zcrm-content::-webkit-scrollbar,
        .zcrm-data-list::-webkit-scrollbar {
          width: 6px;
        }

        .zcrm-content::-webkit-scrollbar-track,
        .zcrm-data-list::-webkit-scrollbar-track {
          background: #f8f9fa;
        }

        .zcrm-content::-webkit-scrollbar-thumb,
        .zcrm-data-list::-webkit-scrollbar-thumb {
          background: #dee2e6;
          border-radius: 3px;
        }

        .zcrm-content::-webkit-scrollbar-thumb:hover,
        .zcrm-data-list::-webkit-scrollbar-thumb:hover {
          background: #adb5bd;
        }

        /* === LOADING === */
        .zcrm-loading {
          text-align: center;
          padding: 32px;
          color: #6c757d;
        }

        .zcrm-spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #f3f4f6;
          border-top-color: #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 12px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* === EMPTY STATE === */
        .zcrm-empty {
          text-align: center;
          padding: 40px 20px;
          color: #6c757d;
        }

        .zcrm-empty-icon {
          font-size: 48px;
          margin-bottom: 16px;
          opacity: 0.5;
        }

        .zcrm-empty-text {
          font-size: 14px;
          margin-bottom: 8px;
        }

        /* === RESPONSIVE === */
        @media (max-width: 768px) {
          #zoho-panel {
            width: calc(100vw - 40px);
            max-height: calc(100vh - 120px);
            right: 20px;
          }
        }
      `;
      document.head.appendChild(style);
    }

    createFloatingButton() {
      // Remove any existing instances
      const existing = document.getElementById('zoho-intelligence-btn');
      if (existing) existing.remove();
      const existingMenu = document.getElementById('zoho-quick-menu');
      if (existingMenu) existingMenu.remove();

      // Create draggable button
      this.button = document.createElement('div');
      this.button.id = 'zoho-intelligence-btn';
      this.button.innerHTML = '⚡';
      this.button.title = 'Zoho CRM Intelligence (Right-click for quick menu)';
      
      // Create quick menu
      this.quickMenu = document.createElement('div');
      this.quickMenu.id = 'zoho-quick-menu';
      this.quickMenu.innerHTML = this.getQuickMenuHTML();
      
      // Create panel
      this.panel = document.createElement('div');
      this.panel.id = 'zoho-panel';
      this.panel.innerHTML = this.getPanelHTML();
      
      document.body.appendChild(this.button);
      document.body.appendChild(this.quickMenu);
      document.body.appendChild(this.panel);
    }

    getQuickMenuHTML() {
      return `
        <button class="quick-menu-item primary" data-action="open-sidepanel">
          <span class="quick-menu-item-icon">📱</span>
          <span>Open Sidepanel</span>
        </button>
        <button class="quick-menu-item" data-action="open-dashboard">
          <span class="quick-menu-item-icon">📊</span>
          <span>Full Dashboard</span>
        </button>
        <div class="quick-menu-divider"></div>
        <button class="quick-menu-item" data-action="extract-leads">
          <span class="quick-menu-item-icon">🎯</span>
          <span>Extract Leads</span>
        </button>
        <button class="quick-menu-item" data-action="sync-data">
          <span class="quick-menu-item-icon">🔄</span>
          <span>Sync Data</span>
        </button>
        <button class="quick-menu-item" data-action="ai-analyze">
          <span class="quick-menu-item-icon">🧠</span>
          <span>AI Analysis</span>
        </button>
        <div class="quick-menu-divider"></div>
        <button class="quick-menu-item" data-action="view-settings">
          <span class="quick-menu-item-icon">⚙️</span>
          <span>Settings</span>
        </button>
      `;
    }

    getPanelHTML() {
      return `
        <div class="zcrm-header">
          <div class="zcrm-title">
            <span>⚡</span>
            <span>CRM Intelligence</span>
          </div>
          <button class="zcrm-close" id="close-panel">✕</button>
        </div>

        <div class="zcrm-tabs">
          <button class="zcrm-tab active" data-panel="dashboard">
            <span class="zcrm-tab-icon">📊</span>
            <span>Dashboard</span>
          </button>
          <button class="zcrm-tab" data-panel="crm">
            <span class="zcrm-tab-icon">👥</span>
            <span>CRM Data</span>
          </button>
          <button class="zcrm-tab" data-panel="ai">
            <span class="zcrm-tab-icon">🧠</span>
            <span>AI Tools</span>
          </button>
          <button class="zcrm-tab" data-panel="leads">
            <span class="zcrm-tab-icon">🎯</span>
            <span>Leads</span>
          </button>
        </div>

        <div class="zcrm-content">
          ${this.getDashboardPanel()}
          ${this.getCRMPanel()}
          ${this.getAIPanel()}
          ${this.getLeadsPanel()}
        </div>
      `;
    }

    getDashboardPanel() {
      const recordInfo = this.getCurrentRecordInfo();
      return `
        <div class="zcrm-panel active" id="dashboard-panel">
          <div class="zcrm-section">
            <div class="zcrm-section-title">🎯 Quick Actions</div>
            <div class="zcrm-action-grid">
              <button class="zcrm-action-btn" data-action="sync-data">
                <span class="zcrm-action-icon">🔄</span>
                Sync Data
              </button>
              <button class="zcrm-action-btn" data-action="extract-leads">
                <span class="zcrm-action-icon">🎯</span>
                Extract Leads
              </button>
              <button class="zcrm-action-btn" data-action="ai-analyze">
                <span class="zcrm-action-icon">🧠</span>
                AI Analysis
              </button>
              <button class="zcrm-action-btn" data-action="open-dashboard">
                <span class="zcrm-action-icon">📊</span>
                Dashboard
              </button>
            </div>
          </div>

          <div class="zcrm-section">
            <div class="zcrm-section-title">📍 Current Context</div>
            <div class="zcrm-info-card">
              <div class="zcrm-info-row">
                <span class="zcrm-info-label">Module</span>
                <span class="zcrm-info-value">${recordInfo ? recordInfo.module : 'N/A'}</span>
              </div>
              <div class="zcrm-info-row">
                <span class="zcrm-info-label">Record ID</span>
                <span class="zcrm-info-value">${recordInfo ? recordInfo.recordId : 'N/A'}</span>
              </div>
              <div class="zcrm-info-row">
                <span class="zcrm-info-label">Data Fields</span>
                <span class="zcrm-info-value" id="field-count">0</span>
              </div>
              <div class="zcrm-info-row">
                <span class="zcrm-info-label">Status</span>
                <span class="zcrm-info-value" style="color: #28a745;">✓ Active</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    getCRMPanel() {
      const recordInfo = this.getCurrentRecordInfo();
      return `
        <div class="zcrm-panel" id="crm-panel">
          <div class="zcrm-section">
            <div class="zcrm-section-title">📊 CRM Operations</div>
            ${recordInfo ? `
              <button class="zcrm-btn" data-action="fetch-via-api">
                <span>🔗</span>
                <span>Fetch via Zoho API</span>
              </button>
            ` : `
              <div class="zcrm-info-card" style="background: #fff3cd; border: 1px solid #ffc107;">
                <div style="color: #856404; text-align: center; font-size: 13px;">
                  ℹ️ Navigate to a CRM record page to use API features
                </div>
              </div>
            `}
          </div>

          <div class="zcrm-section">
            <div class="zcrm-section-title">📋 Record Data</div>
            <div class="zcrm-data-list" id="crm-data-display">
              <div class="zcrm-empty">
                <div class="zcrm-empty-icon">📊</div>
                <div class="zcrm-empty-text">Click "Fetch" to load record data</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    getAIPanel() {
      return `
        <div class="zcrm-panel" id="ai-panel">
          <div class="zcrm-section">
            <div class="zcrm-section-title">🧠 AI Analysis Tools</div>
            <div style="display: flex; flex-direction: column; gap: 10px;">
              <button class="zcrm-btn" data-ai="analyze">
                <span>📊</span>
                <span>Comprehensive Analysis</span>
              </button>
              <button class="zcrm-btn zcrm-btn-secondary" data-ai="email">
                <span>📧</span>
                <span>Generate Email</span>
              </button>
              <button class="zcrm-btn zcrm-btn-secondary" data-ai="tasks">
                <span>✅</span>
                <span>Suggest Next Steps</span>
              </button>
            </div>
          </div>

          <div class="zcrm-section">
            <div class="zcrm-section-title">📄 AI Results</div>
            <div class="zcrm-data-list" id="ai-results">
              <div class="zcrm-empty">
                <div class="zcrm-empty-icon">🤖</div>
                <div class="zcrm-empty-text">Select an AI tool to get started</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    getLeadsPanel() {
      return `
        <div class="zcrm-panel" id="leads-panel">
          <div class="zcrm-section">
            <div class="zcrm-section-title">🌐 Lead Extraction</div>
            <button class="zcrm-btn" data-action="extract-leads">
              <span>🎯</span>
              <span>Extract Leads from Page</span>
            </button>
            <div class="zcrm-info-card" style="margin-top: 12px;">
              <div class="zcrm-info-row">
                <span class="zcrm-info-label">Current Page</span>
                <span class="zcrm-info-value">${window.location.hostname}</span>
              </div>
              <div class="zcrm-info-row">
                <span class="zcrm-info-label">Leads Found</span>
                <span class="zcrm-info-value" id="leads-count">0</span>
              </div>
            </div>
          </div>

          <div class="zcrm-section">
            <div class="zcrm-section-title">📋 Extracted Leads</div>
            <div class="zcrm-data-list" id="leads-display">
              <div class="zcrm-empty">
                <div class="zcrm-empty-icon">🎯</div>
                <div class="zcrm-empty-text">Click "Extract Leads" to start</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    setupEventListeners() {
      // Dragging functionality
      this.button.addEventListener('mousedown', this.handleDragStart.bind(this));
      document.addEventListener('mousemove', this.handleDragMove.bind(this));
      document.addEventListener('mouseup', this.handleDragEnd.bind(this));

      // Toggle panel on left-click
      this.button.addEventListener('click', (e) => {
        if (!this.isDragging) {
          this.togglePanel();
        }
      });

      // Toggle quick menu on right-click
      this.button.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!this.isDragging) {
          this.toggleQuickMenu();
        }
      });

      // Close quick menu when clicking outside
      document.addEventListener('click', (e) => {
        if (this.isQuickMenuOpen && 
            !this.quickMenu.contains(e.target) && 
            !this.button.contains(e.target)) {
          this.closeQuickMenu();
        }
      });

      // Close panel
      const closeBtn = this.panel.querySelector('#close-panel');
      closeBtn.addEventListener('click', () => this.togglePanel());

      // Tab switching
      const tabs = this.panel.querySelectorAll('.zcrm-tab');
      tabs.forEach(tab => {
        tab.addEventListener('click', () => {
          this.switchTab(tab.dataset.panel);
        });
      });

      // Quick menu actions
      const quickMenuItems = this.quickMenu.querySelectorAll('[data-action]');
      quickMenuItems.forEach(item => {
        item.addEventListener('click', () => {
          this.handleAction(item.dataset.action);
          this.closeQuickMenu();
        });
      });

      // Action handlers
      this.setupActionHandlers();
    }

    toggleQuickMenu() {
      this.isQuickMenuOpen = !this.isQuickMenuOpen;
      this.quickMenu.classList.toggle('show', this.isQuickMenuOpen);
      
      if (this.isQuickMenuOpen) {
        // Position quick menu near button
        const btnRect = this.button.getBoundingClientRect();
        this.quickMenu.style.top = `${btnRect.top}px`;
        this.quickMenu.style.right = `${window.innerWidth - btnRect.left + 10}px`;
      }
    }

    closeQuickMenu() {
      this.isQuickMenuOpen = false;
      this.quickMenu.classList.remove('show');
    }

    handleDragStart(e) {
      if (e.target === this.button) {
        this.isDragging = true;
        this.button.classList.add('dragging');
        const rect = this.button.getBoundingClientRect();
        this.dragOffset = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
        e.preventDefault();
      }
    }

    handleDragMove(e) {
      if (!this.isDragging) return;

      const x = e.clientX - this.dragOffset.x;
      const y = e.clientY - this.dragOffset.y;

      // Constrain to viewport
      const maxX = window.innerWidth - this.button.offsetWidth;
      const maxY = window.innerHeight - this.button.offsetHeight;

      const constrainedX = Math.max(0, Math.min(x, maxX));
      const constrainedY = Math.max(0, Math.min(y, maxY));

      this.button.style.left = `${constrainedX}px`;
      this.button.style.top = `${constrainedY}px`;
      this.button.style.right = 'auto';

      this.position = { x: constrainedX, y: constrainedY };
    }

    handleDragEnd() {
      if (this.isDragging) {
        this.isDragging = false;
        this.button.classList.remove('dragging');
        
        // Position panel relative to button
        this.updatePanelPosition();
      }
    }

    updatePanelPosition() {
      // Position panel to the left or right of button based on space
      const btnRect = this.button.getBoundingClientRect();
      const panelWidth = 420;
      const gap = 20;

      if (btnRect.left > panelWidth + gap) {
        // Place on left
        this.panel.style.right = 'auto';
        this.panel.style.left = `${btnRect.left - panelWidth - gap}px`;
      } else {
        // Place on right
        this.panel.style.left = 'auto';
        this.panel.style.right = `${window.innerWidth - btnRect.right - gap}px`;
      }

      this.panel.style.top = `${btnRect.top}px`;
    }

    togglePanel() {
      this.isExpanded = !this.isExpanded;
      this.panel.classList.toggle('show', this.isExpanded);
      
      if (this.isExpanded) {
        this.updatePanelPosition();
        this.button.classList.remove('pulse');
      }
    }

    switchTab(tabName) {
      // Update tab buttons
      const tabs = this.panel.querySelectorAll('.zcrm-tab');
      tabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.panel === tabName);
      });

      // Update panels
      const panels = this.panel.querySelectorAll('.zcrm-panel');
      panels.forEach(panel => {
        panel.classList.toggle('active', panel.id === `${tabName}-panel`);
      });

      this.activePanel = tabName;
    }

    setupActionHandlers() {
      // Action buttons
      const actionBtns = this.panel.querySelectorAll('[data-action]');
      actionBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.handleAction(btn.dataset.action);
        });
      });

      // AI buttons
      const aiBtns = this.panel.querySelectorAll('[data-ai]');
      aiBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          this.handleAIAction(btn.dataset.ai);
        });
      });
    }

    async handleAction(action) {
      console.log(`Action: ${action}`);
      
      switch (action) {
        case 'sync-data':
        case 'fetch-via-api':
          await this.fetchRecordData();
          break;
        case 'extract-leads':
          this.switchTab('leads');
          await this.extractLeads();
          break;
        case 'ai-analyze':
          this.switchTab('ai');
          await this.handleAIAction('analyze');
          break;
        case 'open-sidepanel':
          this.openSidepanel();
          break;
        case 'open-dashboard':
          this.openDashboard();
          break;
        case 'view-settings':
          this.openDashboard('settings');
          break;
      }
    }

    openSidepanel() {
      // Open Chrome sidepanel
      chrome.runtime.sendMessage({
        action: 'openSidepanel'
      }, (response) => {
        console.log('Sidepanel opened:', response);
      });
      
      // Show notification
      this.showNotification('Opening sidepanel...', 'success');
    }

    openDashboard(tab = 'all-leads') {
      // Send message to background to open dashboard
      chrome.runtime.sendMessage({
        action: 'openDashboard',
        tab: tab
      }, (response) => {
        console.log('Dashboard opened:', response);
      });
      
      // Show notification
      this.showNotification('Opening dashboard...', 'success');
    }

    showNotification(message, type = 'info') {
      // Create toast notification
      const toast = document.createElement('div');
      toast.className = `zoho-toast zoho-toast-${type}`;
      toast.textContent = message;
      toast.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        padding: 12px 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 1000000;
        animation: slideIn 0.3s ease;
      `;
      
      document.body.appendChild(toast);
      
      setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
      }, 2000);
    }

    async fetchRecordData() {
      const display = this.panel.querySelector('#crm-data-display');
      display.innerHTML = '<div class="zcrm-loading"><div class="zcrm-spinner"></div>Fetching data...</div>';

      try {
        const recordInfo = this.getCurrentRecordInfo();
        if (recordInfo) {
          // Fetch via API
          const data = await this.fetchViaAPI(recordInfo);
          if (data) {
            this.currentRecordData = data;
            this.displayRecordData(display, data);
            this.updateFieldCount();
          }
        } else {
          // Extract from page
          this.extractRecordData();
          this.displayRecordData(display, this.currentRecordData);
        }
      } catch (error) {
        display.innerHTML = `<div class="zcrm-empty"><div class="zcrm-empty-text" style="color: #dc3545;">Error: ${error.message}</div></div>`;
      }
    }

    async fetchViaAPI(recordInfo) {
      return new Promise((resolve) => {
        const messageListener = (event) => {
          if (event.source !== window) return;
          if (event.data.type === 'FETCH_RECORD_DATA_RESPONSE') {
            window.removeEventListener('message', messageListener);
            if (event.data.success && event.data.data) {
              const processed = this.processAPIResponse(event.data.data);
              resolve(processed);
            } else {
              resolve(null);
            }
          }
        };

        window.addEventListener('message', messageListener);
        window.postMessage({ type: 'FETCH_RECORD_DATA', data: recordInfo }, '*');

        setTimeout(() => {
          window.removeEventListener('message', messageListener);
          resolve(null);
        }, 10000);
      });
    }

    processAPIResponse(apiResponse) {
      const data = {};
      if (apiResponse && apiResponse.data && apiResponse.data[0]) {
        const record = apiResponse.data[0];
        Object.entries(record).forEach(([key, value]) => {
          if (value !== null && value !== undefined && value !== '') {
            if (typeof value === 'object') {
              data[key] = value.name || JSON.stringify(value);
            } else {
              data[key] = String(value);
            }
          }
        });
      }
      return data;
    }

    extractRecordData() {
      const data = {};
      
      // Extract from Zoho CRM fields
      const inputs = document.querySelectorAll('[data-fieldapiname]');
      inputs.forEach(input => {
        const fieldName = input.getAttribute('data-fieldapiname');
        const value = input.value || input.textContent?.trim();
        if (fieldName && value) {
          data[fieldName] = value;
        }
      });

      this.currentRecordData = data;
      return data;
    }

    displayRecordData(container, data) {
      if (!data || Object.keys(data).length === 0) {
        container.innerHTML = '<div class="zcrm-empty"><div class="zcrm-empty-text">No data available</div></div>';
        return;
      }

      const html = Object.entries(data)
        .slice(0, 20)
        .map(([key, value]) => `
          <div class="zcrm-data-item">
            <div class="zcrm-data-key">${this.formatKey(key)}</div>
            <div class="zcrm-data-value">${this.truncate(value, 100)}</div>
          </div>
        `).join('');

      container.innerHTML = html;
    }

    updateFieldCount() {
      const count = this.currentRecordData ? Object.keys(this.currentRecordData).length : 0;
      const element = this.panel.querySelector('#field-count');
      if (element) element.textContent = count;
    }

    async handleAIAction(action) {
      const resultsContainer = this.panel.querySelector('#ai-results');
      resultsContainer.innerHTML = '<div class="zcrm-loading"><div class="zcrm-spinner"></div>AI processing...</div>';

      try {
        let result;
        switch (action) {
          case 'analyze':
            result = await this.aiAnalyze();
            break;
          case 'email':
            result = await this.aiGenerateEmail();
            break;
          case 'tasks':
            result = await this.aiGenerateTasks();
            break;
        }

        this.displayAIResult(resultsContainer, result);
      } catch (error) {
        resultsContainer.innerHTML = `<div class="zcrm-empty"><div class="zcrm-empty-text" style="color: #dc3545;">Error: ${error.message}</div></div>`;
      }
    }

    async aiAnalyze() {
      const recordInfo = this.getCurrentRecordInfo();
      return new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'analyzeCrmRecord',
          data: {
            recordData: this.currentRecordData,
            module: recordInfo?.module,
            recordId: recordInfo?.recordId
          }
        }, (response) => {
          resolve(response?.result || 'Analysis completed');
        });
      });
    }

    async aiGenerateEmail() {
      const recordInfo = this.getCurrentRecordInfo();
      return new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'generateEmail',
          context: {
            type: 'follow-up',
            recordData: this.currentRecordData,
            module: recordInfo?.module
          }
        }, (response) => {
          resolve(response?.result || 'Email generated');
        });
      });
    }

    async aiGenerateTasks() {
      const recordInfo = this.getCurrentRecordInfo();
      return new Promise((resolve) => {
        chrome.runtime.sendMessage({
          action: 'generateTaskSuggestions',
          context: {
            recordData: this.currentRecordData,
            module: recordInfo?.module
          }
        }, (response) => {
          resolve(response?.result || 'Tasks generated');
        });
      });
    }

    displayAIResult(container, result) {
      const formatted = typeof result === 'string' 
        ? result.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        : JSON.stringify(result, null, 2);

      container.innerHTML = `
        <div class="zcrm-data-item" style="white-space: pre-wrap; line-height: 1.6;">
          ${formatted}
        </div>
      `;
    }

    async extractLeads() {
      const display = this.panel.querySelector('#leads-display');
      const countElement = this.panel.querySelector('#leads-count');
      
      display.innerHTML = '<div class="zcrm-loading"><div class="zcrm-spinner"></div>Extracting leads...</div>';

      try {
        const pageContent = this.getPageContent();
        const leads = await this.extractLeadsFromContent(pageContent);

        if (leads && leads.length > 0) {
          countElement.textContent = leads.length;
          this.displayLeads(display, leads);
        } else {
          display.innerHTML = '<div class="zcrm-empty"><div class="zcrm-empty-text">No leads found on this page</div></div>';
          countElement.textContent = '0';
        }
      } catch (error) {
        display.innerHTML = `<div class="zcrm-empty"><div class="zcrm-empty-text" style="color: #dc3545;">Error: ${error.message}</div></div>`;
      }
    }

    getPageContent() {
      // Extract visible text content
      const elements = document.querySelectorAll('p, h1, h2, h3, div, span');
      const content = [];
      
      elements.forEach(el => {
        const text = el.textContent?.trim();
        if (text && text.length > 20 && window.getComputedStyle(el).display !== 'none') {
          content.push(text);
        }
      });

      return {
        url: window.location.href,
        title: document.title,
        content: content.join('\n')
      };
    }

    async extractLeadsFromContent(pageContent) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'extractLeads',
          data: pageContent
        }, response => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (!response.success) {
            reject(new Error(response.error || 'Extraction failed'));
          } else {
            resolve(response.leads || []);
          }
        });
      });
    }

    displayLeads(container, leads) {
      const html = leads.map((lead, index) => `
        <div class="zcrm-data-item">
          <div class="zcrm-data-key">${lead.name || 'Lead ' + (index + 1)}</div>
          <div class="zcrm-data-value">
            ${lead.company ? `📍 ${lead.company}<br>` : ''}
            ${lead.email ? `📧 ${lead.email}<br>` : ''}
            ${lead.phone ? `📞 ${lead.phone}` : ''}
          </div>
        </div>
      `).join('');

      container.innerHTML = html || '<div class="zcrm-empty"><div class="zcrm-empty-text">No leads to display</div></div>';
    }

    openDashboard() {
      chrome.runtime.sendMessage({ action: 'openDashboard' });
    }

    getCurrentRecordInfo() {
      const url = window.location.href;
      const matches = url.match(/\/(\w+)\/(\d+)(?:\/|$|\?)/);
      return matches ? { module: matches[1], recordId: matches[2] } : null;
    }

    formatKey(key) {
      return key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }

    truncate(text, maxLength) {
      if (!text) return '-';
      return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
    }
  }

  // Initialize
  window.zohoFloatingMenu = new ZohoCRMIntelligence();
}
