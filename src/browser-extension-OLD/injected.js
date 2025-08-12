(function() {
  const originalFetch = window.fetch;
  
  window.fetch = function(...args) {
    const [url, options = {}] = args;
    
    if (url.includes('api.openai.com') || url.includes('chat/completions')) {
      const requestClone = {
        url: url,
        method: options.method || 'GET',
        headers: options.headers || {},
        body: options.body ? JSON.parse(options.body) : null,
        timestamp: Date.now()
      };
      
      window.postMessage({
        type: 'OPENAI_REQUEST_CAPTURED',
        request: requestClone
      }, '*');
    }
    
    return originalFetch.apply(this, args).then(response => {
      if (url.includes('api.openai.com') || url.includes('chat/completions')) {
        response.clone().json().then(data => {
          window.postMessage({
            type: 'OPENAI_RESPONSE_CAPTURED',
            response: {
              status: response.status,
              data: data,
              timestamp: Date.now()
            }
          }, '*');
        }).catch(() => {});
      }
      
      return response;
    });
  };
})();