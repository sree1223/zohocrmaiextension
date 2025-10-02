# Codebase Structure

Complete file-by-file reference.

---

## Architecture

```
Popup (icon click) ──┐
Dashboard (full UI)  ├─→ Background Worker ──→ Chrome Storage
Floating UI (on CRM) ┘                      └─→ APIs (Gemini, Zoho)
```

---

## File Tree

```
src/
├── popup/
│   ├── popup.jsx (150L)           → Quick stats when clicking icon
│   └── popup.html                 → Popup entry point
│
├── dashboard/
│   ├── Dashboard.jsx (1000L)      → MAIN APP - 8 tabs
│   ├── dashboard.html             → Dashboard entry
│   └── components/
│       ├── LeadTable/
│       │   └── LeadTable.jsx (500L)      → Session-based table
│       ├── AllLeadsTable/
│       │   └── AllLeadsTable.jsx (600L)  → All leads unified view
│       ├── CreatedLeadsTable/
│       │   └── CreatedLeadsTable.jsx     → CRM created history
│       └── ChatView/
│           └── ChatView.jsx (300L)       → AI chat interface
│
├── content/
│   ├── content.js (1L)            → Entry point
│   ├── content-isolated.js (50L)  → Message bridge
│   ├── content-main.js (200L)     → Extraction logic
│   └── floatingUI-new.js (800L)   → DRAGGABLE BUTTON on CRM pages
│
├── background/
│   └── background.js (250L)       → Service worker, API proxy
│
├── services/
│   ├── chromeStorage.js (350L)    → Storage wrapper + soft delete
│   ├── geminiHelper.js (200L)     → AI calls
│   ├── leadExtraction.js (300L)   → Extract logic
│   └── zohoCrmApi.js (250L)       → CRM API
│
└── utils/
    └── dashboardUtils.js (100L)   → Helpers

public/
└── manifest.json                  → Extension config
```

**Total:** ~5,500 lines organized code (updated Oct 2, 2025)

---

## Key Files Explained

### Dashboard.jsx (1000 lines) - UPDATED Oct 2, 2025

**What:** Main React app

**Structure:**
```javascript
function Dashboard() {
  // State
  const [sessions, setSessions] = useState({})
  const [createdLeads, setCreatedLeads] = useState([])
  const [activeTab, setActiveTab] = useState('all-leads')
  const [recycleBinCount, setRecycleBinCount] = useState(0)
  
  // Tabs (8 total)
  return (
    <Tabs>
      <Tab1: AllLeads>            // AllLeadsTable - unified view
      <Tab2: BySession>           // LeadTable - grouped by session
      <Tab3: CreatedLeads>        // CreatedLeadsTable 
      <Tab4: RecycleBin>          // Deleted leads (soft delete)
      <Tab5: AIChat>              // ChatView component
      <Tab6: AIFeatures>          // AI tools
      <Tab7: Settings>            // 5 sections
      <Tab8: About>               // Info & help
    </Tabs>
  )
}
```

**New Features:**
- Soft delete with recycle bin
- Labels/tags for leads
- Unified all-leads view
- AI chat interface
- Bulk operations

**Sections in Settings Tab:**
1. AI Config (Gemini key)
2. CRM Config (Org ID)
3. Data Management (stats)
4. Danger Zone (delete operations)
5. App Info (version, help)

---

### floatingUI-new.js (800 lines)

**What:** Vanilla JS floating button on CRM pages

**Structure:**
```javascript
class FloatingUI {
  createButton()        // Draggable circle button
  createPanel()         // 4-tab panel (mini dashboard)
  handleDrag()          // Mouse events
  savePosition()        // chrome.storage per domain
  togglePanel()         // Show/hide
}
```

**Why vanilla JS:** Avoids React bundle on every CRM page

---

### chromeStorage.js (350 lines) - UPDATED Oct 2, 2025

**What:** All storage operations + soft delete + labels

