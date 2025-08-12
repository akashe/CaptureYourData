// FORCE RELOAD VERSION - Updated timestamp: 2025-08-12T10:05:00.000Z
// This is a completely new file to force browser cache refresh

console.log('🚀 FORCE RELOAD LOGGER STARTING - Version 2.0-FRESH-1754993519607');

class ForceReloadLogger {
  constructor() {
    this.processedPairs = new Set();
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.processedMessages = new Set();
    this.storageKey = 'captureYourData_processedMessages';
    this.init();
  }

  async init() {
    console.log('🔧 Force Reload Logger starting...');
    
    // Load previously processed messages
    await this.loadProcessedMessages();
    
    // Get session ID
    const response = await this.browserAPI.runtime.sendMessage({ type: 'GET_SESSION_ID' });
    console.log('✅ Force Reload Logger session ID:', response?.sessionId);
    
    this.setupEventInterception();
    this.setupPeriodicCheck();
    
    console.log('🎯 Force Reload Logger monitoring started - NEW VERSION');
  }

  async loadProcessedMessages() {
    try {
      const currentConversationId = this.extractConversationId();
      const storageKeyForConversation = `${this.storageKey}_${currentConversationId}`;
      
      const stored = localStorage.getItem(storageKeyForConversation);
      if (stored) {
        const messageIds = JSON.parse(stored);
        this.processedMessages = new Set(messageIds);
        console.log(`📚 DEDUP: Loaded ${this.processedMessages.size} previously processed messages for conversation ${currentConversationId}`);
      } else {
        console.log('📚 DEDUP: No previously processed messages found, starting fresh');
        this.processedMessages = new Set();
      }
    } catch (error) {
      console.error('❌ DEDUP: Error loading processed messages:', error);
      this.processedMessages = new Set();
    }
  }

  saveProcessedMessages() {
    try {
      const currentConversationId = this.extractConversationId();
      const storageKeyForConversation = `${this.storageKey}_${currentConversationId}`;
      
      const messageIds = Array.from(this.processedMessages);
      localStorage.setItem(storageKeyForConversation, JSON.stringify(messageIds));
      console.log(`💾 DEDUP: Saved ${messageIds.length} processed message IDs for conversation ${currentConversationId}`);
    } catch (error) {
      console.error('❌ DEDUP: Error saving processed messages:', error);
    }
  }

