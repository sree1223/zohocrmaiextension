// =============================================================================
// Background Service Worker for Zoho CRM Lead Extractor
// Clean, modular architecture
// =============================================================================

import { chromeStorage } from '../services/chromeStorage.js';

console.log('Zoho CRM Lead Extractor - Background Service Worker Loaded');

// =============================================================================
// INSTALLATION & INITIALIZATION
// =============================================================================

chrome.runtime.onInstalled.addListener((details) => {
  console.log('Extension installed:', details.reason);
  
  if (details.reason === 'install') {
    chrome.storage.sync.set({
      enabled: true,
      version: chrome.runtime.getManifest().version,
      zohoDomain: 'crm.zoho.in'
    });
  }
});

// =============================================================================
// MESSAGE HANDLERS
// =============================================================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[Background] Message received:', request.action);

  const handlers = {
    'detectZohoOrgId': handleDetectZohoOrgId,
    'createLeadsInZoho': handleCreateLeadsInZoho,
    'extractLeads': handleExtractLeads,
    'enrichLead': handleEnrichLead,
    'openDashboard': handleOpenDashboard,
    'openSidepanel': handleOpenSidepanel
  };

  const handler = handlers[request.action];
  if (handler) {
    handler(request, sender, sendResponse);
    return true; // Keep message channel open for async response
  }

  console.warn('[Background] Unknown action:', request.action);
  sendResponse({ success: false, error: 'Unknown action' });
  return false;
});

// =============================================================================
// HANDLER: Open Dashboard
// =============================================================================

