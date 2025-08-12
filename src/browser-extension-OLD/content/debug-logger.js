// Debug version with detailed logging
class DebugOpenAILogger {
  constructor() {
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.sessionId = null;
    this.debugLog('🔧 Debug logger initializing...');
    this.init();
  }

  debugLog(...args) {
    console.log('[CaptureYourData Debug]', ...args);
  }

  async init() {
    this.debugLog('🚀 Starting initialization');
    
    try {
      const sessionResponse = await this.browserAPI.runtime.sendMessage({
        type: 'GET_SESSION_ID'
      });
      this.sessionId = sessionResponse?.sessionId;
      this.debugLog('✅ Session ID received:', this.sessionId);
    } catch (error) {
      this.debugLog('❌ Error getting session ID:', error);
    }

    // Start monitoring immediately
    this.startMonitoring();
  }

  startMonitoring() {
    this.debugLog('👀 Starting page monitoring');
    
    // Method 1: Periodic checking
    setInterval(() => {
      this.checkPage();
    }, 3000);

    // Method 2: Listen for URL changes (SPA navigation)
    let lastUrl = location.href;
    setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        this.debugLog('🌍 URL changed:', lastUrl);
        setTimeout(() => this.checkPage(), 2000);
      }
    }, 1000);

    // Method 3: Simple mutation observer
    if (document.body) {
      const observer = new MutationObserver(() => {
        clearTimeout(this.checkTimeout);
        this.checkTimeout = setTimeout(() => this.checkPage(), 2000);
      });
      
      observer.observe(document.body, {
        childList: true,
        subtree: false // Only direct children to be less intrusive
      });
      this.debugLog('📡 Mutation observer started');
    }

    // Initial check
    setTimeout(() => this.checkPage(), 2000);
  }

  checkPage() {
    this.debugLog('🔍 Checking page for messages...');
    
    // Log current URL
    this.debugLog('📍 Current URL:', window.location.href);
    
    // Try multiple selectors
    const selectors = [
      '[data-message-author-role]',
      '[data-testid*="conversation"]',
      '[class*="group"]',
      '.group',
      'main div[class*="flex"]'
    ];

    let foundElements = [];
    
    selectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      this.debugLog(`🎯 Selector "${selector}" found ${elements.length} elements`);
      
      if (elements.length > 0) {
        foundElements = [...foundElements, ...Array.from(elements)];
      }
    });

    // Remove duplicates
    foundElements = [...new Set(foundElements)];
    this.debugLog(`📝 Total unique elements found: ${foundElements.length}`);

    // Analyze each element
    foundElements.forEach((element, index) => {
      const text = element.textContent?.trim() || '';
      const role = element.getAttribute('data-message-author-role');
      const classes = element.className;
      
      this.debugLog(`Element ${index + 1}:`, {
        role: role,
        textLength: text.length,
        textPreview: text.substring(0, 100) + '...',
        classes: classes,
        hasDataAttributes: this.getDataAttributes(element)
      });

      // Try to detect messages
      if (text.length > 20) {
        this.analyzeMessage(element, text, role);
      }
    });

    // Also check for any new conversation structure
    this.checkConversationStructure();
  }

  getDataAttributes(element) {
    const attrs = {};
    for (let attr of element.attributes) {
      if (attr.name.startsWith('data-')) {
        attrs[attr.name] = attr.value;
      }
    }
    return attrs;
  }

  analyzeMessage(element, text, role) {
    this.debugLog('💬 Analyzing message:', {
      role: role,
      textStart: text.substring(0, 50),
      isUserMessage: this.isUserMessage(element, text),
      isAssistantMessage: this.isAssistantMessage(element, text)
    });

    // Try to capture this as a message
    if (role === 'user' || role === 'assistant') {
      this.logMessage(role, text);
    } else {
      // Try to detect based on content
      if (this.isUserMessage(element, text)) {
        this.logMessage('user', text);
      } else if (this.isAssistantMessage(element, text)) {
        this.logMessage('assistant', text);
      }
    }
  }

  isUserMessage(element, text) {
    return (
      element.getAttribute('data-message-author-role') === 'user' ||
      text.toLowerCase().startsWith('you:') ||
      element.closest('[data-message-author-role="user"]')
    );
  }

  isAssistantMessage(element, text) {
    return (
      element.getAttribute('data-message-author-role') === 'assistant' ||
      text.toLowerCase().includes('as an ai') ||
      text.toLowerCase().includes('i\'m chatgpt') ||
      element.closest('[data-message-author-role="assistant"]')
    );
  }

  logMessage(role, text) {
    const key = `${role}_${text.substring(0, 50)}`;
    
    if (this.loggedMessages && this.loggedMessages.has(key)) {
      return; // Already logged
    }
    
    if (!this.loggedMessages) {
      this.loggedMessages = new Set();
    }
    
    this.loggedMessages.add(key);
    
    this.debugLog(`📤 Logging ${role} message:`, text.substring(0, 100) + '...');
    
    // Store messages to pair them
    if (!this.messageBuffer) {
      this.messageBuffer = [];
    }
    
    this.messageBuffer.push({
      role: role,
      content: text,
      timestamp: Date.now()
    });

    // Try to create pairs
    this.tryCreatePairs();
  }

  tryCreatePairs() {
    if (!this.messageBuffer || this.messageBuffer.length < 2) return;

    // Look for user-assistant pairs
    for (let i = 0; i < this.messageBuffer.length - 1; i++) {
      const current = this.messageBuffer[i];
      const next = this.messageBuffer[i + 1];

      if (current.role === 'user' && next.role === 'assistant') {
        this.debugLog('🎉 Found conversation pair!');
        this.sendInteractionToServer(current.content, next.content);
        
        // Remove the processed messages
        this.messageBuffer.splice(i, 2);
        break;
      }
    }

    // Clean old messages (keep only last 10)
    if (this.messageBuffer.length > 10) {
      this.messageBuffer = this.messageBuffer.slice(-10);
    }
  }

  async sendInteractionToServer(prompt, response) {
    try {
      this.debugLog('📡 Sending to server:', { prompt: prompt.substring(0, 50), response: response.substring(0, 50) });
      
      const payload = {
        prompt: prompt,
        response: response,
        context: {
          url: window.location.href,
          timestamp: new Date().toISOString(),
          browser: 'firefox'
        },
        metadata: {
          model: 'chatgpt',
          browser: 'firefox'
        }
      };

      const result = await this.browserAPI.runtime.sendMessage({
        type: 'LOG_INTERACTION',
        data: payload
      });

      this.debugLog('✅ Server response:', result);
    } catch (error) {
      this.debugLog('❌ Failed to send to server:', error);
    }
  }

  checkConversationStructure() {
    // Log the overall page structure for debugging
    const main = document.querySelector('main');
    if (main) {
      this.debugLog('🏗️ Main element found, children:', main.children.length);
      
      // Look for conversation containers
      const conversationElements = main.querySelectorAll('div[class*="conversation"], div[class*="chat"], div[class*="message"]');
      this.debugLog('💭 Conversation-like elements:', conversationElements.length);
    }

    // Check for any text that looks like chat messages
    const allText = document.body.textContent;
    const hasUserQuestions = /\b(what|how|why|when|where|can you|please|help me)\b/i.test(allText);
    const hasAIResponse = /\b(I'm|I am|as an AI|I can help|let me|here's)\b/i.test(allText);
    
    this.debugLog('🤔 Page analysis:', {
      hasUserQuestions,
      hasAIResponse,
      totalTextLength: allText.length
    });
  }
}

// Initialize the debug logger
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new DebugOpenAILogger();
}