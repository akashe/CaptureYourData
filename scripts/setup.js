const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

class SetupScript {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
  }

  async run() {
    console.log('🚀 Setting up CaptureYourData...\n');

    try {
      await this.checkPrerequisites();
      await this.installDependencies();
      await this.setupEnvironment();
      await this.checkMongoDB();
      await this.createDirectories();
      await this.generateExtensionPackage();
      await this.showInstructions();
    } catch (error) {
      console.error('❌ Setup failed:', error.message);
      process.exit(1);
    }
  }

  async checkPrerequisites() {
    console.log('🔍 Checking prerequisites...');
    
    // Check Node.js version
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    if (majorVersion < 16) {
      throw new Error('Node.js 16 or higher is required');
    }
    console.log('✅ Node.js version:', nodeVersion);

    // Check if MongoDB is available
    try {
      const { MongoClient } = require('mongodb');
      console.log('✅ MongoDB driver available');
    } catch (error) {
      throw new Error('MongoDB driver not available. Run: npm install');
    }
  }

  async installDependencies() {
    console.log('📦 Installing dependencies...');
    
    return new Promise((resolve, reject) => {
      const npm = spawn('npm', ['install'], {
        cwd: this.projectRoot,
        stdio: 'inherit'
      });

      npm.on('close', (code) => {
        if (code === 0) {
          console.log('✅ Dependencies installed');
          resolve();
        } else {
          reject(new Error(`npm install failed with code ${code}`));
        }
      });
    });
  }

  async setupEnvironment() {
    console.log('⚙️  Setting up environment...');
    
    const envPath = path.join(this.projectRoot, '.env');
    const examplePath = path.join(this.projectRoot, '.env.example');
    
    if (!fs.existsSync(envPath)) {
      fs.copyFileSync(examplePath, envPath);
      console.log('✅ Created .env file');
    } else {
      console.log('✅ .env file already exists');
    }
  }

  async checkMongoDB() {
    console.log('🗄️  Checking MongoDB connection...');
    
    const { MongoClient } = require('mongodb');
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/llm_interactions';
    
    try {
      const client = new MongoClient(uri);
      await client.connect();
      await client.db().admin().ping();
      await client.close();
      console.log('✅ MongoDB connection successful');
    } catch (error) {
      console.log('⚠️  MongoDB connection failed. Make sure MongoDB is running.');
      console.log('   To start MongoDB locally: mongod --dbpath /path/to/your/db');
    }
  }

  async createDirectories() {
    console.log('📁 Creating directories...');
    
    const dirs = [
      path.join(this.projectRoot, 'logs'),
      path.join(this.projectRoot, 'exports'),
      path.join(this.projectRoot, 'temp')
    ];

    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`✅ Created directory: ${path.basename(dir)}`);
      }
    });
  }

  async generateExtensionPackage() {
    console.log('🌐 Preparing browser extension...');
    
    const extensionDir = path.join(this.projectRoot, 'src', 'browser-extension');
    const distDir = path.join(this.projectRoot, 'dist', 'browser-extension');
    
    if (!fs.existsSync(distDir)) {
      fs.mkdirSync(distDir, { recursive: true });
    }

    // Copy extension files to dist
    const filesToCopy = [
      'manifest.json',
      'background/background.js',
      'content/openai-logger.js',
      'injected.js'
    ];

    filesToCopy.forEach(file => {
      const srcPath = path.join(extensionDir, file);
      const destPath = path.join(distDir, file);
      
      if (fs.existsSync(srcPath)) {
        const destDirPath = path.dirname(destPath);
        if (!fs.existsSync(destDirPath)) {
          fs.mkdirSync(destDirPath, { recursive: true });
        }
        fs.copyFileSync(srcPath, destPath);
      }
    });

    console.log('✅ Browser extension prepared at dist/browser-extension/');
  }

  async showInstructions() {
    console.log('\n🎉 Setup complete! Here\'s how to get started:\n');
    
    console.log('1. Start MongoDB (if not already running):');
    console.log('   mongod --dbpath /path/to/your/db\n');
    
    console.log('2. Start the logging server:');
    console.log('   npm start\n');
    
    console.log('3. Install the browser extension:');
    console.log('   - Open Chrome/Edge extensions page (chrome://extensions/)');
    console.log('   - Enable "Developer mode"');
    console.log('   - Click "Load unpacked"');
    console.log('   - Select the dist/browser-extension/ folder\n');
    
    console.log('4. Start the VS Code logger:');
    console.log('   node src/loggers/vscode-logger.js\n');
    
    console.log('5. Your LLM interactions will now be captured and stored in MongoDB!');
    console.log('   View your data at: http://localhost:3000/api/interactions\n');
    
    console.log('📚 For more information, check the README.md file.');
  }
}

if (require.main === module) {
  new SetupScript().run();
}

module.exports = SetupScript;