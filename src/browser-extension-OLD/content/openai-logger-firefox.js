class OpenAILoggerFirefox {
  constructor() {
    this.conversationHistory = [];
    this.currentSessionId = null;
    this.observer = null;
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.init();
  }

  async init() {
    console.log('Firefox OpenAI Logger initialized');
    
    try {
      const sessionResponse = await this.browserAPI.runtime.sendMessage({
        type: 'GET_SESSION_ID'
      });
      this.currentSessionId = sessionResponse?.sessionId;
    } catch (error) {
      console.error('Error getting session ID:', error);
    }

    this.injectScript();
    this.setupDOMObserver();
    this.interceptNetworkRequests();
  }

  injectScript() {
    const script = document.createElement('script');
    script.src = this.browserAPI.runtime.getURL('injected-firefox.js');
    script.onload = function() {
      this.remove();
    };
    (document.head || document.documentElement).appendChild(script);
  }

  setupDOMObserver() {
    // Use a less aggressive observer to avoid interfering with ChatGPT UI
    this.observer = new MutationObserver((mutations) => {
      // Throttle the processing to avoid performance issues
      clearTimeout(this.processTimeout);
      this.processTimeout = setTimeout(() => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE && !node.dataset.loggerProcessed) {
                node.dataset.loggerProcessed = 'true';
                this.checkForNewMessages(node);
              }
            });
          }
        });
      }, 1000); // Wait 1 second before processing
    });

    // Observe with less aggressive settings
    if (document.body) {
      this.observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    } else {
      // Wait for body to be available
      setTimeout(() => this.setupDOMObserver(), 1000);
    }
  }

  checkForNewMessages(node) {
    try {
      // Use more conservative selectors to avoid breaking ChatGPT UI
      const messageContainers = node.querySelectorAll([
        '[data-message-author-role="user"]',
        '[data-message-author-role="assistant"]',
        '[data-testid*="conversation-turn"]'
      ].join(','));

      messageContainers.forEach(container => {
        if (!container.dataset.loggedFirefox) {
          this.processMessage(container);
          container.dataset.loggedFirefox = 'true';
        }
      });

      // Fallback: look for message-like content but be more selective
      if (messageContainers.length === 0) {
        const potentialMessages = node.querySelectorAll('div[class*="group"]');
        potentialMessages.forEach(element => {
          if (this.looksLikeMessage(element) && !element.dataset.loggedFirefox) {
            this.processMessage(element);
            element.dataset.loggedFirefox = 'true';
          }
        });
      }
    } catch (error) {
      console.error('Error checking for messages:', error);
    }
  }

  looksLikeMessage(element) {
    try {
      const text = element.textContent?.trim() || '';
      if (text.length < 20) return false; // Increased threshold to avoid false positives
      
      // Be very conservative to avoid interfering with UI
      const hasMessageIndicators = 
        element.getAttribute('data-message-author-role') ||
        element.closest('[data-message-author-role]') ||
        (text.length > 50 && element.closest('[data-testid*="conversation"]'));
      
      return !!hasMessageIndicators;
    } catch (error) {
      return false;
    }
  }

  processMessage(messageElement) {
    const messageText = this.extractMessageText(messageElement);
    if (!messageText || messageText.length < 5) return;

    const isUserMessage = this.isUserMessage(messageElement, messageText);
    
    if (isUserMessage) {
      this.conversationHistory.push({
        type: 'user',
        content: messageText,
        timestamp: Date.now(),
        element: messageElement
      });
    } else {
      this.conversationHistory.push({
        type: 'assistant',
        content: messageText,
        timestamp: Date.now(),
        element: messageElement
      });
      
      // Log the interaction pair when we get an assistant response
      this.logInteractionPair();
    }
  }

  isUserMessage(element, text) {
    const elementStr = element.outerHTML?.toLowerCase() || '';
    const textStr = text.toLowerCase();
    
    // Look for user indicators
    const userIndicators = [
      'data-message-author-role="user"',
      'user-message',
      textStr.startsWith('you:'),
      elementStr.includes('user')
    ];
    
    const assistantIndicators = [
      'data-message-author-role="assistant"',
      'assistant-message',
      'chatgpt',
      textStr.includes('as an ai'),
      textStr.includes('i\'m chatgpt'),
      elementStr.includes('assistant')
    ];
    
    const hasUserIndicator = userIndicators.some(indicator => 
      elementStr.includes(indicator) || textStr.includes(indicator)
    );
    
    const hasAssistantIndicator = assistantIndicators.some(indicator => 
      elementStr.includes(indicator) || textStr.includes(indicator)
    );
    
    if (hasUserIndicator && !hasAssistantIndicator) return true;
    if (hasAssistantIndicator && !hasUserIndicator) return false;
    
    // Fallback: assume alternating pattern
    const lastMessage = this.conversationHistory[this.conversationHistory.length - 1];
    return lastMessage?.type === 'assistant';
  }

  extractMessageText(element) {
    // Try multiple methods to extract clean text
    let text = '';
    
    // Method 1: Look for specific content containers
    const contentSelectors = [
      '.markdown',
      '[data-message-content]',
      '.message-content',
      '.text-base'
    ];
    
    for (const selector of contentSelectors) {
      const contentEl = element.querySelector(selector);
      if (contentEl) {
        text = contentEl.textContent?.trim() || '';
        if (text) break;
      }
    }
    
    // Method 2: Direct text content
    if (!text) {
      text = element.textContent?.trim() || '';
    }
    
    // Clean up the text
    text = text.replace(/\s+/g, ' ').trim();
    
    return text;
  }

  logInteractionPair() {
    if (this.conversationHistory.length < 2) return;

    const lastUserMessage = [...this.conversationHistory]
      .reverse()
      .find(msg => msg.type === 'user');
    
    const lastAssistantMessage = [...this.conversationHistory]
      .reverse()
      .find(msg => msg.type === 'assistant');

    if (lastUserMessage && lastAssistantMessage && 
        lastAssistantMessage.timestamp > lastUserMessage.timestamp) {
      
      const context = this.buildContext();
      
      this.browserAPI.runtime.sendMessage({
        type: 'LOG_INTERACTION',
        data: {
          prompt: lastUserMessage.content,
          response: lastAssistantMessage.content,
          context: context,
          model: this.detectModel(),
          url: window.location.href,
          tokens: this.estimateTokens(lastUserMessage.content, lastAssistantMessage.content),
          latency: lastAssistantMessage.timestamp - lastUserMessage.timestamp,
          raw: {
            conversation: this.conversationHistory.slice(-10),
            browser: 'firefox'
          }
        }
      }).catch(error => {
        console.error('Error sending message to background:', error);
      });
    }
  }

  buildContext() {
    const recentMessages = this.conversationHistory.slice(-6, -2);
    return {
      previousMessages: recentMessages.map(msg => ({
        role: msg.type,
        content: msg.content.substring(0, 1000)
      })),
      conversationLength: this.conversationHistory.length,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      browser: 'firefox'
    };
  }

  detectModel() {
    const pageText = document.body.textContent.toLowerCase();
    if (pageText.includes('gpt-4')) return 'gpt-4';
    if (pageText.includes('gpt-3.5')) return 'gpt-3.5-turbo';
    if (pageText.includes('claude')) return 'claude';
    return 'unknown';
  }

  estimateTokens(prompt, response) {
    const roughTokenEstimate = (text) => Math.ceil(text.length / 4);
    return {
      input: roughTokenEstimate(prompt),
      output: roughTokenEstimate(response)
    };
  }

  interceptNetworkRequests() {
    window.addEventListener('message', (event) => {
      if (event.source !== window) return;
      
      if (event.data.type === 'OPENAI_REQUEST_CAPTURED_FIREFOX') {
        this.handleNetworkRequest(event.data.request);
      }
    });
  }

  handleNetworkRequest(requestData) {
    console.log('Firefox captured network request:', requestData);
  }
}

// Initialize for Firefox
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new OpenAILoggerFirefox();
}