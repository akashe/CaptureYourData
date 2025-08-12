// Firefox-compatible injector that works with the page context
class FirefoxInjector {
  constructor() {
    this.browserAPI = typeof browser !== 'undefined' ? browser : chrome;
    this.sessionId = null;
    console.log('🦊 Firefox injector starting...');
    this.init();
  }

  async init() {
    try {
      const sessionResponse = await this.browserAPI.runtime.sendMessage({
        type: 'GET_SESSION_ID'
      });
      this.sessionId = sessionResponse?.sessionId;
      console.log('✅ Firefox injector session ID:', this.sessionId);
    } catch (error) {
      console.error('❌ Error getting session ID:', error);
    }

    // Inject the network interceptor into the page context
    this.injectPageScript();
    
    // Listen for messages from the injected script
    this.setupMessageListener();
  }

  injectPageScript() {
    const script = document.createElement('script');
    script.textContent = `
      console.log('🔧 Firefox page script injected');
      
      // Store original fetch
      const originalFetch = window.fetch;
      
      // Override fetch in page context (this works in Firefox)
      window.fetch = async function(url, options) {
        const response = await originalFetch.apply(this, arguments);
        
        // Check if this is a ChatGPT API call
        if (typeof url === 'string' && (
          url.includes('/backend-api/conversation') || 
          url.includes('/api/conversation') ||
          url.includes('/chat/completions')
        )) {
          console.log('🎯 Intercepted ChatGPT API call:', url);
          
          try {
            const responseClone = response.clone();
            const responseText = await responseClone.text();
            
            let requestData = null;
            if (options && options.body) {
              try {
                requestData = typeof options.body === 'string' ? 
                  JSON.parse(options.body) : options.body;
              } catch (e) {}
            }
            
            // Send to content script via postMessage
            window.postMessage({
              type: 'CHATGPT_API_INTERCEPTED',
              data: {
                url: url,
                requestData: requestData,
                responseText: responseText,
                timestamp: Date.now()
              }
            }, '*');
            
          } catch (error) {
            console.error('Error processing intercepted call:', error);
          }
        }
        
        return response;
      };
      
      console.log('✅ Firefox fetch override installed');
    `;
    
    (document.head || document.documentElement).appendChild(script);
    script.remove();
    console.log('✅ Page script injected and removed');
  }

  setupMessageListener() {
    window.addEventListener('message', (event) => {
      if (event.source !== window) return;
      
      if (event.data.type === 'CHATGPT_API_INTERCEPTED') {
        console.log('📨 Received intercepted API data:', event.data.data);
        this.processAPIData(event.data.data);
      }
    });
    
    console.log('👂 Message listener setup complete');
  }

  processAPIData(apiData) {
    try {
      console.log('🔍 Processing API data...');
      
      let prompt = '';
      let response = '';
      
      // Extract prompt from request
      if (apiData.requestData) {
        if (apiData.requestData.messages) {
          const lastMessage = apiData.requestData.messages[apiData.requestData.messages.length - 1];
          if (lastMessage && lastMessage.content) {
            prompt = typeof lastMessage.content === 'string' ? 
              lastMessage.content : 
              JSON.stringify(lastMessage.content);
          }
        } else if (apiData.requestData.prompt) {
          prompt = apiData.requestData.prompt;
        }
      }
      
      // Extract response
      if (apiData.responseText) {
        try {
          // Handle SSE format
          if (apiData.responseText.includes('data: ')) {
            const lines = apiData.responseText.split('\\n');
            const dataLines = lines.filter(line => line.includes('data: '));
            
            for (const line of dataLines.reverse()) {
              const jsonStr = line.replace(/.*data: /, '');
              if (jsonStr && jsonStr !== '[DONE]') {
                try {
                  const data = JSON.parse(jsonStr);
                  if (data.message && data.message.content) {
                    response = data.message.content.parts ? 
                      data.message.content.parts.join('') :
                      data.message.content;
                    break;
                  }
                } catch (e) {}
              }
            }
          } else {
            // Try regular JSON
            const data = JSON.parse(apiData.responseText);
            if (data.choices && data.choices[0]) {
              response = data.choices[0].message ? 
                data.choices[0].message.content :
                data.choices[0].text;
            }
          }
        } catch (e) {
          response = apiData.responseText.substring(0, 500); // Fallback
        }
      }
      
      console.log('💬 Extracted:', {
        promptLength: prompt.length,
        responseLength: response.length,
        promptPreview: prompt.substring(0, 100),
        responsePreview: response.substring(0, 100)
      });
      
      if (prompt && prompt.length > 5) {
        this.logInteraction(prompt, response || 'Processing...');
      }
      
    } catch (error) {
      console.error('❌ Error processing API data:', error);
    }
  }

  async logInteraction(prompt, response) {
    try {
      console.log('📝 Logging to server...');
      
      const payload = {
        prompt: prompt,
        response: response,
        context: {
          url: window.location.href,
          timestamp: new Date().toISOString(),
          browser: 'firefox',
          method: 'injected-interception'
        },
        metadata: {
          model: 'chatgpt',
          browser: 'firefox',
          captureMethod: 'page-injection'
        }
      };

      const result = await this.browserAPI.runtime.sendMessage({
        type: 'LOG_INTERACTION',
        data: payload
      });

      console.log('✅ Successfully logged interaction');

    } catch (error) {
      console.error('❌ Failed to log interaction:', error);
    }
  }
}

// Initialize only on ChatGPT domains
if (window.location.hostname.includes('openai.com') || 
    window.location.hostname.includes('chatgpt.com')) {
  new FirefoxInjector();
}