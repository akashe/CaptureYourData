// Fixed logger with better error handling and debugging
class FixedLogger {
  constructor() {
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.sessionId = null;
    this.processedPairs = new Set();
    console.log('🔧 Fixed Logger starting...');
    this.init();
  }

  async init() {
    try {
      const sessionResponse = await this.browserAPI.runtime.sendMessage({
        type: 'GET_SESSION_ID'
      });
      this.sessionId = sessionResponse?.sessionId;
      console.log('✅ Fixed Logger session ID:', this.sessionId);
    } catch (error) {
      console.error('❌ Error getting session ID:', error);
    }

    this.setupEventInterception();
    this.setupPeriodicCheck();
    
    console.log('🚀 Fixed Logger monitoring started');
  }

  setupEventInterception() {
    // Detect message sending
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        const activeElement = document.activeElement;
        if (activeElement && activeElement.textContent) {
          console.log('📝 Enter key detected, waiting for response...');
          setTimeout(() => this.checkForNewConversation(), 3000);
        }
      }
    }, true);

    console.log('⌨️ Event interception setup');
  }

  setupPeriodicCheck() {
    // Check every 30 seconds (reduced from 5 seconds to minimize console spam)
    this.checkInterval = setInterval(() => {
      this.checkForNewConversation();
    }, 30000);
    
    console.log('⏱️ Periodic check every 30 seconds');
  }

  checkForNewConversation() {
    try {
      // Reduced verbosity - only log when messages are found
      
      // Look for message elements using updated ChatGPT selectors
      const messageElements = document.querySelectorAll([
        '[data-message-author-role]',
        '[data-testid*="conversation"]',
        '[data-testid="conversation-turn"]',
        '.group.w-full',
        '[class*="group"][class*="text-token"]'
      ].join(','));

      if (messageElements.length > 0) {
        console.log(`🔍 Checking for conversation... Found ${messageElements.length} message elements`);
      }

      if (messageElements.length > 0) {
        this.processMessageElements(Array.from(messageElements));
      } else {
        // Fallback: scan for conversation patterns
        this.scanForMessages();
      }

    } catch (error) {
      console.error('❌ Error checking conversation:', error);
    }
  }

  processMessageElements(elements) {
    const messages = [];
    
    elements.forEach((element, index) => {
      try {
        let role = element.getAttribute ? element.getAttribute('data-message-author-role') : null;
        
        // Improved role detection for current ChatGPT structure
        if (!role) {
          // Look for role indicators in text content or nearby elements
          const textContent = element.textContent || '';
          const htmlContent = element.innerHTML || '';
          
          // Check for "You said:" or similar patterns
          if (textContent.includes('You said:') || htmlContent.includes('You said:')) {
            role = 'user';
          }
          // Check for "ChatGPT said:" or similar patterns
          else if (textContent.includes('ChatGPT said:') || htmlContent.includes('ChatGPT said:')) {
            role = 'assistant';
          }
          // Check parent/child elements for role attributes
          else if (element.closest('[data-message-author-role]')) {
            role = element.closest('[data-message-author-role]').getAttribute('data-message-author-role');
          }
          // Look for specific class patterns that indicate user vs assistant
          else if (element.classList.contains('user') || element.querySelector('.user')) {
            role = 'user';
          }
          else if (element.classList.contains('assistant') || element.querySelector('.assistant')) {
            role = 'assistant';
          }
        }
        
        const content = this.extractTextContent(element);
        
        console.log(`Message ${index + 1}:`, {
          role: role,
          contentLength: content ? content.length : 0,
          contentPreview: content ? content.substring(0, 100) + '...' : 'No content',
          elementClasses: element.className,
          textIncludes: {
            youSaid: content ? content.includes('You said:') : false,
            chatGPTSaid: content ? content.includes('ChatGPT said:') : false
          }
        });
        
        if (content && content.length > 10) {
          messages.push({
            role: role || 'unknown',
            content: content,
            element: element
          });
        }
      } catch (error) {
        console.error(`❌ Error processing element ${index}:`, error);
      }
    });

    console.log(`💬 Extracted ${messages.length} valid messages`);

    if (messages.length >= 2) {
      this.findConversationPairs(messages);
    }
  }

  extractTextContent(element) {
    try {
      if (!element) return '';
      
      // Try multiple methods to get text
      let text = '';
      
      if (element.textContent) {
        text = element.textContent.trim();
      } else if (element.innerText) {
        text = element.innerText.trim();
      } else if (element.innerHTML) {
        // Strip HTML tags
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = element.innerHTML;
        text = tempDiv.textContent || tempDiv.innerText || '';
        text = text.trim();
      }
      
      // Filter out privacy notices and system messages
      if (text && this.isSystemMessage(text)) {
        return '';
      }
      
      return text;
    } catch (error) {
      console.error('❌ Error extracting text:', error);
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
      "up to 30 days"
    ];
    
    return systemPatterns.some(pattern => text.includes(pattern));
  }

  findConversationPairs(messages) {
    console.log('🔎 Looking for conversation pairs...');
    
    // Filter to only messages with actual content and roles
    const validMessages = messages.filter(msg => 
      msg.role === 'user' || msg.role === 'assistant'
    );
    
    console.log(`🔍 Valid messages with roles: ${validMessages.length}`);
    validMessages.forEach((msg, i) => {
      console.log(`  ${i+1}. ${msg.role}: "${msg.content.substring(0, 50)}..."`);
    });

    // NEW STRATEGY: Try to log entire conversation first
    const conversationId = this.extractConversationId();
    if (conversationId && validMessages.length > 2) {
      console.log('📜 Processing entire conversation with', validMessages.length, 'messages');
      this.logEntireConversation(conversationId, validMessages);
      return;
    }

    // FALLBACK: Strategy 1: Look for explicit user/assistant pairs
    for (let i = 0; i < validMessages.length - 1; i++) {
      const current = validMessages[i];
      const next = validMessages[i + 1];

      if (current.role === 'user' && next.role === 'assistant') {
        console.log('🎉 Found explicit user-assistant pair!');
        console.log(`  User (prompt): "${current.content.substring(0, 100)}..."`);
        console.log(`  Assistant (response): "${next.content.substring(0, 100)}..."`);
        // FIXED: Ensure user content goes to prompt, assistant content goes to response
        this.logConversationPair(current.content, next.content);
        return;
      }
    }

    // Strategy 2: Find the most recent user-assistant pair
    let lastUser = null;
    let lastAssistant = null;
    
    // Go through messages in reverse to find the most recent pair
    for (let i = validMessages.length - 1; i >= 0; i--) {
      const msg = validMessages[i];
      if (msg.role === 'assistant' && !lastAssistant) {
        lastAssistant = msg;
      } else if (msg.role === 'user' && !lastUser && lastAssistant) {
        lastUser = msg;
        break;
      }
    }

    if (lastUser && lastAssistant) {
      console.log('🎉 Found recent user-assistant pair!');
      console.log(`  User (prompt): "${lastUser.content.substring(0, 100)}..."`);
      console.log(`  Assistant (response): "${lastAssistant.content.substring(0, 100)}..."`);
      // FIXED: Ensure user content goes to prompt, assistant content goes to response
      this.logConversationPair(lastUser.content, lastAssistant.content);
      return;
    }

    console.log('❓ No clear conversation pairs found');
  }

  async logEntireConversation(conversationId, messages) {
    console.log('💬 Logging entire conversation to new conversation-based storage');
    
    // Process all messages in conversation order
    for (const message of messages) {
      try {
        console.log(`📤 Logging ${message.role} message: "${message.content.substring(0, 50)}..."`);
        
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
            captureMethod: 'dom-scanning'
          }
        };
        
        chrome.runtime.sendMessage({
          type: 'LOG_CONVERSATION',
          data: messageData
        });
        
        // Small delay to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error('❌ Error logging message:', error);
      }
    }
    
    console.log('✅ Entire conversation logged successfully!');
  }

  looksLikeUserMessage(text) {
    return (
      text.length < 500 && (
        text.includes('?') ||
        text.match(/\b(what|how|why|when|where|can you|please|help me|tell me|explain)\b/i)
      )
    );
  }

  looksLikeAssistantMessage(text) {
    return (
      text.length > 100 && (
        text.includes('I can') ||
        text.includes('I am') ||
        text.includes('As an AI') ||
        text.includes('I\'d be happy') ||
        text.includes('Here are') ||
        text.includes('Let me') ||
        text.includes('I understand') ||
        text.includes('I\'ll help')
      )
    );
  }

  scanForMessages() {
    console.log('🔍 Scanning DOM for message patterns...');
    
    // Use more targeted selectors for current ChatGPT structure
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
      if (text && text.length > 20 && text.length < 2000) {
        if (this.looksLikeMessage(text)) {
          potentialMessages.push({
            element: element,
            content: text,
            isUser: this.looksLikeUserMessage(text),
            isAssistant: this.looksLikeAssistantMessage(text)
          });
        }
      }
    });

    console.log(`🔎 Found ${potentialMessages.length} potential messages by pattern`);

    if (potentialMessages.length >= 2) {
      // Try to find user-assistant pairs
      for (let i = 0; i < potentialMessages.length - 1; i++) {
        const current = potentialMessages[i];
        const next = potentialMessages[i + 1];

        if (current.isUser && next.isAssistant) {
          console.log('🎉 Found pattern-based conversation pair!');
          this.logConversationPair(current.content, next.content);
          return;
        }
      }

      // Fallback: use last two messages
      const last2 = potentialMessages.slice(-2);
      if (last2.length === 2) {
        console.log('🎯 Using last two potential messages');
        this.logConversationPair(last2[0].content, last2[1].content);
      }
    }
  }

  looksLikeMessage(text) {
    return (
      text.includes(' ') && // Has multiple words
      (text.includes('?') ||
       text.includes('.') ||
       text.includes('!') ||
       text.match(/\b(I|you|the|a|an|is|are|can|will|would|should)\b/i))
    );
  }

  extractConversationId() {
    // Extract conversation ID from ChatGPT URL
    // Format: https://chatgpt.com/c/[conversation-id]
    const url = window.location.href;
    console.log('🔗 Current URL:', url);
    
    const match = url.match(/https?:\/\/chatgpt\.com\/c\/([a-f0-9-]+)/i);
    const conversationId = match ? match[1] : null;
    
    console.log('🆔 Extracted conversation ID:', conversationId);
    return conversationId;
  }

  async logConversationPair(prompt, response) {
    try {
      // Validate parameters to ensure correct mapping
      if (!prompt || !response) {
        console.error('❌ Invalid prompt/response pair:', { prompt: !!prompt, response: !!response });
        return;
      }

      const pairKey = `${prompt.substring(0, 50)}_${response.substring(0, 50)}`;
      
      if (this.processedPairs.has(pairKey)) {
        console.log('⚠️ Conversation pair already logged, skipping');
        return;
      }

      this.processedPairs.add(pairKey);

      const conversationId = this.extractConversationId();
      
      console.log('📝 Logging new conversation pair:', {
        conversationId: conversationId,
        promptLength: prompt.length,
        responseLength: response.length,
        promptPreview: 'PROMPT: ' + prompt.substring(0, 150) + '...',
        responsePreview: 'RESPONSE: ' + response.substring(0, 150) + '...'
      });

      if (conversationId) {
        // Use conversation-based storage
        const conversationData = {
          conversationId: conversationId,
          source: 'openai-ui',
          userMessage: {
            role: 'user',
            content: prompt,
            timestamp: new Date().toISOString()
          },
          assistantMessage: {
            role: 'assistant', 
            content: response,
            timestamp: new Date().toISOString()
          },
          metadata: {
            url: window.location.href,
            model: 'chatgpt',
            browser: 'firefox',
            captureMethod: 'dom-scanning'
          }
        };
        
        console.log('📡 Sending conversation data to background script:', conversationData);
        chrome.runtime.sendMessage({
          type: 'LOG_CONVERSATION',
          data: conversationData
        });
      } else {
        // Even without conversation ID, try to use conversation-based storage with URL as fallback ID
        const fallbackConversationId = 'temp-' + Date.now();
        const conversationData = {
          conversationId: fallbackConversationId,
          source: 'openai-ui',
          userMessage: {
            role: 'user',
            content: prompt,
            timestamp: new Date().toISOString()
          },
          assistantMessage: {
            role: 'assistant', 
            content: response,
            timestamp: new Date().toISOString()
          },
          metadata: {
            url: window.location.href,
            model: 'chatgpt',
            browser: 'firefox',
            captureMethod: 'dom-scanning',
            isTemporary: true
          }
        };
        
        console.log('📡 Sending temporary conversation data to background script:', conversationData);
        chrome.runtime.sendMessage({
          type: 'LOG_CONVERSATION',
          data: conversationData
        });
      }
      
      
      console.log('✅ Conversation pair logged successfully!');

    } catch (error) {
      console.error('❌ Failed to log conversation pair:', error);
    }
  }
}

// Initialize only on ChatGPT domains
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new FixedLogger();
}