# FORCE RELOAD INSTRUCTIONS

## STEP 1: COMPLETE EXTENSION REMOVAL

### For Chrome:
1. Go to `chrome://extensions/`
2. Find "CaptureYourData - LLM Interaction Logger"
3. Click **"Remove"** (trash can icon)
4. Confirm removal

### For Firefox:
1. Go to `about:debugging#/runtime/this-firefox`
2. Find your extension
3. Click **"Remove"**

## STEP 2: CLEAR BROWSER COMPLETELY

### For Chrome:
1. Press `Ctrl+Shift+Delete` (or `Cmd+Shift+Delete` on Mac)
2. Select **"All time"**
3. Check ALL boxes (Browsing history, Cookies, Cached images and files, etc.)
4. Click "Clear data"
5. **Close Chrome completely**
6. **Restart Chrome**

### For Firefox:
1. Press `Ctrl+Shift+Delete` (or `Cmd+Shift+Delete` on Mac)
2. Select **"Everything"**
3. Check ALL boxes
4. Click "Clear Now"
5. **Close Firefox completely**
6. **Restart Firefox**

## STEP 3: REINSTALL EXTENSION

### For Chrome:
1. Go to `chrome://extensions/`
2. Enable **"Developer mode"** (top right toggle)
3. Click **"Load unpacked"**
4. Select the directory: `/Users/akashkumar/projects/CaptureYourData/src/browser-extension`
5. Extension should appear with name "CaptureYourData - LLM Interaction Logger"

### For Firefox:
1. Go to `about:debugging#/runtime/this-firefox`
2. Click **"Load Temporary Add-on"**
3. Navigate to `/Users/akashkumar/projects/CaptureYourData/src/browser-extension`
4. Select `manifest.json`

## STEP 4: VERIFY NEW VERSION IS LOADED

1. Go to ChatGPT: https://chatgpt.com
2. Open Developer Tools (F12)
3. Go to Console tab
4. You should see:
   ```
   🚀 FORCE RELOAD LOGGER STARTING - Version 2.0
   🔧 Force Reload Logger starting...
   ⏱️ Periodic check every 30 seconds - FORCE RELOAD VERSION
   ```

If you still see "Fixed Logger starting..." then the cache is still there.

## STEP 5: ALTERNATIVE - BUILD NEW EXTENSION PACKAGE

If the above doesn't work, run this script to build a completely new extension package: