# React Chrome Extension with Zoho API Integration

A Chrome extension built with React and Vite that includes a content script for making Zoho CRM API calls.

## Features

- **React Popup**: A React-based popup interface with a counter example
- **Content Script**: Injects a button into web pages that makes Zoho CRM API calls
- **Background Script**: Service worker for handling extension lifecycle events
- **Vite Build System**: Fast development and optimized production builds

## Project Structure

```
├── src/
│   ├── popup/           # React popup components
│   │   ├── main.jsx     # Popup entry point
│   │   ├── Popup.jsx    # Main popup component
│   │   └── popup.css    # Popup styles
│   ├── content/         # Content script
│   │   └── content.js   # Page injection script with API call
│   └── background/      # Background script
│       └── background.js # Service worker
├── public/
│   └── manifest.json    # Chrome extension manifest
├── popup.html           # Popup HTML template
├── dist/               # Built extension files
└── vite.config.js      # Vite configuration
```

## Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the extension:**
   ```bash
   npm run build
   ```

3. **Load in Chrome:**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked" and select the `dist/` folder

## Features

### Content Script API Integration

The content script adds a "Zoho API Call" button to any webpage that:

- Automatically detects CSRF tokens from various sources:
  - Meta tags (`<meta name="csrf-token">`)
  - Input fields (`<input name="_token">`)
  - Local storage
  - Zoho CRM global variables (`window.ZCRM.CONFIG.CSRFToken`)

- Makes authenticated API calls to Zoho CRM:
  ```javascript
  fetch("https://crm.zoho.in/crm/v2.2/Accounts/519728000000278138?...")
  ```

- Displays results in browser console and user alerts

### Development Workflow

1. **Make changes** to source files in `src/`
2. **Rebuild** with `npm run build`
3. **Reload extension** in Chrome extensions page
4. **Test** on target websites

## Usage

1. Load the extension in Chrome
2. Navigate to any webpage (particularly Zoho CRM pages for the API call feature)
3. Look for the "Zoho API Call" button in the top-right corner
4. Click the button to trigger the API call
5. Check browser console for detailed response data

## Notes

- The API call is designed for Zoho CRM and requires proper authentication
- CSRF tokens are automatically detected but may need adjustment for different websites
- The extension works on all URLs but API calls will only succeed on authenticated Zoho sessions
