const fs = require('fs');
const path = require('path');

class ExtensionBuilder {
  constructor() {
    this.srcDir = path.join(__dirname, '..', 'src', 'browser-extension');
    this.distDir = path.join(__dirname, '..', 'dist');
  }

  async build() {
    console.log('🔨 Building browser extensions...\n');

    try {
      await this.createDirectories();
      await this.createIcons();
      await this.buildChromeExtension();
      await this.buildFirefoxExtension();
      console.log('\n✅ Extensions built successfully!');
      this.showInstallInstructions();
    } catch (error) {
      console.error('❌ Build failed:', error);
      process.exit(1);
    }
  }

  async createDirectories() {
    const dirs = [
      path.join(this.distDir, 'chrome-extension'),
      path.join(this.distDir, 'chrome-extension', 'background'),
      path.join(this.distDir, 'chrome-extension', 'content'),
      path.join(this.distDir, 'chrome-extension', 'icons'),
      path.join(this.distDir, 'firefox-extension'),
      path.join(this.distDir, 'firefox-extension', 'background'),
      path.join(this.distDir, 'firefox-extension', 'content'),
      path.join(this.distDir, 'firefox-extension', 'icons')
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async createIcons() {
    // Create simple SVG icons as placeholders
    const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect width="100" height="100" fill="#007bff" rx="20"/>
      <text x="50" y="35" text-anchor="middle" fill="white" font-size="14" font-family="Arial">📊</text>
      <text x="50" y="55" text-anchor="middle" fill="white" font-size="10" font-family="Arial">Capture</text>
      <text x="50" y="70" text-anchor="middle" fill="white" font-size="10" font-family="Arial">Data</text>
    </svg>`;

    // For now, create placeholder text files (in a real implementation, you'd use proper icon generation)
    const iconSizes = [16, 32, 48, 128];
    const iconDirs = [
      path.join(this.distDir, 'chrome-extension', 'icons'),
      path.join(this.distDir, 'firefox-extension', 'icons')
    ];

    iconDirs.forEach(iconDir => {
      iconSizes.forEach(size => {
        const iconPath = path.join(iconDir, `icon-${size}.png`);
        // Create a placeholder file - in production you'd generate actual PNG icons
        fs.writeFileSync(iconPath, `# Placeholder ${size}x${size} icon\n# Replace with actual PNG file`);
      });
    });
  }

  async buildChromeExtension() {
    console.log('📦 Building Chrome extension...');
    const chromeDir = path.join(this.distDir, 'chrome-extension');

    // Copy Chrome-specific files
    const chromeFiles = [
      { src: 'manifest.json', dest: 'manifest.json' },
      { src: 'background/background.js', dest: 'background/background.js' },
      { src: 'content/openai-logger.js', dest: 'content/openai-logger.js' },
      { src: 'injected.js', dest: 'injected.js' },
      { src: 'popup.html', dest: 'popup.html' },
      { src: 'popup.js', dest: 'popup.js' }
    ];

    chromeFiles.forEach(file => {
      const srcPath = path.join(this.srcDir, file.src);
      const destPath = path.join(chromeDir, file.dest);
      
      if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, destPath);
      }
    });

    console.log('✅ Chrome extension built');
  }

  async buildFirefoxExtension() {
    console.log('🦊 Building Firefox extension...');
    const firefoxDir = path.join(this.distDir, 'firefox-extension');

    // Copy Firefox-specific files
    const firefoxFiles = [
      { src: 'manifest-firefox.json', dest: 'manifest.json' },
      { src: 'background/background-firefox.js', dest: 'background/background-firefox.js' },
      { src: 'content/openai-logger-firefox.js', dest: 'content/openai-logger-firefox.js' },
      { src: 'content/openai-logger-simple.js', dest: 'content/openai-logger-simple.js' },
      { src: 'content/debug-logger.js', dest: 'content/debug-logger.js' },
      { src: 'content/network-logger.js', dest: 'content/network-logger.js' },
      { src: 'content/firefox-injector.js', dest: 'content/firefox-injector.js' },
      { src: 'content/csp-bypass-logger.js', dest: 'content/csp-bypass-logger.js' },
      { src: 'content/fixed-logger.js', dest: 'content/fixed-logger.js' },
      { src: 'injected-firefox.js', dest: 'injected-firefox.js' },
      { src: 'popup.html', dest: 'popup.html' },
      { src: 'popup-firefox.js', dest: 'popup.js' }
    ];

    firefoxFiles.forEach(file => {
      const srcPath = path.join(this.srcDir, file.src);
      const destPath = path.join(firefoxDir, file.dest);
      
      if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, destPath);
      }
    });

    console.log('✅ Firefox extension built');
  }

  showInstallInstructions() {
    console.log('\n📋 Installation Instructions:\n');
    
    console.log('🌐 CHROME/EDGE:');
    console.log('1. Open chrome://extensions/ (or edge://extensions/)');
    console.log('2. Enable "Developer mode" (top right toggle)');
    console.log('3. Click "Load unpacked"');
    console.log(`4. Select folder: ${path.join(this.distDir, 'chrome-extension')}`);
    console.log('');
    
    console.log('🦊 FIREFOX:');
    console.log('1. Open about:debugging');
    console.log('2. Click "This Firefox" in the sidebar');
    console.log('3. Click "Load Temporary Add-on"');
    console.log(`4. Select manifest.json in: ${path.join(this.distDir, 'firefox-extension')}`);
    console.log('');
    
    console.log('📝 NOTE: Firefox extensions are temporary and will be removed when Firefox closes.');
    console.log('For permanent Firefox installation, you need to sign the extension through Mozilla.');
    console.log('');
    
    console.log('🚀 After installation:');
    console.log('1. Start your logging server: npm start');
    console.log('2. Visit ChatGPT and start chatting');
    console.log('3. Check your data at: http://localhost:3000/api/interactions');
  }
}

if (require.main === module) {
  new ExtensionBuilder().build();
}

module.exports = ExtensionBuilder;