async function handleOpenDashboard(request, sender, sendResponse) {
  const { tab = 'all-leads' } = request;
  console.log('[OpenDashboard] Opening dashboard, tab:', tab);
  
  try {
    const dashboardUrl = chrome.runtime.getURL('src/dashboard/dashboard.html') + (tab ? `?tab=${tab}` : '');
    
    // Check if dashboard is already open
    const tabs = await chrome.tabs.query({ url: chrome.runtime.getURL('src/dashboard/dashboard.html') });
    
    if (tabs.length > 0) {
      // Focus existing dashboard tab
      await chrome.tabs.update(tabs[0].id, { active: true });
      await chrome.windows.update(tabs[0].windowId, { focused: true });
      console.log('[OpenDashboard] Focused existing dashboard tab');
    } else {
      // Open new dashboard tab
      await chrome.tabs.create({ url: dashboardUrl });
      console.log('[OpenDashboard] Created new dashboard tab');
    }
    
    sendResponse({ success: true });
  } catch (error) {
    console.error('[OpenDashboard] Error:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// =============================================================================
// HANDLER: Open Sidepanel
// =============================================================================

async function handleOpenSidepanel(request, sender, sendResponse) {
  console.log('[OpenSidepanel] Opening sidepanel...');
  
  try {
    // Get the current window
    const currentWindow = await chrome.windows.getCurrent();
    
    // Open sidepanel for the current window
    await chrome.sidePanel.open({ windowId: currentWindow.id });
    
    console.log('[OpenSidepanel] Sidepanel opened successfully');
    sendResponse({ success: true });
  } catch (error) {
    console.error('[OpenSidepanel] Error:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// =============================================================================
// HANDLER: Detect Zoho Org ID
// =============================================================================

async function handleDetectZohoOrgId(request, sender, sendResponse) {
  const { zohoDomain = 'crm.zoho.in' } = request;
  console.log('[DetectOrgID] Starting detection for domain:', zohoDomain);
  
  try {
    const zohoUrl = `https://${zohoDomain}`;
    
    // Create a new tab
    const tab = await chrome.tabs.create({ 
      url: zohoUrl,
      active: true 
    });

    let hasResponded = false;
    let timeoutId = null;

    // Setup timeout
    timeoutId = setTimeout(() => {
      if (!hasResponded) {
        hasResponded = true;
        chrome.tabs.onUpdated.removeListener(tabUpdateListener);
        console.log('[DetectOrgID] Timeout - no org ID detected');
        sendResponse({
          success: false,
          error: 'Timeout: Could not detect org ID. Please ensure you are logged into Zoho CRM and the page has fully loaded.'
        });
      }
    }, 20000); // 20 seconds

    // Listen for URL changes
    const tabUpdateListener = async (tabId, changeInfo, updatedTab) => {
      if (hasResponded || tabId !== tab.id) return;
      
      if (changeInfo.url) {
        console.log('[DetectOrgID] URL changed:', changeInfo.url);
        
        // Extract org ID from URL pattern: /crm/org123456789/...
        const orgIdMatch = changeInfo.url.match(/\/crm\/(org\d+)/);
        
        if (orgIdMatch) {
          const orgId = orgIdMatch[1];
          console.log('[DetectOrgID] Org ID detected:', orgId);
          
          hasResponded = true;
          clearTimeout(timeoutId);
          chrome.tabs.onUpdated.removeListener(tabUpdateListener);
          
          // Save to storage
          try {
            await chrome.storage.sync.set({
              zohoOrgConfig: {
                orgId: orgId,
                domain: zohoDomain,
                lastUpdated: new Date().toISOString()
              }
            });
            
            sendResponse({
              success: true,
              orgId: orgId,
              domain: zohoDomain
            });
            
            // Close tab after 2 seconds
            setTimeout(() => {
              chrome.tabs.remove(tab.id).catch(() => {});
            }, 2000);
          } catch (error) {
            console.error('[DetectOrgID] Error saving config:', error);
            sendResponse({
              success: false,
              error: 'Failed to save org ID: ' + error.message
            });
          }
        }
      }
    };

    chrome.tabs.onUpdated.addListener(tabUpdateListener);

  } catch (error) {
    console.error('[DetectOrgID] Error:', error);
    sendResponse({
      success: false,
      error: 'Failed to detect org ID: ' + error.message
    });
  }
}

// =============================================================================
// HANDLER: Create Leads in Zoho CRM
// =============================================================================

async function handleCreateLeadsInZoho(request, sender, sendResponse) {
  const { leads, zohoDomain = 'crm.zoho.in', zohoOrgId, sessionId } = request;
  
  console.log('[CreateLeads] Starting lead creation', {
    leadCount: leads?.length,
    domain: zohoDomain,
    orgId: zohoOrgId,
    sessionId
  });

  // Validate inputs
  if (!leads || !Array.isArray(leads) || leads.length === 0) {
    sendResponse({
      success: false,
      error: 'No leads provided'
    });
    return;
  }

  if (!zohoOrgId) {
    sendResponse({
      success: false,
      error: 'Zoho Org ID not configured. Please click "Setup Org ID" first.'
    });
    return;
  }

  try {
    // Open Zoho CRM in a new tab
    const zohoUrl = `https://${zohoDomain}/crm/${zohoOrgId}/tab/Leads`;
    const tab = await chrome.tabs.create({ 
      url: zohoUrl,
      active: true 
    });

    console.log('[CreateLeads] Opened Zoho CRM tab:', tab.id);

    // Wait for page to load
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Inject lead creation script
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: createLeadsViaZohoAPI,
      args: [leads, zohoDomain, zohoOrgId, sessionId]
    });

    const result = results[0]?.result;
    
    if (result?.success) {
      console.log('[CreateLeads] Success:', result);
      sendResponse({
        success: true,
        message: result.message,
        createdCount: result.createdCount
      });
    } else {
      console.error('[CreateLeads] Failed:', result?.error);
      sendResponse({
        success: false,
        error: result?.error || 'Lead creation failed'
      });
    }

  } catch (error) {
    console.error('[CreateLeads] Error:', error);
    sendResponse({
      success: false,
      error: 'Failed to create leads: ' + error.message
    });
  }
}

// =============================================================================
// INJECTED FUNCTION: Create Leads via Zoho API
// This function runs in the Zoho CRM page context
// =============================================================================

async function createLeadsViaZohoAPI(leadsData, zohoDomain, zohoOrgId, sessionId) {
  console.log('[Injected] Starting lead creation automation');
  
  // Helper: Get CSRF token from cookie
  function getCsrfToken() {
    const nameEQ = "crmcsr=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1);
      if (c.indexOf(nameEQ) === 0) {
        return c.substring(nameEQ.length);
      }
    }
    return null;
  }

  // Helper: Wait for CSRF token
  function waitForCsrfToken(maxWaitMs = 10000) {
    return new Promise((resolve, reject) => {
      const interval = 200;
      let waited = 0;

      const check = () => {
        const token = getCsrfToken();
        if (token) {
          resolve(token);
        } else if (waited >= maxWaitMs) {
          reject(new Error('CSRF token not found within timeout'));
        } else {
          waited += interval;
          setTimeout(check, interval);
        }
      };

      check();
    });
  }

  // Helper: Show progress overlay
  function showProgressOverlay(current, total) {
    let overlay = document.getElementById('lead-creation-overlay');
    
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'lead-creation-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      `;
      
      overlay.innerHTML = `
        <div style="text-align: center; max-width: 400px; padding: 40px; background: rgba(79, 70, 229, 0.1); border-radius: 16px; border: 2px solid rgba(79, 70, 229, 0.3);">
          <div style="font-size: 48px; margin-bottom: 20px;">🚀</div>
          <h2 style="margin: 0 0 16px 0; font-size: 24px;">Creating Leads</h2>
          <div id="progress-text" style="font-size: 20px; font-weight: 600; margin-bottom: 16px;">0 / ${total}</div>
          <div id="status-text" style="font-size: 14px; color: rgba(255,255,255,0.7);">Initializing...</div>
          <div style="width: 100%; height: 4px; background: rgba(255,255,255,0.2); border-radius: 2px; margin-top: 20px; overflow: hidden;">
            <div id="progress-bar" style="height: 100%; background: #4f46e5; width: 0%; transition: width 0.3s;"></div>
          </div>
        </div>
      `;
      
      document.body.appendChild(overlay);
    }

    const progressText = overlay.querySelector('#progress-text');
    const statusText = overlay.querySelector('#status-text');
    const progressBar = overlay.querySelector('#progress-bar');
    
    if (progressText) progressText.textContent = `${current} / ${total}`;
    if (statusText) statusText.textContent = current === total ? '✅ Complete!' : `Creating lead ${current}...`;
    if (progressBar) progressBar.style.width = `${(current / total) * 100}%`;
  }

  // Helper: Remove overlay
  function removeOverlay(delay = 2000) {
    setTimeout(() => {
      const overlay = document.getElementById('lead-creation-overlay');
      if (overlay) overlay.remove();
    }, delay);
  }

  try {
    showProgressOverlay(0, leadsData.length);
    
    // Wait for CSRF token
    const csrfToken = await waitForCsrfToken();
    if (!csrfToken) {
      throw new Error('Could not retrieve CSRF token. Please ensure you are logged into Zoho CRM.');
    }

    console.log('[Injected] CSRF token obtained');

    // Prepare lead data for API
    const apiLeads = leadsData.map(lead => ({
      Lead_Source: 'Web Extract',
      Company: lead.company || lead.companyName || 'Unknown Company',
      First_Name: (lead.name || lead.contactName || 'Unknown').split(' ')[0],
      Last_Name: (lead.name || lead.contactName || 'Lead').split(' ').slice(1).join(' ') || 'Contact',
      Email: lead.email || '',
      Phone: lead.phone || '',
      Title: lead.position || lead.title || '',
      Website: lead.website || '',
      Industry: lead.industry || '',
      City: lead.location?.split(',')[0]?.trim() || '',
      State: lead.location?.split(',')[1]?.trim() || '',
      Lead_Status: 'New',
      Description: `Extracted from web on ${new Date().toLocaleDateString()}`
    }));

    // Call Zoho CRM API
    const apiUrl = `${window.location.origin}/crm/v2/Leads`;
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-ZCSRF-TOKEN': `crmcsrfparam=${csrfToken}`,
        'X-CRM-ORG': zohoOrgId
      },
      body: JSON.stringify({ data: apiLeads })
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    console.log('[Injected] API response:', result);

    // Save created leads to storage
    if (result.data && Array.isArray(result.data)) {
      let successCount = 0;
      
      for (let i = 0; i < result.data.length; i++) {
        const leadResult = result.data[i];
        
        if (leadResult.code === 'SUCCESS' && leadResult.details?.id) {
          successCount++;
          showProgressOverlay(successCount, leadsData.length);
          
          // Save to chrome storage
          const leadInfo = {
            zohoCrmId: leadResult.details.id,
            zohoOrgId: zohoOrgId,
            zohoDomain: zohoDomain,
            companyName: leadsData[i].company || leadsData[i].companyName,
            contactName: leadsData[i].name || leadsData[i].contactName,
            email: leadsData[i].email,
            phone: leadsData[i].phone,
            status: 'Created',
            sourceSessionId: sessionId,
            createdAt: new Date().toISOString()
          };

          try {
            // Use chrome.storage directly in injected context
            const existingData = await chrome.storage.local.get(['createdLeads']);
            const createdLeads = existingData.createdLeads || [];
            
            createdLeads.push({
              id: crypto.randomUUID(),
              ...leadInfo
            });
            
            await chrome.storage.local.set({ createdLeads });
          } catch (storageError) {
            console.error('[Injected] Storage error:', storageError);
          }
        }
      }

      removeOverlay();
      
      return {
        success: true,
        message: `Successfully created ${successCount} leads in Zoho CRM`,
        createdCount: successCount,
        results: result.data
      };
    }

    throw new Error('Unexpected API response format');

  } catch (error) {
    console.error('[Injected] Error:', error);
    removeOverlay(3000);
    
    return {
      success: false,
      error: error.message
    };
  }
}

// =============================================================================
// HANDLER: Extract Leads (Stub - implement with AI later)
// =============================================================================

async function handleExtractLeads(request, sender, sendResponse) {
  sendResponse({
    success: false,
    error: 'Lead extraction not yet implemented'
  });
}

// =============================================================================
// HANDLER: Enrich Lead (Stub - implement with AI later)
// =============================================================================

async function handleEnrichLead(request, sender, sendResponse) {
  sendResponse({
    success: false,
    error: 'Lead enrichment not yet implemented'
  });
}
