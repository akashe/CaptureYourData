const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');
const { extractCodeContext, generateSessionId } = require('../utils/helpers');

class VSCodeLogger {
  constructor(apiBaseUrl = 'http://localhost:3000/api') {
    this.apiBaseUrl = apiBaseUrl;
    this.sessionId = generateSessionId();
    this.logFile = path.join(process.env.HOME || process.env.USERPROFILE, '.vscode', 'extensions', 'capture-logs.json');
    this.watchedFiles = new Set();
    this.init();
  }

  async init() {
    try {
      await this.startSession();
      this.startLogWatching();
      console.log('VS Code logger initialized');
    } catch (error) {
      console.error('Failed to initialize VS Code logger:', error);
    }
  }

  async startSession() {
    try {
      const response = await axios.post(`${this.apiBaseUrl}/sessions`, {
        source: 'github-copilot',
        metadata: {
          platform: 'vscode',
          version: process.env.VSCODE_VERSION || 'unknown'
        }
      });
      
      if (response.data.success) {
        this.sessionId = response.data.sessionId;
      }
    } catch (error) {
      console.error('Failed to start session:', error);
    }
  }

  async startLogWatching() {
    const vscodeDir = path.join(process.env.HOME || process.env.USERPROFILE, '.vscode');
    const logsDir = path.join(vscodeDir, 'logs');
    
    try {
      await this.watchCopilotLogs(logsDir);
      await this.watchExtensionLogs(vscodeDir);
    } catch (error) {
      console.error('Error setting up log watching:', error);
    }
  }

  async watchCopilotLogs(logsDir) {
    try {
      const logFiles = await fs.readdir(logsDir, { withFileTypes: true });
      
      for (const file of logFiles) {
        if (file.isFile() && file.name.includes('copilot')) {
          const logPath = path.join(logsDir, file.name);
          this.watchLogFile(logPath);
        }
      }
    } catch (error) {
      console.log('Copilot logs directory not found, will monitor other sources');
    }
  }

  async watchExtensionLogs(vscodeDir) {
    const extensionsDir = path.join(vscodeDir, 'extensions');
    
    try {
      const extensions = await fs.readdir(extensionsDir);
      const copilotExtension = extensions.find(ext => ext.includes('github.copilot'));
      
      if (copilotExtension) {
        const copilotDir = path.join(extensionsDir, copilotExtension);
        console.log(`Found GitHub Copilot extension at: ${copilotDir}`);
        
        this.startPollingForCopilotActivity();
      }
    } catch (error) {
      console.error('Error finding Copilot extension:', error);
    }
  }

  watchLogFile(filePath) {
    if (this.watchedFiles.has(filePath)) return;
    
    this.watchedFiles.add(filePath);
    
    fs.watchFile(filePath, { interval: 1000 }, async (curr, prev) => {
      if (curr.mtime > prev.mtime) {
        try {
          const newContent = await this.readNewLogContent(filePath, prev.size);
          await this.processLogContent(newContent, filePath);
        } catch (error) {
          console.error('Error processing log file:', error);
        }
      }
    });
  }

  async readNewLogContent(filePath, previousSize) {
    try {
      const stats = await fs.stat(filePath);
      if (stats.size <= previousSize) return '';
      
      const fileHandle = await fs.open(filePath, 'r');
      const buffer = Buffer.alloc(stats.size - previousSize);
      await fileHandle.read(buffer, 0, buffer.length, previousSize);
      await fileHandle.close();
      
      return buffer.toString('utf8');
    } catch (error) {
      console.error('Error reading log content:', error);
      return '';
    }
  }

  async processLogContent(content, filePath) {
    const lines = content.split('\n').filter(line => line.trim());
    
    for (const line of lines) {
      try {
        const logEntry = JSON.parse(line);
        
        if (this.isCopilotInteraction(logEntry)) {
          await this.logCopilotInteraction(logEntry);
        }
      } catch (error) {
        this.parseTextLog(line);
      }
    }
  }

