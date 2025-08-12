(function() {
  // Firefox-compatible network interception
  const originalFetch = window.fetch;
  const originalXHR = window.XMLHttpRequest;
  
  // Intercept fetch requests
  window.fetch = function(...args) {
    const [url, options = {}] = args;
    
    if (url.includes('api.openai.com') || url.includes('chat/completions') || url.includes('conversation')) {
      const requestClone = {
        url: url,
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : null,
        timestamp: Date.now(),
        browser: 'firefox'
      };
      
      window.postMessage({
        type: 'OPENAI_REQUEST_CAPTURED_FIREFOX',
        request: requestClone
      }, '*');
    }
    
    return originalFetch.apply(this, args).then(response => {
      if (url.includes('api.openai.com') || url.includes('chat/completions') || url.includes('conversation')) {
        // Clone response for logging
        response.clone().json().then(data => {
          window.postMessage({
            type: 'OPENAI_RESPONSE_CAPTURED_FIREFOX',
            response: {
              status: response.status,
              data: data,
              timestamp: Date.now(),
              browser: 'firefox'
            }
          }, '*');
        }).catch(() => {
          // Handle non-JSON responses
          response.clone().text().then(text => {
            window.postMessage({
              type: 'OPENAI_RESPONSE_CAPTURED_FIREFOX',
              response: {
                status: response.status,
                data: text,
                timestamp: Date.now(),
                browser: 'firefox'
              }
            }, '*');
          }).catch(() => {});
        });
      }
      
      return response;
    });
  };

  // Intercept XMLHttpRequest for older API calls
  window.XMLHttpRequest = function() {
    const xhr = new originalXHR();
    const originalOpen = xhr.open;
    const originalSend = xhr.send;
    
    xhr.open = function(method, url, ...args) {
      this._captureUrl = url;
      this._captureMethod = method;
      return originalOpen.apply(this, [method, url, ...args]);
    };
    
    xhr.send = function(data) {
      if (this._captureUrl && 
          (this._captureUrl.includes('api.openai.com') || 
           this._captureUrl.includes('chat/completions') ||
           this._captureUrl.includes('conversation'))) {
        
        window.postMessage({
          type: 'OPENAI_XHR_REQUEST_CAPTURED_FIREFOX',
          request: {
            url: this._captureUrl,
            method: this._captureMethod,
            data: data ? JSON.parse(data) : null,
            timestamp: Date.now(),
            browser: 'firefox'
          }
        }, '*');
        
        const originalOnReadyStateChange = this.onreadystatechange;
        this.onreadystatechange = function() {
          if (this.readyState === 4) {
            try {
              const responseData = JSON.parse(this.responseText);
              window.postMessage({
                type: 'OPENAI_XHR_RESPONSE_CAPTURED_FIREFOX',
                response: {
                  status: this.status,
                  data: responseData,
                  timestamp: Date.now(),
                  browser: 'firefox'
                }
              }, '*');
            } catch (e) {
              // Non-JSON response
            }
          }
          
          if (originalOnReadyStateChange) {
            originalOnReadyStateChange.apply(this, arguments);
          }
        };
      }
      
      return originalSend.apply(this, [data]);
    };
    
    return xhr;
  };
})();