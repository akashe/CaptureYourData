# Firefox Extension Installation Guide

## Quick Install (Temporary)

1. **Build the extension**:
   ```bash
   npm run build-extensions
   ```

2. **Open Firefox Developer Tools**:
   - Type `about:debugging` in the address bar
   - Click "This Firefox" in the left sidebar

3. **Load the extension**:
   - Click "Load Temporary Add-on..."
   - Navigate to `dist/firefox-extension/`
   - Select `manifest.json`
   - Click "Open"

4. **Verify installation**:
   - You should see "CaptureYourData - LLM Interaction Logger" in the list
   - The extension icon should appear in your toolbar

## Important Notes

### Temporary Installation
- Firefox temporary extensions are **removed when Firefox closes**
- You'll need to reinstall each time you restart Firefox
- This is a Firefox security feature for development extensions

### Permanent Installation Options

**Option 1: Sign with Mozilla (Recommended for personal use)**
1. Create account at [Mozilla Add-on Developer Hub](https://addons.mozilla.org/developers/)
2. Package your extension as a .zip file
3. Submit for review and signing
4. Install the signed .xpi file

**Option 2: Use Firefox Developer Edition**
- Firefox Developer Edition allows permanent unsigned extensions
- Download from [Mozilla Developer Edition](https://www.mozilla.org/firefox/developer/)
- Set `xpinstall.signatures.required` to `false` in `about:config`

**Option 3: Use Unbranded Firefox Build**
- Download unbranded Firefox build
- These builds don't require extension signing

## Permissions

The extension requests these permissions:
- `activeTab` - Access current tab when clicked
- `storage` - Store extension settings
- `*://chat.openai.com/*` - Access OpenAI ChatGPT
- `*://chatgpt.com/*` - Access ChatGPT alternate domain
- `http://localhost:3000/*` - Connect to local logging server

## Troubleshooting

### Extension Not Loading
- Check that `manifest.json` is in the selected folder
- Verify all required files are present in `dist/firefox-extension/`
- Check Firefox developer console for errors

### No Data Being Captured
- Ensure your logging server is running (`npm start`)
- Check the extension popup shows "Active (Firefox)"
- Visit ChatGPT and have a conversation
- Check `http://localhost:3000/api/interactions` for data

### Extension Disappeared
- This is normal - temporary extensions are removed when Firefox closes
- Re-install using the steps above
- Consider signing the extension for permanent installation

### Console Errors
- Open Firefox Developer Tools (F12)
- Check Console tab for error messages
- Look for network errors connecting to localhost:3000

## Development

For development and debugging:
1. Keep the `about:debugging` page open
2. Click "Inspect" next to your extension
3. This opens the extension's background page debugger
4. Use `console.log()` statements in your extension code

## Security Notes

- The extension only accesses OpenAI/ChatGPT domains
- All data stays on your local machine (localhost:3000)
- No external services or analytics are used
- Extension source code is available for inspection

## Alternative: Manual Installation

If the temporary installation doesn't work:

1. **Create extension package**:
   ```bash
   cd dist/firefox-extension
   zip -r ../captureyourdata-firefox.zip *
   ```

2. **Install package**:
   - Drag the .zip file to Firefox
   - Firefox will prompt about installing unsigned extension
   - This method also creates a temporary installation