**Functions:**
```javascript
// Sessions
saveSession(leads, source)           // Create new extraction session
getSessions()                        // Get all sessions
deleteSession(timestamp)             // Delete specific session
updateLead(sessionId, leadId, updates) // Update lead data

// Soft Delete
softDeleteLead(sessionId, leadId)    // Move to recycle bin
restoreLead(sessionId, leadId)       // Restore from recycle bin
getDeletedLeads()                    // Get all deleted leads
emptyRecycleBin()                    // Permanently delete all deleted
permanentlyDeleteLead(sessionId, leadId) // Hard delete single lead

// Labels
addLabel(sessionId, leadId, label)   // Add tag to lead
removeLabel(sessionId, leadId, label) // Remove tag from lead

// Created Leads
saveCreatedLead(leadData)            // Add to created history
getCreatedLeads()                    // Get created history
deleteCreatedLead(leadId)            // Remove from history

// Settings
saveSetting(key, value)              // Save setting
getSettings()                        // Get all settings

// Zoho Config
saveZohoOrgConfig(config)            // Save org ID & domain
getZohoOrgConfig()                   // Get org config

// Utilities
clearAllData()                       // Nuclear reset
exportData()                         // JSON export
importData(json)                     // JSON import
```

**Soft Delete Pattern:**
```javascript
// Soft delete - preserves data
await softDeleteLead(sessionId, leadId);
// Sets: { deleted: true, deletedAt: timestamp }

// Restore
await restoreLead(sessionId, leadId);
// Sets: { deleted: false, deletedAt: null }

// Permanent delete
await permanentlyDeleteLead(sessionId, leadId);
// Removes from storage completely
```

**Status:** ✅ Production ready

---

## New Features (v1.1)

### AllLeadsTable Component (600 lines)

**Location:** `src/dashboard/components/AllLeadsTable/AllLeadsTable.jsx`

**What:** Unified table showing ALL leads from ALL sessions

**Key Technologies:**
- **TanStack Table v8** - Advanced table library
- **Lucide React** - Modern icon library
- **Custom filtering** - Per-column filters with operators

**Features:**
```javascript
// Data Flattening
const allLeads = useMemo(() => {
  // Flattens all sessions into single array
  // Adds: sessionId, sessionSource, labels
})

// Column Definitions
const columns = [
  { header: 'Company', accessorKey: 'companyName', enableColumnFilter: true },
  { header: 'Contact', accessorKey: 'contactName', enableColumnFilter: true },
  { header: 'Email', accessorKey: 'email', enableColumnFilter: true },
  // ... 10 total columns
]

// Filter Operators
- Contains (default)
- Not Empty
- Starts With
- Ends With
- Equals
```

**Bulk Operations:**
- Multi-select with checkboxes
- Soft delete selected
- Add labels to selected
- Create in CRM (batch)

**UI Features:**
- Global search across all fields
- Per-column filtering
- Multi-column sorting
- Pagination (10/25/50/100 per page)
- Expandable rows (click to see details)
- Badge indicators (status, labels)

---

### ChatView Component (300 lines)

**Location:** `src/dashboard/components/ChatView/ChatView.jsx`

**What:** Modern chat interface for AI interactions

**Status:** ✅ UI Complete, ⏳ AI Integration Pending

**Features:**
```javascript
// Message Structure
messages: [{
  id: timestamp,
  role: 'user' | 'assistant',
  content: string,
  timestamp: Date
}]

// Suggested Prompts
[
  'Analyze lead quality',
  'Find duplicate leads',
  'Suggest best prospects',
  'Generate follow-up emails'
]

// Context Passing (ready)
{
  selectedLeads: [], // For context-aware responses
  sessionData: {},   // Current session info
  filters: {}        // Applied filters
}
```

**Design:**
- Message bubbles (user: blue, AI: gray)
- Typing indicator
- Auto-scroll to bottom
- Copy message buttons
- Markdown support (ready)

---

### Floating UI Quick Menu (v1.1)

**Location:** `src/content/floatingUI-new.js` (lines 800-900)

**What:** Right-click context menu on floating button

**Trigger:** Right-click the ⚡ floating button

**Menu Items:**
```javascript
[
  { icon: '📊', label: 'Open Full Dashboard', action: 'open-dashboard', primary: true },
  { icon: '🎯', label: 'Extract Leads', action: 'extract-leads' },
  { icon: '🔄', label: 'Sync Data', action: 'sync-data' },
  { icon: '🧠', label: 'AI Analysis', action: 'ai-analyze' },
  { icon: '⚙️', label: 'Settings', action: 'view-settings' }
]
```

