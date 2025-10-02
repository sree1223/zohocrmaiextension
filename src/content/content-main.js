/**
 * MAIN WORLD CONTENT SCRIPT
 * 
 * This script runs in the main world (same JavaScript environment as the webpage).
 * It has access to:
 * - Page's JavaScript variables, functions, and global objects
 * - Window object and all page scripts
 * - Can interact directly with page's JavaScript
 * - Cannot access Chrome extension APIs directly
 * 
 * Use this for:
 * - Accessing page variables (like window.csrfToken, window.ZCRM, etc.)
 * - Making API calls in page context
 * - Getting data that's only available in page context
 * - Modifying page behavior from within
 */

// Wrap everything in an IIFE to avoid variable conflicts
(function() {
'use strict';

// Check if already loaded to prevent duplicate execution
if (window.zohoExtensionMainLoaded) {
  console.log('Main world content script already loaded, skipping...');
  return;
}
window.zohoExtensionMainLoaded = true;

console.log('Main World Content Script loaded!');

// Dynamic Zoho CRM API utility
const ZohoCrmApi = {
  
  // Extract dynamic configuration from current page
  getPageConfig() {
    const url = window.location.href;
    let baseUrl = '';
    let orgId = '';
    let clientSubversion = '';
    let staticVersion = '';
    
    // Extract base URL
    const urlMatch = url.match(/(https:\/\/[^\/]+)/);
    if (urlMatch) {
      baseUrl = urlMatch[1] + '/crm/v2.2';
    }
    
    // Extract org ID from page globals or headers
    if (typeof window.ZCRM !== 'undefined' && window.ZCRM.CONFIG) {
      orgId = window.ZCRM.CONFIG.ORG_ID || window.ZCRM.CONFIG.orgId || '';
    }
    
    // Try to extract from meta tags or scripts
    if (!orgId) {
      const scripts = document.querySelectorAll('script');
      for (const script of scripts) {
        const content = script.textContent || '';
        const orgMatch = content.match(/['"]\d{11,}['"]/);
        if (orgMatch) {
          orgId = orgMatch[0].replace(/['"]/g, '');
          break;
        }
      }
    }
    
    // Extract versions from page
    if (typeof window.ZCRM !== 'undefined' && window.ZCRM.CONFIG) {
      clientSubversion = window.ZCRM.CONFIG.CLIENT_SUBVERSION || '';
      staticVersion = window.ZCRM.CONFIG.STATIC_VERSION || '';
    }
    
    return {
      baseUrl: baseUrl || 'https://crm.zoho.in/crm/v2.2',
      orgId: orgId || '',
      clientSubversion: clientSubversion || '5857900f191793dcc95f80a8b6a1aeb4',
      staticVersion: staticVersion || '11522199'
    };
  },
  
  getCsrfToken() {
    // Method 1: Direct window variable
    if (typeof window.csrfToken !== 'undefined') {
      return window.csrfToken;
    }
    
    // Method 2: Zoho CRM global variables
    if (typeof window.ZCRM !== 'undefined' && window.ZCRM.CONFIG) {
      return window.ZCRM.CONFIG.CSRFToken || '';
    }
    
    // Method 3: Other global variables
    if (typeof window.ZCRMCSRFToken !== 'undefined') {
      return window.ZCRMCSRFToken;
    }
    
    // Method 4: Meta tags
    const metaTag = document.querySelector('meta[name="csrf-token"]');
    if (metaTag) {
      return metaTag.getAttribute('content');
    }
    
    return null;
  },
  
  async makeApiCall(endpoint, options = {}) {
    const config = this.getPageConfig();
    const csrfToken = this.getCsrfToken();
    
    if (!csrfToken) {
      throw new Error('CSRF token not found. Make sure you are on a Zoho CRM page.');
    }
    
    const url = `${config.baseUrl}/${endpoint}`;
    const method = options.method || 'GET';
    
    const headers = {
      'accept': '*/*',
      'accept-language': 'en-US,en;q=0.9',
      'content-type': 'application/json',
      'priority': 'u=1, i',
      'sec-ch-ua': '"Chromium";v="140", "Not=A?Brand";v="24", "Microsoft Edge";v="140"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-origin',
      'x-client-subversion': config.clientSubversion,
      'x-crm-org': config.orgId,
      'x-crm-ref-id': `${config.orgId}_${config.orgId}_undefined_${Date.now()}`,
      'x-my-normurl': 'crm.tab.module.entity.detail',
      'x-prefetch-routename': 'Detail',
      'x-requested-with': 'XMLHttpRequest',
      'x-static-version': config.staticVersion,
      'x-zcsrf-token': `crmcsrfparam=${csrfToken}`,
      ...options.headers
    };
    
    const requestOptions = {
      method,
      headers,
      referrer: config.baseUrl.replace('/crm/v2.2', '/'),
      ...options
    };
    
    if (method !== 'GET' && options.body) {
      requestOptions.body = typeof options.body === 'string' 
        ? options.body 
        : JSON.stringify(options.body);
    }
    
    try {
      console.log(`Making dynamic Zoho CRM API call: ${method} ${url}`);
      
      const response = await fetch(url, requestOptions);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API call failed: ${response.status} ${response.statusText} - ${errorText}`);
      }
      
      const data = await response.json();
      console.log('Zoho CRM API response:', data);
      
      return data;
      
    } catch (error) {
      console.error('Zoho CRM API error:', error);
      throw error;
    }
  },
  
  async getRecord(module, recordId, options = {}) {
    const params = new URLSearchParams({
      approved: 'both',
      converted: 'both',
      formatted_currency: 'true',
      home_converted_currency: 'true',
      ...options
    });
    
    const endpoint = `${module}/${recordId}?${params.toString()}`;
    return await this.makeApiCall(endpoint);
  },
  
  getCurrentRecordInfo() {
    // Extract record info from current URL
    const url = window.location.href;
    const matches = url.match(/\/(\w+)\/(\d+)(?:\/|$|\?)/);
    
    if (matches && matches[1] && matches[2]) {
      return {
        module: matches[1],
        recordId: matches[2]
      };
    }
    
    return null;
  },

  // Create multiple leads in Zoho CRM
  async createLeads(leadsData) {
    try {
      const endpoint = 'Leads';
      const body = {
        data: leadsData.map(lead => ({
          Lead_Source: 'Web Extract',
          Company: lead.company || 'Unknown Company',
          First_Name: lead.name?.split(' ')[0] || '',
          Last_Name: lead.name?.split(' ').slice(1).join(' ') || 'Unknown',
          Full_Name: lead.name || 'Unknown',
          Email: lead.email || '',
          Phone: lead.phone || '',
          Title: lead.position || '',
          Website: lead.website || '',
          Industry: lead.industry || '',
          City: lead.location?.split(',')[0] || '',
          Street: lead.address || '',
          State: lead.location?.split(',')[1]?.trim() || '',
          Lead_Status: 'New',
          Description: `Lead extracted from: ${window.location.href}\\nExtraction date: ${new Date().toISOString()}`
        }))
      };

      const response = await this.makeApiCall(endpoint, {
        method: 'POST',
        body: JSON.stringify(body)
      });

      console.log('Leads creation response:', response);
      return {
        success: true,
        results: response.data || []
      };

    } catch (error) {
      console.error('Error creating leads:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
};

// Function to make test API call
const makeZohoApiCallInPage = async () => {
  try {
    const recordInfo = ZohoCrmApi.getCurrentRecordInfo();
    if (recordInfo) {
      const response = await ZohoCrmApi.getRecord(recordInfo.module, recordInfo.recordId);
      console.log('Current record API Response:', response);
      alert('Current record fetched successfully! Check console for data.');
      window.zohoApiResponse = response;
    } else {
      // Fallback to original hardcoded call
      const config = ZohoCrmApi.getPageConfig();
      const csrfToken = ZohoCrmApi.getCsrfToken();
      
      if (!csrfToken) {
        alert('CSRF token not found. This API call requires authentication.');
        return;
      }
      
      const response = await fetch(`${config.baseUrl}/Accounts/519728000000278138?approved=both&converted=both&formatted_currency=true&home_converted_currency=true`, {
        "headers": {
          "accept": "*/*",
          "accept-language": "en-US,en;q=0.9",
          "x-client-subversion": config.clientSubversion,
          "x-crm-org": config.orgId,
          "x-zcsrf-token": "crmcsrfparam=" + csrfToken
        },
        "referrer": config.baseUrl.replace('/crm/v2.2', '/'),
        "method": "GET"
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('API Response (from page context):', data);
        alert('API call successful! Check console for response data.');
        window.zohoApiResponse = data;
      } else {
        alert(`API call failed: ${response.status} ${response.statusText}`);
      }
    }
  } catch (error) {
    console.error('Error making API call in page context:', error);
    alert('Error making API call: ' + error.message);
  }
}

// Add test button
const addZohoApiButton = () => {
  if (document.getElementById('zoho-api-button-main')) {
    return;
  }
  
  const button = document.createElement('button');
  button.id = 'zoho-api-button-main';
  
  const recordInfo = ZohoCrmApi.getCurrentRecordInfo();
  const config = ZohoCrmApi.getPageConfig();
  
  button.textContent = recordInfo 
    ? `Fetch ${recordInfo.module} ${recordInfo.recordId}` 
    : 'Zoho API Test';
    
  button.title = `Config: ${config.baseUrl}\nOrg: ${config.orgId}`;
  
  button.style.cssText = `
    position: fixed;
    top: 180px;
    right: 20px;
    z-index: 9999;
    padding: 8px 12px;
    background: #ff6b47;
    color: white;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    font-family: Arial, sans-serif;
    font-size: 12px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
  `;
  
  button.addEventListener('click', makeZohoApiCallInPage);
  document.body.appendChild(button);
}

// Listen for messages from floating UI
window.addEventListener('message', async (event) => {
  if (event.source !== window) return;
  
  const { type, data } = event.data;
  
  try {
    switch (type) {
      case 'FETCH_RECORD_DATA':
        console.log('Fetching record data for floating UI:', data);
        const recordData = await ZohoCrmApi.getRecord(data.module, data.recordId);
        window.postMessage({
          type: 'FETCH_RECORD_DATA_RESPONSE',
          success: true,
          data: recordData
        }, '*');
        break;
        
      case 'GET_CSRF_TOKEN':
        const token = ZohoCrmApi.getCsrfToken();
        window.postMessage({
          type: 'CSRF_TOKEN_RESPONSE',
          token: token
        }, '*');
        break;

      case 'CREATE_LEADS':
        console.log('Creating leads in Zoho CRM:', data);
        const result = await ZohoCrmApi.createLeads(data);
        window.postMessage({
          type: 'CREATE_LEADS_RESPONSE',
          ...result
        }, '*');
        break;
    }
  } catch (error) {
    console.error('Error handling floating UI message:', error);
    window.postMessage({
      type: `${type}_RESPONSE`,
      success: false,
      error: error.message
    }, '*');
  }
});

// Initialize
const init = () => {
  console.log('Main world content script initializing...');
  
  const config = ZohoCrmApi.getPageConfig();
  const recordInfo = ZohoCrmApi.getCurrentRecordInfo();
  const token = ZohoCrmApi.getCsrfToken();
  
  console.log('Dynamic configuration detected:', {
    baseUrl: config.baseUrl,
    orgId: config.orgId,
    currentRecord: recordInfo,
    hasToken: !!token
  });
  
  // addZohoApiButton();
}

// Start when ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

console.log('Dynamic main world script initialized.');

})(); // End of IIFE
