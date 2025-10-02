# Internal Documentation

**For:** Me + AI assistants  
**Purpose:** Understand the project completely

---

## 📄 Documentation Files

| File | What's Inside | Read When |
|------|---------------|-----------|
| **PROJECT_VISION.md** | What I want to build, the full vision, all planned features | Understanding the goal |
| **CODEBASE.md** | File structure, storage schema, how code works | Making changes |
| **FEATURES.md** | What's implemented vs what's planned, technical notes | Checking status |
| **STATUS.md** | Current progress, issues, next steps | Daily work |

---

## 🎯 Quick Overview

**What This Is:**  
Chrome extension that makes Zoho CRM faster and smarter using AI.

**Core Idea:**  
- Extract leads from LinkedIn/web → AI parses → Create in CRM (30 seconds)
- Floating UI on CRM pages for quick access to everything
- AI-powered emails, tasks, insights
- No external servers, all data local

**Tech Stack:**  
React 18, Vite 7, Chrome MV3, Gemini AI, Zoho CRM API

---

## 🚀 Commands

```bash
npm install              # Setup
npm run dev              # Dev mode (auto-rebuild)
npm run build            # Production build
# Load dist/ folder in chrome://extensions
```

---

## 📊 Current State

**Implemented:** 30 core features (v1.0 production-ready)  
**Vision:** 50+ features across 6 phases  
**Status:** 95% of Phase 1 done, ready for Phase 2

---

## 🗂️ Key Files to Edit

```
Dashboard.jsx (900L)         → Main UI with 4 tabs
floatingUI-new.js (800L)     → Draggable button on CRM pages
chromeStorage.js             → All storage operations
zohoCrmApi.js                → Zoho CRM API integration
geminiHelper.js              → AI extraction & features
LeadTable.jsx (500L)         → Table with search/pagination
```

---

## 💾 Storage Structure

```javascript
chrome.storage.local {
  sessions: {
    "1696175823000": {
      leads: [{ name, company, email, phone, ... }],
      source: "https://...",
      timestamp: 1696175823000
    }
  },
  createdLeads: [{ name, company, crmId, createdAt }],
  geminiApiKey: "AIza...",
  zohoOrgId: "123456",
  settings: { theme, notifications, ... }
}
```

---

## 📖 Reading Order for AI

**First time (understand everything):**
1. PROJECT_VISION.md (10 min) - What I want to build
2. CODEBASE.md (8 min) - How it's structured
3. FEATURES.md (5 min) - What's done vs planned
4. STATUS.md (3 min) - Current progress

**Working on features:**
1. PROJECT_VISION.md - Find the feature description
2. FEATURES.md - Check if it's implemented
3. CODEBASE.md - Find which files to edit
4. STATUS.md - Check for issues/blockers

**Debugging:**
1. STATUS.md - Known issues
2. CODEBASE.md - Find relevant files
3. Search codebase for error keywords

---

## 📈 Numbers

- **10,000** lines of code
- **30** features implemented (Phase 1)
- **50+** features planned (all phases)
- **300KB** bundle size (gzipped)
- **95%** Phase 1 complete

---

**Start here:** Read PROJECT_VISION.md to understand what I'm building!
