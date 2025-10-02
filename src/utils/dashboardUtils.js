/**
 * Dashboard URL utilities for Lead Management
 */

export const dashboardUtils = {
  /**
   * Open the leads dashboard in a new tab
   * @param {string} sessionId Optional session ID to focus on
   */
  openDashboard: async (sessionId = null) => {
    const dashboardUrl = chrome.runtime.getURL('dashboard.html');
    const url = sessionId ? `${dashboardUrl}?session=${sessionId}` : dashboardUrl;
    
    await chrome.tabs.create({ url });
  }
};
