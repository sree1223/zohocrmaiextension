/**
 * ISOLATED WORLD CONTENT SCRIPT
 * 
 * This script runs in an isolated JavaScript environment that is separate from the page's main world.
 * It has access to:
 * - Chrome extension APIs (like chrome.runtime, chrome.storage)
 * - DOM manipulation (can read/modify page elements)
 * - Cannot access page's JavaScript variables/functions directly
 * - Cannot be accessed by page scripts
 * 
 * Use this for:
 * - Interacting with Chrome extension APIs
 * - Safe DOM manipulation without conflicts
 * - Communication with background scripts
 * - Most extension functionality
 */

/**
 * ISOLATED WORLD CONTENT SCRIPT (Cleaned)
 * Provides Chrome extension API access
 */

console.log('✅ Isolated World Content Script loaded');
