/**
 * MAIN WORLD CONTENT SCRIPT
 * 
 * This script runs in the main world (page context) where it can access:
 * - Page's JavaScript variables (like window.csrfToken)
 * - Page's functions and global objects
 * - Can be accessed by page scripts
 * - Cannot access Chrome extension APIs
 * 
 * Use this for:
 * - Accessing page variables and functions
 * - Making API calls using page's session/cookies
 * - Injecting UI elements that interact with page data
 */

/**
 * MAIN WORLD CONTENT SCRIPT (Cleaned)
 * Provides access to page context for Zoho CRM API calls
 */

console.log('✅ Main World Content Script loaded');
