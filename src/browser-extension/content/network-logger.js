// Network-based logger that intercepts ChatGPT API calls
class NetworkOpenAILogger {
  constructor() {
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.sessionId = null;
    this.conversations = new Map();
    console.log('🌐 Network-based OpenAI Logger starting...');
    this.init();
  }

  async init() {
    try {
      const sessionResponse = await this.browserAPI.runtime.sendMessage({
        type: 'GET_SESSION_ID'
      });
      this.sessionId = sessionResponse?.sessionId;
      console.log('✅ Network logger session ID:', this.sessionId);
    } catch (error) {
      console.error('❌ Error getting session ID:', error);
    }

    this.interceptNetworkCalls();
    console.log('🚀 Network interception started');
  }

  interceptNetworkCalls() {
    // Override fetch to capture ChatGPT API calls
    const originalFetch = window.fetch;
    const self = this;

    window.fetch = async function(url, options) {
      const response = await originalFetch.apply(this, arguments);
      
      // Check if this is a ChatGPT conversation API call
      if (typeof url === 'string' && self.isChatGPTAPI(url)) {
        console.log('🎯 Intercepted ChatGPT API call:', url);
        self.handleAPICall(url, options, response.clone());
      }
      
      return response;
    };

    // Also override XMLHttpRequest for older requests
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function(method, url, ...args) {
      this._capturedURL = url;
      this._capturedMethod = method;
      return originalXHROpen.apply(this, [method, url, ...args]);
    };

    XMLHttpRequest.prototype.send = function(data) {
      if (this._capturedURL && self.isChatGPTAPI(this._capturedURL)) {
        console.log('🎯 Intercepted XHR ChatGPT call:', this._capturedURL);
        
        const originalOnLoad = this.onload;
        this.onload = function() {
          self.handleXHRResponse(this._capturedURL, data, this.responseText);
          if (originalOnLoad) originalOnLoad.apply(this, arguments);
        };
      }
      
      return originalXHRSend.apply(this, [data]);
    };
  }

  isChatGPTAPI(url) {
    return url.includes('/backend-api/conversation') || 
           url.includes('/api/conversation') ||
           url.includes('/chat/completions') ||
           url.includes('/v1/chat/completions');
  }

  async handleAPICall(url, options, response) {
    try {
      console.log('📡 Processing API call:', url);
      
      // Get request data
      let requestData = null;
      if (options && options.body) {
        try {
          requestData = typeof options.body === 'string' ? 
            JSON.parse(options.body) : options.body;
        } catch (e) {
          console.log('⚠️  Could not parse request body');
        }
      }

      // Get response data
      let responseData = null;
      try {
        const responseText = await response.text();
        if (responseText) {
          // ChatGPT uses Server-Sent Events, so we might get multiple JSON objects
          responseData = this.parseSSEResponse(responseText);
        }
      } catch (e) {
        console.log('⚠️  Could not parse response body');
      }

      console.log('📤 Request data:', requestData);
      console.log('📥 Response data:', responseData);

      // Extract conversation from the API call
      if (requestData) {
        this.processConversationData(requestData, responseData);
      }

    } catch (error) {
      console.error('❌ Error handling API call:', error);
    }
  }

  parseSSEResponse(text) {
    try {
      // ChatGPT responses are often in SSE format with "data: " prefix
      const lines = text.split('\n');
      const dataLines = lines.filter(line => line.startsWith('data: '));
      
      if (dataLines.length > 0) {
        // Get the last data line (final response)
        const lastDataLine = dataLines[dataLines.length - 1];
        const jsonStr = lastDataLine.replace('data: ', '');
        
        if (jsonStr && jsonStr !== '[DONE]') {
          return JSON.parse(jsonStr);
        }
      }

      // Try parsing as regular JSON
      return JSON.parse(text);
    } catch (e) {
      return { raw: text };
    }
  }

  processConversationData(requestData, responseData) {
    try {
      console.log('🔍 Processing conversation data...');

      let prompt = '';
      let response = '';

      // Extract prompt from request
      if (requestData.messages) {
        const lastMessage = requestData.messages[requestData.messages.length - 1];
        if (lastMessage && lastMessage.content) {
          prompt = typeof lastMessage.content === 'string' ? 
            lastMessage.content : 
            JSON.stringify(lastMessage.content);
        }
      } else if (requestData.prompt) {
        prompt = requestData.prompt;
      }

      // Extract response from response data
      if (responseData) {
        if (responseData.message && responseData.message.content) {
          response = responseData.message.content.parts ? 
            responseData.message.content.parts.join('') :
            responseData.message.content;
        } else if (responseData.choices && responseData.choices[0]) {
          response = responseData.choices[0].message ? 
            responseData.choices[0].message.content :
            responseData.choices[0].text;
        } else if (responseData.raw) {
          response = responseData.raw;
        }
      }

      console.log('💬 Extracted conversation:', {
        prompt: prompt.substring(0, 100) + '...',
        response: response.substring(0, 100) + '...'
      });

      if (prompt && prompt.length > 5) {
        this.logInteraction(prompt, response || 'Response processing...');
      }

    } catch (error) {
      console.error('❌ Error processing conversation:', error);
    }
  }

  async logInteraction(prompt, response) {
    try {
      console.log('📝 Logging interaction to server...');

      const payload = {
        prompt: prompt,
        response: response,
        context: {
          url: window.location.href,
          timestamp: new Date().toISOString(),
          browser: 'firefox',
          method: 'network-interception'
        },
        metadata: {
          model: 'chatgpt',
          browser: 'firefox',
          captureMethod: 'api-interception'
        }
      };

      const result = await this.browserAPI.runtime.sendMessage({
        type: 'LOG_INTERACTION',
        data: payload
      });

      console.log('✅ Interaction logged successfully:', result);

    } catch (error) {
      console.error('❌ Failed to log interaction:', error);
    }
  }

  handleXHRResponse(url, requestData, responseText) {
    console.log('🔧 Handling XHR response for:', url);
    
    let parsedRequest = null;
    let parsedResponse = null;

    try {
      if (requestData) {
        parsedRequest = typeof requestData === 'string' ? 
          JSON.parse(requestData) : requestData;
      }
    } catch (e) {}

    try {
      if (responseText) {
        parsedResponse = JSON.parse(responseText);
      }
    } catch (e) {
      parsedResponse = { raw: responseText };
    }

    this.processConversationData(parsedRequest || {}, parsedResponse);
  }
}

// Initialize only on ChatGPT domains
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new NetworkOpenAILogger();
}