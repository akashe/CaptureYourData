// CSP-bypass logger using MutationObserver and event interception
class CSPBypassLogger {
  constructor() {
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.sessionId = null;
    this.conversations = new Map();
    this.lastApiCall = null;
    console.log('🛡️ CSP Bypass Logger starting...');
    this.init();
  }

  async init() {
    try {
      const sessionResponse = await this.browserAPI.runtime.sendMessage({
        type: 'GET_SESSION_ID'
      });
      this.sessionId = sessionResponse?.sessionId;
      console.log('✅ CSP Bypass session ID:', this.sessionId);
    } catch (error) {
      console.error('❌ Error getting session ID:', error);
    }

    // Use multiple detection methods since CSP blocks script injection
    this.setupEventInterception();
    this.setupNetworkMonitoring();
    this.setupDOMObserver();
    this.setupPeriodicCheck();
    
    console.log('🚀 CSP Bypass monitoring started');
  }

  setupEventInterception() {
    // Intercept keyboard events to detect when messages are sent
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        const activeElement = document.activeElement;
        if (activeElement && activeElement.textContent) {
          console.log('📝 Detected message send via Enter key');
          setTimeout(() => this.checkForNewConversation(), 2000);
        }
      }
    }, true);

    // Intercept click events on send buttons
    document.addEventListener('click', (event) => {
      const target = event.target;
      if (target && (
        target.textContent?.includes('Send') ||
        target.getAttribute('aria-label')?.includes('Send') ||
        target.closest('[data-testid*="send"]') ||
        target.closest('button[type="submit"]')
      )) {
        console.log('📝 Detected message send via click');
        setTimeout(() => this.checkForNewConversation(), 2000);
      }
    }, true);

    console.log('⌨️ Event interception setup');
  }

  setupNetworkMonitoring() {
    // Monitor network requests through performance API
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.name && (
          entry.name.includes('/backend-api/conversation') ||
          entry.name.includes('/api/conversation')
        )) {
          console.log('🌐 Network request detected:', entry.name);
          this.lastApiCall = {
            url: entry.name,
            timestamp: Date.now()
          };
          setTimeout(() => this.checkForNewConversation(), 1000);
        }
      });
    });

    try {
      observer.observe({ entryTypes: ['resource'] });
      console.log('📡 Network monitoring setup');
    } catch (e) {
      console.log('⚠️ Performance observer not supported');
    }
  }

  setupDOMObserver() {
    // Watch for new message elements being added
    const observer = new MutationObserver((mutations) => {
      let foundNewContent = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Look for message-like content
              if (this.looksLikeMessageContent(node)) {
                foundNewContent = true;
              }
            }
          });
        } else if (mutation.type === 'characterData' || mutation.type === 'attributes') {
          if (mutation.target && this.looksLikeMessageContent(mutation.target)) {
            foundNewContent = true;
          }
        }
      });

      if (foundNewContent) {
        console.log('🔍 DOM change detected, checking for new messages');
        clearTimeout(this.domCheckTimeout);
        this.domCheckTimeout = setTimeout(() => this.checkForNewConversation(), 1500);
      }
    });

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: false
      });
      console.log('👁️ DOM observer setup');
    }
  }

  setupPeriodicCheck() {
    // Fallback: periodic checking (reduced frequency to minimize console spam)
    this.checkInterval = setInterval(() => {
      this.checkForNewConversation();
    }, 30000); // Every 30 seconds (reduced from 10)
    
    console.log('⏱️ Periodic check setup - every 30 seconds');
  }

  looksLikeMessageContent(element) {
    if (!element || !element.textContent) return false;
    
    const text = element.textContent.trim();
    if (text.length < 10) return false;
    
    // Check for message-like attributes or content
    return (
      element.getAttribute('data-message-author-role') ||
      element.closest('[data-message-author-role]') ||
      element.closest('[data-testid*="conversation"]') ||
      (text.length > 50 && (
        text.includes('I am') ||
        text.includes('I can') ||
        text.includes('As an AI') ||
        text.includes('Hello') ||
        text.includes('How can I') ||
        text.match(/\b(what|how|why|when|where|can you|please|help)\b/i)
      ))
    );
  }

  checkForNewConversation() {
    try {
      console.log('🔍 Checking for conversation updates...');
      
      // Method 1: Look for message elements with data attributes
      const messageElements = document.querySelectorAll([
        '[data-message-author-role="user"]',
        '[data-message-author-role="assistant"]',
        '[data-testid*="conversation"]'
      ].join(','));

      console.log(`📊 Found ${messageElements.length} message elements`);

      if (messageElements.length > 0) {
        this.processMessageElements(messageElements);
        return;
      }

      // Method 2: Look for conversation-like content
      this.findConversationByContent();

    } catch (error) {
      console.error('❌ Error checking conversation:', error);
    }
  }

  processMessageElements(elements) {
    const messages = [];
    
    elements.forEach((element) => {
      const role = element.getAttribute('data-message-author-role');
      const content = this.extractTextContent(element);
      
      if (content && content.length > 5) {
        messages.push({
          role: role,
          content: content,
          timestamp: Date.now(),
          element: element
        });
      }
    });

    console.log(`💬 Processed ${messages.length} messages`);

    // Look for user-assistant pairs
    this.findConversationPairs(messages);
  }

  findConversationByContent() {
    // Look for text patterns that indicate conversation
    const allText = document.body.textContent;
    const textLength = allText.length;
    
    console.log(`📄 Page text length: ${textLength}`);

    // If text has grown significantly, there might be new content
    if (!this.lastTextLength) {
      this.lastTextLength = textLength;
      return;
    }

    if (textLength > this.lastTextLength + 100) {
      console.log('📈 Text length increased, looking for new messages');
      this.lastTextLength = textLength;
      
      // Try to find recent additions
      this.scanForMessagePatterns();
    }
  }

  scanForMessagePatterns() {
    const elements = document.querySelectorAll('div, p, span');
    const potentialMessages = [];
    
    elements.forEach(element => {
      const text = element.textContent?.trim() || '';
      if (text.length > 20 && text.length < 2000) {
        // Check if this looks like a message
        if (this.looksLikeMessage(text)) {
          potentialMessages.push({
            element: element,
            text: text,
            isUser: this.looksLikeUserMessage(text),
            isAssistant: this.looksLikeAssistantMessage(text)
          });
        }
      }
    });

    console.log(`🔎 Found ${potentialMessages.length} potential messages`);
    
    if (potentialMessages.length > 0) {
      this.processPatternMatches(potentialMessages);
    }
  }

  looksLikeMessage(text) {
    // Simple heuristics to identify messages
    return (
      text.includes('?') ||
      text.includes('I ') ||
      text.includes('you ') ||
      text.includes('can ') ||
      text.includes('help') ||
      text.includes('please') ||
      text.match(/\b(what|how|why|when|where|explain|tell me)\b/i)
    );
  }

  looksLikeUserMessage(text) {
    return (
      text.length < 500 && (
        text.includes('?') ||
        text.match(/\b(what|how|why|when|where|can you|please|help me)\b/i)
      )
    );
  }

  looksLikeAssistantMessage(text) {
    return (
      text.length > 50 && (
        text.includes('I can') ||
        text.includes('I am') ||
        text.includes('As an AI') ||
        text.includes('I\'d be happy') ||
        text.includes('Here are') ||
        text.includes('Let me')
      )
    );
  }

  processPatternMatches(messages) {
    // Try to pair user and assistant messages
    for (let i = 0; i < messages.length - 1; i++) {
      const current = messages[i];
      const next = messages[i + 1];

      if (current.isUser && next.isAssistant) {
        console.log('🎉 Found conversation pair by pattern matching!');
        this.logInteractionPair(current.text, next.text);
        break;
      }
    }
  }

  extractTextContent(element) {
    try {
      return element.textContent?.trim() || '';
    } catch (e) {
      return '';
    }
  }

  findConversationPairs(messages) {
    // Look for user-assistant pairs
    for (let i = 0; i < messages.length - 1; i++) {
      const current = messages[i];
      const next = messages[i + 1];

      if (current.role === 'user' && next.role === 'assistant') {
        const pairKey = `${current.content.substring(0, 50)}_${next.content.substring(0, 50)}`;
        
        if (!this.loggedPairs) {
          this.loggedPairs = new Set();
        }

        if (!this.loggedPairs.has(pairKey)) {
          this.loggedPairs.add(pairKey);
          console.log('🎉 Found new conversation pair!');
          this.logInteractionPair(current.content, next.content);
        }
      }
    }
  }

  async logInteractionPair(prompt, response) {
    try {
      // Validate parameters to ensure correct mapping
      if (!prompt || !response) {
        console.error('❌ Invalid prompt/response pair:', { prompt: !!prompt, response: !!response });
        return;
      }
      
      console.log('📝 Logging conversation pair...', {
        promptLength: prompt.length,
        responseLength: response.length,
        promptPreview: 'PROMPT: ' + prompt.substring(0, 150) + '...',
        responsePreview: 'RESPONSE: ' + response.substring(0, 150) + '...'
      });

      const payload = {
        prompt: prompt,
        response: response,
        context: {
          url: window.location.href,
          timestamp: new Date().toISOString(),
          browser: 'firefox',
          method: 'csp-bypass',
          apiCall: this.lastApiCall
        },
        metadata: {
          model: 'chatgpt',
          browser: 'firefox',
          captureMethod: 'csp-bypass-observer'
        }
      };

      const result = await this.browserAPI.runtime.sendMessage({
        type: 'LOG_INTERACTION',
        data: payload
      });

      console.log('✅ Successfully logged interaction via CSP bypass');

    } catch (error) {
      console.error('❌ Failed to log interaction:', error);
    }
  }
}

// Initialize only on ChatGPT domains
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new CSPBypassLogger();
}