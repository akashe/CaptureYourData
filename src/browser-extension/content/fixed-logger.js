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
    // Check every 5 seconds
    setInterval(() => {
      this.checkForNewConversation();
    }, 5000);
    
    console.log('⏱️ Periodic check every 5 seconds');
  }

  checkForNewConversation() {
    try {
      console.log('🔍 Checking for conversation...');
      
      // Look for message elements
      const messageElements = document.querySelectorAll([
        '[data-message-author-role]',
        '[data-testid*="conversation"]'
      ].join(','));

      console.log(`📊 Found ${messageElements.length} message elements`);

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
        const role = element.getAttribute ? element.getAttribute('data-message-author-role') : null;
        const content = this.extractTextContent(element);
        
        console.log(`Message ${index + 1}:`, {
          role: role,
          contentLength: content ? content.length : 0,
          contentPreview: content ? content.substring(0, 100) + '...' : 'No content'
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
      
      return text;
    } catch (error) {
      console.error('❌ Error extracting text:', error);
      return '';
    }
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

    // Strategy 1: Look for explicit user/assistant pairs
    for (let i = 0; i < validMessages.length - 1; i++) {
      const current = validMessages[i];
      const next = validMessages[i + 1];

      if (current.role === 'user' && next.role === 'assistant') {
        console.log('🎉 Found explicit user-assistant pair!');
        console.log(`  User: "${current.content.substring(0, 100)}..."`);
        console.log(`  Assistant: "${next.content.substring(0, 100)}..."`);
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
      console.log(`  User: "${lastUser.content.substring(0, 100)}..."`);
      console.log(`  Assistant: "${lastAssistant.content.substring(0, 100)}..."`);
      this.logConversationPair(lastUser.content, lastAssistant.content);
      return;
    }

    console.log('❓ No clear conversation pairs found');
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
    
    const allElements = document.querySelectorAll('div, p, span');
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

  async logConversationPair(prompt, response) {
    try {
      const pairKey = `${prompt.substring(0, 50)}_${response.substring(0, 50)}`;
      
      if (this.processedPairs.has(pairKey)) {
        console.log('⚠️ Conversation pair already logged, skipping');
        return;
      }

      this.processedPairs.add(pairKey);

      console.log('📝 Logging new conversation pair:', {
        promptLength: prompt.length,
        responseLength: response.length,
        promptPreview: prompt.substring(0, 150) + '...',
        responsePreview: response.substring(0, 150) + '...'
      });

      const payload = {
        prompt: prompt,
        response: response,
        context: {
          url: window.location.href,
          timestamp: new Date().toISOString(),
          browser: 'firefox',
          method: 'fixed-logger'
        },
        metadata: {
          model: 'chatgpt',
          browser: 'firefox',
          captureMethod: 'dom-scanning'
        }
      };

      console.log('📡 Sending to background script:', payload);

      const result = await this.browserAPI.runtime.sendMessage({
        type: 'LOG_INTERACTION',
        data: payload
      });

      console.log('✅ Background script response:', result);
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