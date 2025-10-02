/**
 * Lead Extraction Service
 * Handles extraction and processing of leads from web pages
 */

import { GeminiHelper } from './geminiHelper';

/**
 * Extract leads from the current page
 * @returns {Promise<{ success: boolean, leads?: Array, error?: string, sourceUrl?: string }>}
 */
export async function extractLeadsFromPage() {
  try {
    // Get the current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) {
      throw new Error('No active tab found');
    }

    // Execute content script to get page content
    const pageContent = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        url: window.location.href,
        title: document.title,
        content: document.body.innerText,
        meta: {
          description: document.querySelector('meta[name="description"]')?.content,
          keywords: document.querySelector('meta[name="keywords"]')?.content
        }
      })
    });

    if (!pageContent || !pageContent[0]?.result) {
      throw new Error('Failed to extract page content');
    }

    // Extract leads using Gemini AI
    const leads = await GeminiHelper.extractLeadsFromWebpage(pageContent[0].result);
    
    // Enrich the first 5 leads with additional data
    const enrichedLeads = await Promise.all(
      leads.slice(0, 5).map(async lead => {
        try {
          const enriched = await GeminiHelper.enrichLeadData(lead);
          return {
            ...lead,
            ...enriched.enrichedData,
            enrichmentMeta: enriched.metadata
          };
        } catch (error) {
          console.warn('Lead enrichment failed:', error);
          return lead;
        }
      })
    );

    // Generate task suggestions for each enriched lead
    const leadsWithTasks = await Promise.all(
      enrichedLeads.map(async lead => {
        try {
          const tasks = await GeminiHelper.generateTaskSuggestions(lead, 'lead');
          return {
            ...lead,
            suggestedTasks: tasks
          };
        } catch (error) {
          console.warn('Task generation failed:', error);
          return lead;
        }
      })
    );

    return {
      success: true,
      leads: leadsWithTasks,
      sourceUrl: tab.url
    };

  } catch (error) {
    console.error('Lead extraction failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}
