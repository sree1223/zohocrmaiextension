# Zoho CRM Lead Extractor - Codebase Documentation

## 📋 Table of Contents
- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Folder Structure](#folder-structure)
- [Core Components](#core-components)
- [Data Flow](#data-flow)
- [Storage System](#storage-system)
- [How to Extend](#how-to-extend)
- [Common Tasks](#common-tasks)

---

## 🎯 Project Overview

**Zoho CRM Lead Extractor** is a Chrome extension that helps extract business leads from web pages and manage them through a dashboard interface before creating them in Zoho CRM.

### Key Features
- Extract leads from web pages
- Dashboard for managing extracted leads
- Create leads in Zoho CRM via automation
- Track created leads with CRM links
- Dynamic Zoho org ID detection

### Tech Stack
- **Frontend**: React 18
- **Build Tool**: Vite
- **Extension**: Chrome Manifest V3
- **Storage**: Chrome Storage API (Local + Sync)
- **API**: Zoho CRM REST API

---

## 🏗️ Architecture

```
┌─────────────────┐
│  Browser Page   │ ← User browses websites
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  Content Script │ ← Extracts lead data from page
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│  Background.js  │ ← Service worker (message handler)
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│ Chrome Storage  │ ← Persistent data storage
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│    Dashboard    │ ← React UI for lead management
└────────┬────────┘
         │
         ↓
┌─────────────────┐
│   Zoho CRM API  │ ← Creates leads in CRM
└─────────────────┘
```

---

## 📁 Folder Structure

```
src/
├── background/
│   ├── background.js          # Service worker (message handlers)
│   └── background.old.js      # Backup of old version
│
├── content/
│   ├── content.js             # Content script injector
│   ├── content-main.js        # Main content logic
│   ├── content-isolated.js    # Isolated world logic
│   ├── floatingUI.js          # Floating menu UI
│   └── FloatingMenuComponent.jsx
│
├── dashboard/
│   ├── dashboard.html         # Dashboard entry HTML
│   ├── index.jsx              # Dashboard React entry
│   ├── Dashboard.jsx          # Main dashboard component
│   ├── Dashboard.css          # Dashboard styles
│   └── components/
│       └── LeadTable/
│           ├── LeadTable.jsx  # Lead table component
│           └── LeadTable.css  # Lead table styles
│
├── popup/
│   ├── popup.html             # Popup entry HTML
│   ├── popup.jsx              # Popup React entry
│   ├── PopupComponent.jsx     # Main popup component
│   └── popup.css              # Popup styles
│
├── services/
│   ├── chromeStorage.js       # Storage abstraction layer
│   ├── leadExtraction.js      # Lead extraction logic
│   ├── geminiHelper.js        # AI helper (future)
│   └── zohoCrmApi.js          # Zoho API wrapper
│
└── utils/
    └── dashboardUtils.js      # Dashboard utilities

public/
└── manifest.json              # Chrome extension manifest

docs/
└── CODEBASE.md               # This file
```

### File Responsibilities

| File | Purpose | Key Functions |
|------|---------|---------------|
| `background.js` | Service worker, message routing | `handleDetectZohoOrgId`, `handleCreateLeadsInZoho` |
| `chromeStorage.js` | Data storage abstraction | `createSession`, `addCreatedLead`, `getCreatedLeads` |
| `Dashboard.jsx` | Main dashboard UI | Lead management, tabs, org detection |
| `LeadTable.jsx` | Lead table with selection | Display, edit, select leads |
| `PopupComponent.jsx` | Extension popup | Quick actions, extract leads |

---

## 🔧 Core Components

### 1. Background Service Worker (`background.js`)

**Purpose**: Central message handler for the extension

**Key Handlers**:
```javascript
// Detect Zoho Org ID
handleDetectZohoOrgId(request, sender, sendResponse)
  → Opens Zoho CRM
  → Listens for URL redirects
  → Extracts org ID from URL pattern /crm/org123456789/
  → Saves to chrome.storage.sync

// Create Leads in Zoho
handleCreateLeadsInZoho(request, sender, sendResponse)
  → Opens Zoho CRM with org ID
  → Injects script: createLeadsViaZohoAPI()
  → Creates leads via Zoho REST API
  → Saves created leads to storage
```

**Message Flow**:
```
Dashboard.jsx
  ↓ (chrome.runtime.sendMessage)
background.js
  ↓ (chrome.scripting.executeScript)
Zoho CRM Page
  ↓ (chrome.storage.local.set)
Storage
  ↓ (loadCreatedLeads)
Dashboard.jsx
```

### 2. Chrome Storage Service (`chromeStorage.js`)

**Purpose**: Abstraction layer for Chrome Storage API

**Data Structure**:
```javascript
// Local Storage
{
  extractedLeads: {
    sessions: {
      "2024-01-15T10:30:00.000Z": {
        timestamp: "...",
        sourceUrl: "https://example.com",
        leads: [
          { id, company, name, email, phone, ... }
        ],
        metadata: { totalLeads, selectedCount, createdCount }
      }
    },
    stats: { totalSessions, totalLeads, lastExtraction }
  },
  createdLeads: [
    {
      id: "uuid",
      zohoCrmId: "123456789",
      zohoOrgId: "org60021770313",
      zohoDomain: "crm.zoho.in",
      companyName: "Acme Corp",
      contactName: "John Doe",
      email: "john@acme.com",
      phone: "+1234567890",
      status: "Created",
      createdAt: "2024-01-15T10:30:00.000Z",
      sourceSessionId: "..."
    }
  ]
}

// Sync Storage
{
  zohoOrgConfig: {
    orgId: "org60021770313",
    domain: "crm.zoho.in",
    lastUpdated: "..."
  },
  zohoDomain: "crm.zoho.in"
}
```

**Key Methods**:
```javascript
// Sessions
createSession(leads, sourceUrl) → sessionId
getSession(sessionId) → session
getAllSessions() → { sessionId: session }
updateLead(sessionId, leadId, updates)
deleteSession(sessionId)

// Created Leads
addCreatedLead(leadInfo) → lead
getCreatedLeads() → [leads]
deleteCreatedLead(leadId)

// Zoho Config
saveZohoOrgConfig({ orgId, domain })
getZohoOrgConfig() → { orgId, domain }
```

### 3. Dashboard Component (`Dashboard.jsx`)

**Purpose**: Main UI for managing leads

**State Management**:
```javascript
const [sessions, setSessions] = useState({})
const [selectedSession, setSelectedSession] = useState(null)
const [activeTab, setActiveTab] = useState('extracted')
const [createdLeads, setCreatedLeads] = useState([])
const [zohoOrgId, setZohoOrgId] = useState(null)
const [zohoDomain, setZohoDomain] = useState('crm.zoho.in')
```

**Key Functions**:
```javascript
loadSessions()           // Load all extraction sessions
loadCreatedLeads()       // Load created leads from CRM
loadZohoOrgConfig()      // Load org ID configuration

handleDetectOrgId()      // Trigger org ID detection
handleCreateSelectedLeads() // Create leads in Zoho
handleOpenLeadInCRM(lead)   // Open lead in CRM
```

**Tab Structure**:
- **Extracted Leads Tab**: Shows leads from extraction sessions
  - Session list sidebar
  - Lead table with selection
  - "Create Selected" button
  
- **Created in CRM Tab**: Shows leads already created
  - Table with CRM IDs
  - "Open in CRM" buttons
  - Delete option

---

## 🔄 Data Flow

### Flow 1: Lead Extraction
```
1. User clicks "Extract Leads" in popup
   ↓
2. PopupComponent.jsx calls extractLeadsFromPage()
   ↓
3. leadExtraction.js extracts data from page
   ↓
4. chromeStorage.createSession(leads, url)
   ↓
5. Data saved to chrome.storage.local
   ↓
6. Dashboard automatically loads new session
```

### Flow 2: Org ID Detection
```
1. User clicks "Setup Org ID" in Dashboard
   ↓
2. Dashboard sends message to background.js
   ↓
3. background.js opens Zoho CRM tab
   ↓
4. Listens for URL changes via chrome.tabs.onUpdated
   ↓
5. Extracts org ID from URL (e.g., /crm/org123456789/)
   ↓
6. Saves to chrome.storage.sync.zohoOrgConfig
   ↓
7. Dashboard updates zohoOrgId state
```

### Flow 3: Lead Creation
```
1. User selects leads and clicks "Create Selected"
   ↓
2. Dashboard sends message to background.js
   {
     action: 'createLeadsInZoho',
     leads: [...],
     zohoOrgId: "org123",
     zohoDomain: "crm.zoho.in",
     sessionId: "..."
   }
   ↓
3. background.js opens Zoho CRM tab
   ↓
4. Injects script: createLeadsViaZohoAPI()
   ↓
5. Script waits for CSRF token from cookie
   ↓
6. Makes POST request to Zoho API:
   POST https://crm.zoho.in/crm/v2/Leads
   Headers: { X-ZCSRF-TOKEN, X-CRM-ORG }
   Body: { data: [lead1, lead2, ...] }
   ↓
7. For each successful creation:
   - Extract Zoho CRM ID from response
   - Save to chrome.storage.local.createdLeads
   ↓
8. Dashboard reloads created leads
   ↓
9. User sees leads in "Created in CRM" tab
```

---

## 💾 Storage System

### Storage Types

**Local Storage** (chrome.storage.local)
- Large capacity (~5MB)
- Fast access
- Not synced across devices
- Used for: Lead sessions, Created leads cache

**Sync Storage** (chrome.storage.sync)
- Small capacity (~100KB)
- Syncs across devices
- Used for: User settings, Org config

### Best Practices

✅ **DO**:
- Use `chromeStorage.js` methods (abstraction layer)
- Always handle errors with try-catch
- Use descriptive key names
- Clean up old data periodically

❌ **DON'T**:
- Access chrome.storage directly (bypass abstraction)
- Store large files (images, videos)
- Store sensitive data without encryption
- Block UI during storage operations

---

## 🔨 How to Extend

### Adding a New Feature

1. **Plan the feature**:
   - What UI components are needed?
   - What data needs to be stored?
   - What messages need to be sent?

2. **Update data structures** (if needed):
   - Add new fields to `chromeStorage.js`
   - Update storage schema documentation

3. **Create message handler** (if needed):
   ```javascript
   // In background.js
   async function handleNewFeature(request, sender, sendResponse) {
     try {
       // Your logic here
       sendResponse({ success: true, data: result });
     } catch (error) {
       sendResponse({ success: false, error: error.message });
     }
   }

   // Add to handlers object
   const handlers = {
     'newFeature': handleNewFeature,
     // ...
   };
   ```

4. **Update UI components**:
   ```javascript
   // In Dashboard.jsx or other component
   const handleNewFeature = async () => {
     const response = await chrome.runtime.sendMessage({
       action: 'newFeature',
       data: { ... }
     });
     
     if (response.success) {
       // Update UI
     }
   };
   ```

5. **Add styles** (if needed):
   ```css
   /* In Dashboard.css or popup.css */
   .new-feature-class {
     /* Styles */
   }
   ```

### Example: Adding Lead Enrichment

```javascript
// 1. Add method to chromeStorage.js
async enrichLead(sessionId, leadId, enrichmentData) {
  const session = await this.getSession(sessionId);
  const lead = session.leads.find(l => l.id === leadId);
  lead.enriched = true;
  lead.enrichmentData = enrichmentData;
  await this.updateLead(sessionId, leadId, lead);
}

// 2. Add handler to background.js
async function handleEnrichLead(request, sender, sendResponse) {
  const { sessionId, leadId } = request;
  
  // Call AI API or enrichment service
  const enrichmentData = await fetchEnrichmentData(leadId);
  
  // Save to storage
  await chromeStorage.enrichLead(sessionId, leadId, enrichmentData);
  
  sendResponse({ success: true, data: enrichmentData });
}

// 3. Add UI button to LeadTable.jsx
<button onClick={() => handleEnrichLead(lead.id)}>
  Enrich Lead
</button>

// 4. Add handler in Dashboard.jsx
const handleEnrichLead = async (leadId) => {
  const response = await chrome.runtime.sendMessage({
    action: 'enrichLead',
    sessionId: selectedSessionId,
    leadId: leadId
  });
  
  if (response.success) {
    await loadSessions(); // Refresh
  }
};
```

---

## 📝 Common Tasks

### Task 1: Change Zoho CRM Domain

**Location**: `Dashboard.jsx` - Domain selector dropdown

```javascript
const saveZohoDomain = async (domain) => {
  await chrome.storage.sync.set({ zohoDomain: domain });
  setZohoDomain(domain);
};
```

**Supported Domains**:
- `crm.zoho.in` (India)
- `crm.zoho.com` (US)
- `crm.zoho.eu` (Europe)

### Task 2: Modify Lead Fields

**Location**: `background.js` - `createLeadsViaZohoAPI()` function

```javascript
const apiLeads = leadsData.map(lead => ({
  Lead_Source: 'Web Extract',
  Company: lead.company || lead.companyName || 'Unknown Company',
  First_Name: (lead.name || lead.contactName || 'Unknown').split(' ')[0],
  Last_Name: (lead.name || lead.contactName || 'Lead').split(' ').slice(1).join(' ') || 'Contact',
  Email: lead.email || '',
  Phone: lead.phone || '',
  // Add custom fields here:
  Custom_Field__c: lead.customValue || ''
}));
```

### Task 3: Add New Tab to Dashboard

```javascript
// 1. Add tab state
const [activeTab, setActiveTab] = useState('extracted');

// 2. Add tab button
<button 
  className={`tab-button ${activeTab === 'newTab' ? 'active' : ''}`}
  onClick={() => setActiveTab('newTab')}
>
  New Tab
</button>

// 3. Add tab content
{activeTab === 'newTab' && (
  <div className="new-tab-content">
    {/* Your content */}
  </div>
)}
```

### Task 4: Debug Storage Issues

```javascript
// In browser console (on extension page):

// View all local storage
chrome.storage.local.get(null, (data) => console.log('Local:', data));

// View all sync storage
chrome.storage.sync.get(null, (data) => console.log('Sync:', data));

// Clear all data
chrome.storage.local.clear();
chrome.storage.sync.clear();

// Watch for changes
chrome.storage.onChanged.addListener((changes, area) => {
  console.log('Storage changed:', area, changes);
});
```

### Task 5: Update CSS Theme

All components use shared CSS variables for consistent theming:

```css
/* In Dashboard.css, popup.css, etc. */
:root {
  --primary: #4f46e5;      /* Change primary color */
  --primary-dark: #4338ca;
  --success: #10b981;
  --danger: #ef4444;
  --gray-50: #f9fafb;
  /* ... */
}
```

---

## 🐛 Debugging Tips

### Enable Detailed Logging

```javascript
// Add to background.js
const DEBUG = true;

function log(...args) {
  if (DEBUG) console.log('[Debug]', ...args);
}

log('Message received:', request);
```

### Common Issues

**Issue**: Org ID not detected
- **Cause**: Not logged into Zoho CRM
- **Fix**: Login to Zoho CRM first, then click "Setup Org ID"

**Issue**: Leads not creating
- **Cause**: CSRF token not found or invalid
- **Fix**: Refresh Zoho CRM page and try again

**Issue**: Created leads not showing in dashboard
- **Cause**: Storage not refreshed
- **Fix**: Close and reopen dashboard, or call `loadCreatedLeads()`

**Issue**: Styling broken
- **Cause**: CSS not loading
- **Fix**: Check Vite build, ensure CSS files in dist/

---

## 📚 Additional Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Zoho CRM API Docs](https://www.zoho.com/crm/developer/docs/api/v2/)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)

---

## 🤝 Contributing

When adding features:
1. Follow the existing code structure
2. Use the `chromeStorage` abstraction
3. Add comments for complex logic
4. Update this documentation
5. Test thoroughly before deployment

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Maintainer**: Your Team
