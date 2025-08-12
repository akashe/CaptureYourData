// FORCE RELOAD VERSION - Updated timestamp: 2025-08-12T10:05:00.000Z
// This is a completely new file to force browser cache refresh

console.log('🚀 FORCE RELOAD LOGGER STARTING - Version 2.0');

class ForceReloadLogger {
  constructor() {
    this.processedPairs = new Set();
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.init();
  }

  async init() {
    console.log('🔧 Force Reload Logger starting...');
    
    // Get session ID
    const response = await this.browserAPI.runtime.sendMessage({ type: 'GET_SESSION_ID' });
    console.log('✅ Force Reload Logger session ID:', response?.sessionId);
    
    this.setupEventInterception();
    this.setupPeriodicCheck();
    
    console.log('🎯 Force Reload Logger monitoring started - NEW VERSION');
  }

  setupEventInterception() {
    // Intercept Enter key presses
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        console.log('📝 Enter key detected, waiting for response...');
        setTimeout(() => {
          this.checkForNewConversation();
        }, 2000);
      }
    });
    
    console.log('⌨️ Event interception setup - FORCE RELOAD VERSION');
  }

  setupPeriodicCheck() {
    // Check every 30 seconds 
    this.checkInterval = setInterval(() => {
      this.checkForNewConversation();
    }, 30000);
    
    console.log('⏱️ Periodic check every 30 seconds - FORCE RELOAD VERSION');
  }

  checkForNewConversation() {
    try {
      console.log('🔍 FORCE RELOAD: Checking for conversation...');
      
      // Look for message elements using updated selectors
      const messageElements = document.querySelectorAll([
        '[data-message-author-role]',
        '[data-testid*="conversation"]', 
        '[data-testid="conversation-turn"]',
        '.group.w-full',
        '[class*="group"][class*="text-token"]'
      ].join(','));

      console.log(`📊 FORCE RELOAD: Found ${messageElements.length} message elements`);

      if (messageElements.length > 0) {
        this.processMessageElements(Array.from(messageElements));
      } else {
        // Fallback: scan for conversation patterns
        this.scanForMessages();
      }

    } catch (error) {
      console.error('❌ FORCE RELOAD: Error in checkForNewConversation:', error);
    }
  }

  processMessageElements(elements) {
    console.log('🔄 FORCE RELOAD: Processing message elements');
    const messages = [];
    
    elements.forEach((element, index) => {
      try {
        let role = element.getAttribute ? element.getAttribute('data-message-author-role') : null;
        
        // Enhanced role detection
        if (!role) {
          const textContent = element.textContent || '';
          const htmlContent = element.innerHTML || '';
          
          if (textContent.includes('You said:') || htmlContent.includes('You said:')) {
            role = 'user';
          } else if (textContent.includes('ChatGPT said:') || htmlContent.includes('ChatGPT said:')) {
            role = 'assistant';
          } else if (element.closest('[data-message-author-role]')) {
            role = element.closest('[data-message-author-role]').getAttribute('data-message-author-role');
          }
        }
        
        const content = this.extractTextContent(element);
        
        console.log(`FORCE RELOAD Message ${index + 1}:`, {
          role: role,
          contentLength: content ? content.length : 0,
          contentPreview: content ? content.substring(0, 100) + '...' : 'No content',
          isSystem: content ? this.isSystemMessage(content) : false
        });
        
        // Filter out system messages and short content
        if (content && content.length > 10 && !this.isSystemMessage(content)) {
          messages.push({
            role: role || 'unknown',
            content: content,
            element: element
          });
        }
      } catch (error) {
        console.error(`❌ FORCE RELOAD: Error processing element ${index}:`, error);
      }
    });

    console.log(`💬 FORCE RELOAD: Extracted ${messages.length} valid messages`);

    if (messages.length >= 2) {
      this.findConversationPairs(messages);
    }
  }

  extractTextContent(element) {
    try {
      if (!element) return '';
      
      let text = '';
      
      if (element.textContent) {
        text = element.textContent.trim();
      } else if (element.innerText) {
        text = element.innerText.trim();
      } else if (element.innerHTML) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = element.innerHTML;
        text = tempDiv.textContent || tempDiv.innerText || '';
        text = text.trim();
      }
      
      return text;
    } catch (error) {
      console.error('❌ FORCE RELOAD: Error extracting text:', error);
      return '';
    }
  }

  isSystemMessage(text) {
    const systemPatterns = [
      'Temporary Chat',
      "This chat won't appear in history",
      "won't appear in history", 
      "use or update ChatGPT's memory",
      "train our models",
      "For safety purposes",
      "we may keep a copy",
      "up to 30 days",
      'window.__oai_logHTML',
      'window.__oai_SSR_HTML', 
      'requestAnimationFrame',
      '__oai_logTTI',
      'Date.now()'
    ];
    
    return systemPatterns.some(pattern => text.includes(pattern));
  }

  scanForMessages() {
    console.log('🔍 FORCE RELOAD: Scanning DOM for message patterns...');
    
    const allElements = document.querySelectorAll([
      'div[class*="group"]',
      'div[class*="text-"]',
      'div[class*="markdown"]', 
      'div[data-message-id]',
      '.prose',
      '[class*="conversation"]'
    ].join(', '));
    
    const potentialMessages = [];
    
    allElements.forEach(element => {
      const text = this.extractTextContent(element);
      if (text && text.length > 20 && text.length < 2000 && !this.isSystemMessage(text)) {
        if (this.looksLikeMessage(text)) {
          potentialMessages.push({
            element: element,
            content: text,
            text: text
          });
        }
      }
    });
    
    console.log(`🔎 FORCE RELOAD: Found ${potentialMessages.length} potential messages by pattern`);
    
    if (potentialMessages.length >= 2) {
      const last2 = potentialMessages.slice(-2);
      console.log('🎯 FORCE RELOAD: Using last two potential messages');
      
      if (last2[0] && last2[1] && last2[0].content !== last2[1].content) {
        this.logConversationPair(last2[0].content, last2[1].content);
      }
    }
  }

  findConversationPairs(messages) {
    console.log('🔎 FORCE RELOAD: Looking for conversation pairs...');
    
    const validMessages = messages.filter(msg => 
      msg.role === 'user' || msg.role === 'assistant'
    );
    
    console.log(`🔍 FORCE RELOAD: Valid messages with roles: ${validMessages.length}`);
    validMessages.forEach((msg, i) => {
      console.log(`  ${i+1}. ${msg.role}: "${msg.content.substring(0, 50)}..."`);
    });

    // FORCE conversation-based logging
    const conversationId = this.extractConversationId();
    console.log('🆔 FORCE RELOAD: Conversation ID:', conversationId);
    
    if (conversationId && validMessages.length > 0) {
      console.log('📜 FORCE RELOAD: Using conversation-based storage');
      this.logEntireConversation(conversationId, validMessages);
      return;
    }

    // Fallback to pair logging
    for (let i = 0; i < validMessages.length - 1; i++) {
      const current = validMessages[i];
      const next = validMessages[i + 1];

      if (current.role === 'user' && next.role === 'assistant') {
        console.log('🎉 FORCE RELOAD: Found user-assistant pair!');
        this.logConversationPair(current.content, next.content);
        return;
      }
    }
    
    console.log('❓ FORCE RELOAD: No conversation pairs found');
  }

  extractConversationId() {
    const url = window.location.href;
    console.log('🔗 FORCE RELOAD: Current URL:', url);
    
    const match = url.match(/https?:\/\/chatgpt\.com\/c\/([a-f0-9-]+)/i);
    const conversationId = match ? match[1] : null;
    
    console.log('🆔 FORCE RELOAD: Extracted conversation ID:', conversationId);
    return conversationId;
  }

  async logEntireConversation(conversationId, messages) {
    console.log('💬 FORCE RELOAD: Logging entire conversation to NEW API');
    
    for (const message of messages) {
      try {
        console.log(`📤 FORCE RELOAD: Sending ${message.role} message`);
        
        const messageData = {
          conversationId: conversationId,
          source: 'openai-ui',
          role: message.role,
          content: message.content,
          messageMetadata: {
            timestamp: new Date().toISOString()
          },
          conversationMetadata: {
            url: window.location.href,
            model: 'chatgpt',
            browser: 'firefox',
            captureMethod: 'force-reload-logger',
            version: '2.0'
          }
        };
        
        this.browserAPI.runtime.sendMessage({
          type: 'LOG_CONVERSATION',
          data: messageData
        });
        
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error('❌ FORCE RELOAD: Error logging message:', error);
      }
    }
    
    console.log('✅ FORCE RELOAD: Entire conversation logged successfully!');
  }

  async logConversationPair(prompt, response) {
    console.log('📝 FORCE RELOAD: Logging conversation pair (FALLBACK)');
    
    // FORCE use new API even for pairs
    const conversationId = this.extractConversationId() || 'fallback-' + Date.now();
    
    const messageData1 = {
      conversationId: conversationId,
      source: 'openai-ui',
      role: 'user',
      content: prompt,
      messageMetadata: { timestamp: new Date().toISOString() },
      conversationMetadata: {
        url: window.location.href,
        model: 'chatgpt',
        browser: 'firefox',
        captureMethod: 'force-reload-fallback'
      }
    };
    
    const messageData2 = {
      conversationId: conversationId,
      source: 'openai-ui',
      role: 'assistant', 
      content: response,
      messageMetadata: { timestamp: new Date().toISOString() },
      conversationMetadata: {
        url: window.location.href,
        model: 'chatgpt',
        browser: 'firefox',
        captureMethod: 'force-reload-fallback'
      }
    };
    
    console.log('📡 FORCE RELOAD: Sending to NEW conversation API');
    
    this.browserAPI.runtime.sendMessage({
      type: 'LOG_CONVERSATION',
      data: messageData1
    });
    
    setTimeout(() => {
      this.browserAPI.runtime.sendMessage({
        type: 'LOG_CONVERSATION',
        data: messageData2
      });
    }, 200);
  }

  looksLikeMessage(text) {
    return (
      text.length > 5 &&
      text.length < 5000 &&
      (text.includes('?') ||
       text.includes('!') ||
       text.match(/\b(I|you|the|a|an|is|are|can|will|would|should)\b/i)) &&
      !this.isSystemMessage(text)
    );
  }
}

// Initialize only on ChatGPT domains
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  console.log('🚀 FORCE RELOAD: Initializing new logger');
  new ForceReloadLogger();
}