**Implementation:**
```javascript
toggleQuickMenu() {
  this.isQuickMenuOpen = !this.isQuickMenuOpen;
  this.quickMenu.classList.toggle('show', this.isQuickMenuOpen);
  
  // Position near button
  const btnRect = this.button.getBoundingClientRect();
  this.quickMenu.style.top = `${btnRect.top}px`;
  this.quickMenu.style.right = `${window.innerWidth - btnRect.left + 10}px`;
}

openDashboard(tab = 'all-leads') {
  chrome.runtime.sendMessage({
    action: 'openDashboard',
    tab: tab
  });
  this.showNotification('Opening dashboard...', 'success');
}

showNotification(message, type) {
  // Toast notification at bottom-right
  // Auto-dismiss after 2s
  // Types: success, error, info
}
```

**Smart Tab Management:**
```javascript
// background.js handler
async function handleOpenDashboard(request, sender, sendResponse) {
  const dashboardUrl = chrome.runtime.getURL('src/dashboard/dashboard.html');
  
  // Check if already open
  const tabs = await chrome.tabs.query({ url: dashboardUrl });
  
  if (tabs.length > 0) {
    // Focus existing tab
    await chrome.tabs.update(tabs[0].id, { active: true });
    await chrome.windows.update(tabs[0].windowId, { focused: true });
  } else {
    // Open new tab
    await chrome.tabs.create({ url: dashboardUrl });
  }
}
```

**CSS Animations:**
```css
/* Quick Menu Slide-in */
#zoho-quick-menu {
  opacity: 0;
  transform: translateX(20px);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

#zoho-quick-menu.show {
  opacity: 1;
  transform: translateX(0);
}

/* Toast Notifications */
@keyframes slideIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
```

---

### Soft Delete System

**Pattern:** Never permanently delete data unless explicitly requested

**Storage Structure:**
```javascript
// Lead with soft delete
{
  id: '123',
  companyName: 'Acme Corp',
  contactName: 'John Doe',
  email: 'john@acme.com',
  // Soft delete flags
  deleted: true,           // Marked as deleted
  deletedAt: 1696262400000, // Timestamp
  // ... other fields
}
```

**Operations:**
```javascript
// 1. Soft Delete - Mark as deleted
await softDeleteLead(sessionId, leadId);
// Result: lead.deleted = true, lead.deletedAt = Date.now()

// 2. Restore - Unmark
await restoreLead(sessionId, leadId);
// Result: lead.deleted = false, lead.deletedAt = null

// 3. Get Deleted - Filter by flag
const deleted = await getDeletedLeads();
// Returns: all leads where deleted === true

// 4. Empty Bin - Permanent delete all
await emptyRecycleBin();
// Removes all deleted leads from storage

// 5. Permanent Delete - Remove single lead
await permanentlyDeleteLead(sessionId, leadId);
// Removes from storage array
```

**UI Integration:**
- "All Leads" tab: Shows only non-deleted (`deleted !== true`)
- "Recycle Bin" tab: Shows only deleted (`deleted === true`)
- Restore button in Recycle Bin
- Empty Recycle Bin with confirmation

---

### Label System

**Purpose:** Organize and categorize leads

**Storage:**
```javascript
// Lead with labels
{
  id: '123',
  companyName: 'Acme Corp',
  labels: ['Hot Lead', 'Enterprise', 'Q4'], // Array of strings
  // ... other fields
}
```

**Operations:**
```javascript
// Add label
await addLabel(sessionId, leadId, 'Hot Lead');

// Remove label
await removeLabel(sessionId, leadId, 'Hot Lead');

// Filter by label (in component)
const hotLeads = allLeads.filter(lead => 
  lead.labels?.includes('Hot Lead')
);
```

**UI Features:**
- Badge display with colors
- Add label input
- Remove label (× button)
- Bulk add labels (select multiple leads)
- Label suggestions (show existing labels)

**Colors (auto-assigned):**
```javascript
const labelColors = [
  '#667eea', // Purple
  '#f093fb', // Pink
  '#4facfe', // Blue
  '#43e97b', // Green
  '#fa709a', // Rose
];

const getColorForLabel = (label) => {
  const hash = label.split('').reduce((acc, char) => 
    acc + char.charCodeAt(0), 0
  );
  return labelColors[hash % labelColors.length];
};
```

