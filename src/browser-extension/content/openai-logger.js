class OpenAILogger {
  constructor() {
    this.conversationHistory = [];
    this.currentSessionId = null;
    this.observer = null;
    this.init();
  }

  async init() {
    console.log('OpenAI Logger initialized');
    
    const sessionResponse = await chrome.runtime.sendMessage({
      type: 'GET_SESSION_ID'
    });
    this.currentSessionId = sessionResponse?.sessionId;

    this.injectScript();
    this.setupDOMObserver();
    this.interceptNetworkRequests();
  }

  injectScript() {
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('injected.js');
    script.onload = function() {
      this.remove();
    };
    (document.head || document.documentElement).appendChild(script);
  }

  setupDOMObserver() {
    this.observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              this.checkForNewMessages(node);
            }
          });
        }
      });
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  checkForNewMessages(node) {
    const messageContainers = node.querySelectorAll([
      '[data-message-author-role="user"]',
      '[data-message-author-role="assistant"]',
      '.message',
      '[class*="message"]'
    ].join(','));

    messageContainers.forEach(container => {
      if (!container.dataset.logged) {
        this.processMessage(container);
        container.dataset.logged = 'true';
      }
    });
  }

  processMessage(messageElement) {
    const isUserMessage = messageElement.querySelector('[data-message-author-role="user"]') || 
                         messageElement.getAttribute('data-message-author-role') === 'user';
    
    const messageText = this.extractMessageText(messageElement);
    
    if (messageText) {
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
        
        this.logInteractionPair();
      }
    }
  }

  extractMessageText(element) {
    const textContent = element.textContent || element.innerText || '';
    return textContent.trim();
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
      
      chrome.runtime.sendMessage({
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
            conversation: this.conversationHistory.slice(-10) // Last 10 messages
          }
        }
      });
    }
  }

  buildContext() {
    const recentMessages = this.conversationHistory.slice(-6, -2); // Context from previous messages
    return {
      previousMessages: recentMessages.map(msg => ({
        role: msg.type,
        content: msg.content.substring(0, 1000) // Limit context size
      })),
      conversationLength: this.conversationHistory.length,
      url: window.location.href,
      timestamp: new Date().toISOString()
    };
  }

  detectModel() {
    const pageText = document.body.textContent.toLowerCase();
    if (pageText.includes('gpt-4')) return 'gpt-4';
    if (pageText.includes('gpt-3.5')) return 'gpt-3.5-turbo';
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
      
      if (event.data.type === 'OPENAI_REQUEST_CAPTURED') {
        this.handleNetworkRequest(event.data.request);
      }
    });
  }

  handleNetworkRequest(requestData) {
    console.log('Captured network request:', requestData);
  }
}

if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new OpenAILogger();
}