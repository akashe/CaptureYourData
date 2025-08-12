const fs = require('fs');
const path = require('path');

// Create a fresh extension directory with new identifiers
const timestamp = Date.now();
const freshDir = `src/browser-extension-fresh-${timestamp}`;

console.log('🔧 Building fresh extension to force cache refresh...');
console.log('📁 Fresh directory:', freshDir);

// Create fresh directory
if (!fs.existsSync(freshDir)) {
  fs.mkdirSync(freshDir, { recursive: true });
}

// Create subdirectories
fs.mkdirSync(path.join(freshDir, 'content'), { recursive: true });
fs.mkdirSync(path.join(freshDir, 'background'), { recursive: true });

// Copy and modify manifest with new name and version
const originalManifest = JSON.parse(fs.readFileSync('src/browser-extension/manifest.json', 'utf8'));
const freshManifest = {
  ...originalManifest,
  name: `CaptureYourData-FRESH-${timestamp}`,
  version: "2.0.0",
  description: "FRESH VERSION - Force cache refresh for conversation logging"
};

fs.writeFileSync(
  path.join(freshDir, 'manifest.json'), 
  JSON.stringify(freshManifest, null, 2)
);

// Copy force-reload-logger.js with timestamp
let loggerContent = fs.readFileSync('src/browser-extension/content/force-reload-logger.js', 'utf8');
loggerContent = loggerContent.replace(
  'Version 2.0', 
  `Version 2.0-FRESH-${timestamp}`
);

fs.writeFileSync(
  path.join(freshDir, 'content', 'force-reload-logger.js'), 
  loggerContent
);

// Copy background script
fs.copyFileSync(
  'src/browser-extension/background/background.js',
  path.join(freshDir, 'background', 'background.js')
);

// Create a simple popup.html if it doesn't exist
if (!fs.existsSync('src/browser-extension/popup.html')) {
  const popupHtml = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { width: 200px; padding: 10px; }
    h3 { margin: 0 0 10px 0; }
  </style>
</head>
<body>
  <h3>CaptureYourData</h3>
  <p>Extension is active</p>
  <p>Version: FRESH-${timestamp}</p>
</body>
</html>`;
  fs.writeFileSync(path.join(freshDir, 'popup.html'), popupHtml);
} else {
  fs.copyFileSync(
    'src/browser-extension/popup.html',
    path.join(freshDir, 'popup.html')
  );
}

console.log('✅ Fresh extension built successfully!');
console.log('📍 Install path:', path.resolve(freshDir));
console.log('');
console.log('🔥 INSTALLATION INSTRUCTIONS:');
console.log('1. Remove old extension completely');
console.log('2. Clear browser cache completely');
console.log('3. Install this fresh extension from:', path.resolve(freshDir));
console.log('4. Look for console log: 🚀 FORCE RELOAD LOGGER STARTING - Version 2.0-FRESH-' + timestamp);
console.log('');

// Create a test file to verify it's working
const testInstructions = `# FRESH EXTENSION TEST

## What to expect:

Console should show:
🚀 FORCE RELOAD LOGGER STARTING - Version 2.0-FRESH-${timestamp}
🔧 Force Reload Logger starting...
⏱️ Periodic check every 30 seconds - FORCE RELOAD VERSION
🔗 FORCE RELOAD: Current URL: https://chatgpt.com/c/[conversation-id]
🆔 FORCE RELOAD: Extracted conversation ID: [conversation-id]
📜 FORCE RELOAD: Using conversation-based storage
💬 FORCE RELOAD: Logging entire conversation to NEW API

## Database should show:

NEW entries in the "conversations" collection, NOT "interactions"

Extension path: ${path.resolve(freshDir)}
`;

fs.writeFileSync(path.join(freshDir, 'TEST_INSTRUCTIONS.txt'), testInstructions);

console.log('📋 Test instructions saved to:', path.join(freshDir, 'TEST_INSTRUCTIONS.txt'));
console.log('🎯 If this STILL doesn\'t work, there\'s a deeper browser cache issue.');