# Chrome Extension with React and Vite

This workspace contains a Chrome extension built with React and Vite for modern development.

## Project Structure
- `src/` - React components and TypeScript source files
- `public/` - Static assets and manifest.json
- `dist/` - Built extension files (generated)

## Development
- Use `npm run dev` for development with hot reload
- Use `npm run build` to build for production
- Load the `dist/` folder as an unpacked extension in Chrome

## Key Files
- `manifest.json` - Chrome extension configuration
- `vite.config.ts` - Vite build configuration for Chrome extension
- `src/popup/` - Extension popup UI components
- `src/content/` - Content script components
- `src/background/` - Background script