  createMessageId(role, content) {
    // Create a unique but deterministic ID for each message
    // Handle Unicode characters safely
    try {
      const safeContent = content.substring(0, 100);
      // Use a simple hash instead of btoa to avoid Unicode issues
      let hash = 0;
      for (let i = 0; i < safeContent.length; i++) {
        const char = safeContent.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      const contentHash = Math.abs(hash).toString(36).substring(0, 10);
      return `${role}_${contentHash}_${content.length}`;
    } catch (error) {
      console.error('❌ DEDUP: Error creating message ID:', error);
      // Fallback: use timestamp and role
      return `${role}_${Date.now()}_${content.length}`;
    }
  }

  isMessageProcessed(role, content) {
    const messageId = this.createMessageId(role, content);
    return this.processedMessages.has(messageId);
    
    // REMOVED: Progressive check across conversations - this was too aggressive
    // Progressive detection should only happen within the same message collection,
    // not across different conversations or sessions
  }

  markMessageProcessed(role, content) {
    const messageId = this.createMessageId(role, content);
    this.processedMessages.add(messageId);
    this.saveProcessedMessages();
  }

  calculateSimilarity(str1, str2) {
    // Simple similarity calculation based on common starting text
    const minLength = Math.min(str1.length, str2.length);
    let commonChars = 0;
    
    for (let i = 0; i < minLength; i++) {
      if (str1[i] === str2[i]) {
        commonChars++;
      } else {
        break; // Stop at first difference
      }
    }
    
    return commonChars / Math.max(str1.length, str2.length);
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
    // Check every 5 seconds for faster response to new messages
    this.checkInterval = setInterval(() => {
      this.checkForNewConversation();
    }, 5000);
    
    console.log('⏱️ Periodic check every 5 seconds - FORCE RELOAD VERSION');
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
        
        // Filter out system messages, short content, and duplicates
        if (content && content.length > 10 && !this.isSystemMessage(content)) {
          // Remove "You said:" and "ChatGPT said:" prefixes for cleaner content
          let cleanContent = content;
          if (cleanContent.startsWith('You said:')) {
            cleanContent = cleanContent.replace('You said:', '').trim();
          } else if (cleanContent.startsWith('ChatGPT said:')) {
            cleanContent = cleanContent.replace('ChatGPT said:', '').trim();
          }
          
          // Skip if we already have this exact content OR if it's a shorter version of existing content
          const isDuplicate = messages.some(msg => {
            // Exact duplicate
            if (msg.content === cleanContent) return true;
            
            // Progressive response: same role, similar beginning, but different lengths
            if (msg.role === role && msg.content.length > 50 && cleanContent.length > 50) {
              const shorter = msg.content.length < cleanContent.length ? msg.content : cleanContent;
              const longer = msg.content.length >= cleanContent.length ? msg.content : cleanContent;
              
              // Check if it's truly a progressive response (similar content, reasonable length difference)
              const similarity = this.calculateSimilarity(shorter, longer);
              const lengthDifference = longer.length - shorter.length;
              
              // Progressive response criteria:
              // 1. High similarity (>80%)
              // 2. Reasonable length difference (not too different)
              // 3. Longer text starts with shorter text
              if (similarity > 0.8 && lengthDifference < 200 && longer.startsWith(shorter.substring(0, Math.min(50, shorter.length)))) {
                console.log(`📝 PROGRESSIVE: Detected progressive response, ${shorter.length} -> ${longer.length} chars (similarity: ${(similarity*100).toFixed(1)}%)`);
                
                // Replace the shorter version with the longer one
                if (msg.content.length < cleanContent.length) {
                  console.log(`🔄 PROGRESSIVE: Replacing shorter response with longer version`);
                  msg.content = cleanContent;
                  msg.element = element;
                }
                return true; // Don't add as duplicate
              }
            }
            
            return false;
          });
          
          if (!isDuplicate && cleanContent.length > 5) {
            messages.push({
              role: role || 'unknown',
              content: cleanContent,
              element: element
            });
          }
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
    console.log('💬 FORCE RELOAD: Processing conversation messages for NEW API');
    
    // Filter out already processed messages
    const newMessages = messages.filter(message => {
      const isAlreadyProcessed = this.isMessageProcessed(message.role, message.content);
      if (isAlreadyProcessed) {
        console.log(`⏭️ DEDUP: Skipping already processed ${message.role} message: "${message.content.substring(0, 50)}..."`);
      }
      return !isAlreadyProcessed;
    });
    
    console.log(`🔍 DEDUP: Found ${newMessages.length} NEW messages out of ${messages.length} total messages`);
    
    if (newMessages.length === 0) {
      console.log('✅ DEDUP: No new messages to log');
      return;
    }
    
    // Process only NEW messages
    for (const message of newMessages) {
      try {
        console.log(`📤 FORCE RELOAD: Sending NEW ${message.role} message: "${message.content.substring(0, 50)}..."`);
        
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
        
        const response = await this.browserAPI.runtime.sendMessage({
          type: 'LOG_CONVERSATION',
          data: messageData
        });
        
        console.log('📨 FORCE RELOAD: Message response:', response);
        
        // Mark as processed ONLY if successfully logged
        if (response && response.success !== false) {
          this.markMessageProcessed(message.role, message.content);
          console.log(`✅ DEDUP: Marked ${message.role} message as processed`);
        }
        
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error('❌ FORCE RELOAD: Error logging message:', error);
      }
    }
    
    console.log(`✅ FORCE RELOAD: ${newMessages.length} NEW messages logged successfully!`);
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