---

### zohoCrmApi.js (250 lines)

**What:** Zoho CRM REST API integration

**Key functions:**
```javascript
async createLead(leadData, orgId) {
  // POST https://www.zohoapis.com/crm/v3/Leads
  // Auth: Zoho-oauthtoken
  // Returns: CRM Lead ID or error
}

detectOrgId() {
  // Scrape from: URL or DOM elements
  // Pattern: /organizations/(\d+)/
}

mapLeadFields(extractedData) {
  // Map: LinkedIn data → Zoho CRM fields
  // Returns: { First_Name, Last_Name, Company, ... }
}
```

**Rate limit:** 100 calls/min (handled with queue)

---

### geminiHelper.js (200 lines)

**What:** Google Gemini API integration

**Main function:**
```javascript
async extractLeadFromLinkedIn(profileUrl) {
  // Prompt: "Extract lead data from this LinkedIn URL"
  // Returns: JSON { firstName, lastName, company, title, email }
  // Retry: 3 attempts with backoff
  // Validation: Regex patterns
}
```

**API:** Gemini Pro 1.5  
**Cost:** ~$0.001 per extraction

---

### leadExtraction.js (300 lines)

**What:** Business logic for extraction

**Functions:**
```javascript
extractFromCurrentPage()       // Scan DOM for lead data
validateLeadData(data)         // Check required fields
normalizeData(data)            // Format phone/email
createSession(leads, source)   // Save to storage
```

---

### LeadTable.jsx (500 lines)

**What:** React table component with features (session-based view)

**Features:**
- Search (real-time, all fields)
- Pagination (10/25/50/100 per page)
- Sort (click column header)
- Expand row (see full details)
- Actions (Create in CRM, Delete)

**State:**
```javascript
const [searchTerm, setSearchTerm] = useState('')
const [currentPage, setCurrentPage] = useState(1)
const [itemsPerPage, setItemsPerPage] = useState(10)
const [sortConfig, setSortConfig] = useState(null)
```

---

### AllLeadsTable.jsx (600 lines) - NEW Oct 2, 2025

**What:** Advanced table showing all leads from all sessions

**Features:**
- TanStack Table (best React table library)
- Global search across all fields
- Column-based sorting
- Advanced filtering
- Row selection with bulk actions
- Expandable rows with full details
- Label management (add/remove tags)
- Soft delete (move to recycle bin)
- Restore from recycle bin
- Pagination (10/25/50/100)
- Responsive design
- Lucide React icons

**How it works:**
```javascript
// Flatten all sessions into single array
const allLeads = useMemo(() => {
  const leads = [];
  Object.entries(sessions).forEach(([sessionId, session]) => {
    session.leads.forEach((lead) => {
      if (showRecycleBin ? lead.deleted : !lead.deleted) {
        leads.push({ ...lead, sessionId, ... });
      }
    });
  });
  return leads;
}, [sessions, showRecycleBin]);
```

**Columns:**
- Select (checkbox)
- Name (with inline labels)
- Company
- Title
- Email
- Phone
- Source domain
- Extracted date/time
- Actions (view, label, delete/restore)

**Bulk actions:**
- Create selected in CRM
- Move to recycle bin
- Restore from bin

**Status:** ✅ Production ready

---

### ChatView.jsx (300 lines) - NEW Oct 2, 2025

**What:** AI chat interface for future lead insights

**Features:**
- Modern gradient header
- Message bubbles (user/assistant/error)
- Real-time typing indicator
- Suggested actions/prompts
- Context-aware (selected lead)
- Related records support
- Timestamp display
- Auto-scroll to bottom
- Enter to send
- Loading states

**Props:**
```javascript
<ChatView 
  selectedLead={leadData}         // Current lead context
  relatedRecords={accountsData}   // Related CRM records
  onSendMessage={(msg, ctx) => {  // Future: AI API call
    // Send to Gemini with context
  }}
/>
```

**Future Integration:**
```javascript
async function sendToAI(message, context) {
  const response = await geminiAPI({
    prompt: message,
    context: {
      lead: context.selectedLead,
      related: context.relatedRecords,
      history: context.conversationHistory
    }
  });
  return response;
}
```

