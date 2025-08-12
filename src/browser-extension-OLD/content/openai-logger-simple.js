// Simplified Firefox logger that doesn't interfere with ChatGPT UI
class SimpleOpenAILogger {
  constructor() {
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.lastProcessedTime = 0;
    this.sessionId = null;
    this.init();
  }

  async init() {
    console.log('Simple Firefox OpenAI Logger initialized');
    
    try {
      const sessionResponse = await this.browserAPI.runtime.sendMessage({
        type: 'GET_SESSION_ID'
      });
      this.sessionId = sessionResponse?.sessionId;
    } catch (error) {
      console.error('Error getting session ID:', error);
    }

    // Use periodic checking instead of DOM observation
    setInterval(() => this.checkForNewConversations(), 5000);
  }

  checkForNewConversations() {
    try {
      // Look for conversation elements in a non-intrusive way
      const conversations = document.querySelectorAll('[data-testid*="conversation-turn"]');
      
      if (conversations.length === 0) {
        // Fallback selector
        const messages = document.querySelectorAll('[data-message-author-role]');
        this.processMessages(messages);
      } else {
        this.processConversations(conversations);
      }
    } catch (error) {
      console.error('Error checking conversations:', error);
    }
  }

  processMessages(messages) {
    const messagePairs = [];
    let currentUserMessage = null;

    Array.from(messages).forEach(msg => {
      const role = msg.getAttribute('data-message-author-role');
      const content = this.extractCleanText(msg);
      
      if (role === 'user' && content.length > 10) {
        currentUserMessage = { content, element: msg };
      } else if (role === 'assistant' && content.length > 10 && currentUserMessage) {
        messagePairs.push({
          user: currentUserMessage.content,
          assistant: content,
          timestamp: Date.now()
        });
        currentUserMessage = null;
      }
    });

    // Only log new pairs
    messagePairs.forEach(pair => {
      if (pair.timestamp > this.lastProcessedTime) {
        this.logInteraction(pair);
        this.lastProcessedTime = pair.timestamp;
      }
    });
  }

  processConversations(conversations) {
    // Similar processing but for conversation turns
    conversations.forEach(conv => {
      if (!conv.dataset.simpleLogged) {
        const role = this.detectRole(conv);
        const content = this.extractCleanText(conv);
        
        if (content.length > 10) {
          console.log(`Found ${role} message:`, content.substring(0, 100) + '...');
          conv.dataset.simpleLogged = 'true';
        }
      }
    });
  }

  detectRole(element) {
    const text = element.textContent.toLowerCase();
    if (text.includes('you') && element.querySelector('svg')) return 'user';
    if (text.includes('chatgpt') || text.includes('assistant')) return 'assistant';
    
    // Look at position or other indicators
    const prevSibling = element.previousElementSibling;
    if (prevSibling && prevSibling.dataset.simpleLogged) {
      const prevRole = prevSibling.dataset.role || 'unknown';
      return prevRole === 'user' ? 'assistant' : 'user';
    }
    
    return 'unknown';
  }

  extractCleanText(element) {
    try {
      // Remove script and style elements
      const clone = element.cloneNode(true);
      const scripts = clone.querySelectorAll('script, style');
      scripts.forEach(s => s.remove());
      
      return clone.textContent.trim();
    } catch (error) {
      return element.textContent?.trim() || '';
    }
  }

  async logInteraction(pair) {
    try {
      const payload = {
        sessionId: this.sessionId,
        source: 'openai-ui-firefox-simple',
        interaction: {
          prompt: pair.user,
          response: pair.assistant,
          context: {
            url: window.location.href,
            timestamp: new Date().toISOString(),
            browser: 'firefox'
          },
          metadata: {
            model: this.detectModel(),
            latency: 0,
            browser: 'firefox'
          }
        }
      };

      await this.browserAPI.runtime.sendMessage({
        type: 'LOG_INTERACTION',
        data: payload.interaction
      });

      console.log('Interaction logged successfully');
    } catch (error) {
      console.error('Failed to log interaction:', error);
    }
  }

  detectModel() {
    const pageText = document.body.textContent.toLowerCase();
    if (pageText.includes('gpt-4')) return 'gpt-4';
    if (pageText.includes('gpt-3.5')) return 'gpt-3.5-turbo';
    return 'chatgpt';
  }
}

// Only initialize on ChatGPT domains
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new SimpleOpenAILogger();
}