  isCopilotInteraction(logEntry) {
    const indicators = [
      'completion',
      'suggestion',
      'copilot',
      'github.copilot',
      'prompt',
      'response'
    ];
    
    const logStr = JSON.stringify(logEntry).toLowerCase();
    return indicators.some(indicator => logStr.includes(indicator));
  }

  async logCopilotInteraction(logEntry) {
    try {
      const interaction = this.extractInteractionData(logEntry);
      
      if (interaction.prompt && interaction.response) {
        await this.saveInteraction(interaction);
      }
    } catch (error) {
      console.error('Error logging Copilot interaction:', error);
    }
  }

  extractInteractionData(logEntry) {
    return {
      prompt: logEntry.prompt || logEntry.request || logEntry.input || '',
      response: logEntry.completion || logEntry.response || logEntry.output || '',
      context: {
        file: logEntry.file || logEntry.document || '',
        language: logEntry.language || this.detectLanguage(logEntry.file || ''),
        cursor_position: logEntry.position || logEntry.cursor || null,
        surrounding_code: logEntry.context || ''
      },
      metadata: {
        model: logEntry.model || 'copilot',
        timestamp: logEntry.timestamp || new Date().toISOString(),
        latency: logEntry.latency || 0
      }
    };
  }

  detectLanguage(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const languageMap = {
      '.js': 'javascript',
      '.ts': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.c': 'c',
      '.go': 'go',
      '.rs': 'rust',
      '.php': 'php',
      '.rb': 'ruby',
      '.cs': 'csharp',
      '.html': 'html',
      '.css': 'css',
      '.json': 'json',
      '.xml': 'xml',
      '.md': 'markdown'
    };
    
    return languageMap[ext] || 'unknown';
  }

  parseTextLog(line) {
    if (line.toLowerCase().includes('copilot') || 
        line.toLowerCase().includes('completion') ||
        line.toLowerCase().includes('suggestion')) {
      console.log('Potential Copilot activity:', line.substring(0, 200));
    }
  }

  async saveInteraction(interaction) {
    try {
      const payload = {
        sessionId: this.sessionId,
        source: 'github-copilot',
        interaction: {
          prompt: interaction.prompt,
          context: interaction.context,
          response: interaction.response,
          metadata: interaction.metadata
        }
      };

      const response = await axios.post(`${this.apiBaseUrl}/interactions`, payload);
      
      if (response.data.success) {
        console.log('Copilot interaction logged successfully');
      }
    } catch (error) {
      console.error('Failed to save Copilot interaction:', error);
    }
  }

  startPollingForCopilotActivity() {
    setInterval(async () => {
      try {
        await this.checkForRecentCopilotActivity();
      } catch (error) {
        console.error('Error polling for Copilot activity:', error);
      }
    }, 5000);
  }

  async checkForRecentCopilotActivity() {
    const vscodeDir = path.join(process.env.HOME || process.env.USERPROFILE, '.vscode');
    const tempFiles = [
      path.join(vscodeDir, 'User', 'workspaceStorage'),
      path.join(vscodeDir, 'CachedExtensions')
    ];

    for (const dir of tempFiles) {
      try {
        await this.scanDirectoryForCopilotData(dir);
      } catch (error) {
      }
    }
  }

  async scanDirectoryForCopilotData(dir) {
    try {
      const items = await fs.readdir(dir, { withFileTypes: true });
      
      for (const item of items) {
        if (item.name.toLowerCase().includes('copilot') || 
            item.name.toLowerCase().includes('github')) {
          const itemPath = path.join(dir, item.name);
          
          if (item.isFile()) {
            await this.processPotentialCopilotFile(itemPath);
          }
        }
      }
    } catch (error) {
    }
  }

  async processPotentialCopilotFile(filePath) {
    try {
      const stats = await fs.stat(filePath);
      const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
      
      if (stats.mtime.getTime() > fiveMinutesAgo) {
        const content = await fs.readFile(filePath, 'utf8');
        
        if (content.includes('completion') || content.includes('suggestion')) {
          console.log(`Recent Copilot activity detected in: ${filePath}`);
        }
      }
    } catch (error) {
    }
  }
}

module.exports = VSCodeLogger;