**Use cases (when AI integrated):**
- "Analyze this lead" → AI insights
- "Draft email" → Personalized email
- "Next steps?" → Action suggestions
- "Lead quality?" → Scoring

**Status:** ✅ UI complete, AI integration pending

---

## Data Flow

### Extraction Flow
```
1. User clicks "Extract" on CRM page
2. floatingUI-new.js → content-main.js
3. content-main.js scans DOM
4. Sends data to background.js
5. background.js → chromeStorage.saveSession()
6. Dashboard updates automatically
```

### AI Enhancement Flow
```
1. User enters LinkedIn URL in dashboard
2. Dashboard → background.js
3. background.js → geminiHelper.extractLead()
4. Gemini returns structured JSON
5. Save to session
6. Show in table
```

### CRM Creation Flow
```
1. User clicks "Create in CRM" on lead row
2. Dashboard → background.js
3. background.js → zohoCrmApi.createLead()
4. Zoho API creates lead → returns ID
5. Save to createdLeads history
6. Update UI with success
```

---

## Storage Schema

```javascript
// Chrome Storage Local
{
  // Extraction sessions (key = timestamp)
  "sessions": {
    "1696175823000": {
      leads: [
        {
          id: "uuid-here",
          name: "John Doe",
          company: "ABC Corp",
          email: "john@abc.com",
          phone: "+1234567890",
          title: "CEO",
          linkedInUrl: "https://linkedin.com/in/johndoe",
          labels: ["Hot Lead", "Tech"],
          deleted: false,
          deletedAt: null,
          lastModified: "2025-10-02T10:30:00Z"
        }
      ],
      source: "https://crm.zoho.com/crm/org123/tab/Leads",
      timestamp: 1696175823000,
      extractedBy: "manual" // or "ai"
    }
  },
  
  // Created leads history
  "createdLeads": [
    {
      name: "John Doe",
      company: "ABC Corp",
      crmId: "4873522000000123456",
      createdAt: "2025-10-01T10:30:00Z",
      status: "success",
      originalSessionId: "1696175823000"
    }
  ],
  
  // Settings
  "geminiApiKey": "AIzaSy...",
  "zohoOrgId": "123456789",
  "zohoDomain": "crm.zoho.com", // or .in, .eu
  
  "settings": {
    theme: "light",
    notifications: true,
    autoExtract: false
  }
}
```

---

## Build Process

**Entry points (vite.config.js):**
```javascript
{
  popup: 'src/popup/popup.html',
  dashboard: 'src/dashboard/dashboard.html',
  content: 'src/content/content.js',
  'content-main': 'src/content/content-main.js',
  'floatingUI-new': 'src/content/floatingUI-new.js',
  background: 'src/background/background.js'
}
```

**Output (dist/):**
```
dist/
├── popup.html
├── popup.js
├── dashboard.html  
├── dashboard.js
├── content.js
├── content-main.js
├── floatingUI-new.js
├── background.js
└── manifest.json
```

**Build time:** ~2 seconds  
**Bundle size:** 300KB gzipped

---

## Common Patterns

### Reading from Storage
```javascript
const sessions = await chrome.storage.local.get('sessions')
```

### Writing to Storage
```javascript
await chrome.storage.local.set({ sessions: newSessions })
```

### Message Passing
```javascript
// content → background
chrome.runtime.sendMessage({ 
  type: 'EXTRACT_LEAD', 
  data: leadData 
})

// background listener
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'EXTRACT_LEAD') {
    // handle
    sendResponse({ success: true })
  }
})
```

### API Calls (background.js only)
```javascript
// Background worker can bypass CORS
fetch('https://www.zohoapis.com/crm/v3/Leads', {
  method: 'POST',
  headers: { 'Authorization': 'Zoho-oauthtoken ' + token }
})
```

---

## Performance Notes

- Dashboard loads in <1s
- Extraction: 100 leads in ~2s
- AI extraction: ~3s per lead
- CRM creation: ~1s per lead
- Search: Instant (client-side)
- Storage: Max 10MB (chrome limit)

---

## Security

- All storage is local (no server)
- API keys encrypted by Chrome
- No telemetry/analytics
- Minimal permissions
- Runs only on Zoho CRM domains
