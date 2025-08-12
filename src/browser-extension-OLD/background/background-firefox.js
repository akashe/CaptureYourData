const API_BASE_URL = 'http://localhost:3000/api';
let currentSessionId = null;

// Firefox uses browser instead of chrome namespace
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

browserAPI.runtime.onInstalled.addListener(() => {
  console.log('CaptureYourData Firefox extension installed');
  initializeSession();
});

browserAPI.runtime.onStartup.addListener(() => {
  initializeSession();
});

async function initializeSession() {
  try {
    const response = await fetch(`${API_BASE_URL}/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        source: 'openai-ui-firefox',
        metadata: {
          userAgent: navigator.userAgent,
          platform: 'firefox-extension',
          version: browserAPI.runtime.getManifest().version
        }
      })
    });

    if (response.ok) {
      const data = await response.json();
      currentSessionId = data.sessionId;
      console.log('Firefox session initialized:', currentSessionId);
    }
  } catch (error) {
    console.error('Failed to initialize Firefox session:', error);
  }
}

browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('🔧 Background script received message:', message.type);
  
  if (message.type === 'LOG_INTERACTION') {
    console.log('📝 Background: Logging interaction:', message.data);
    logInteraction(message.data).then((result) => {
      console.log('✅ Background: Interaction logged, sending response');
      sendResponse({ success: true, result: result });
    }).catch((error) => {
      console.error('❌ Background: Error logging interaction:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep message channel open for async response
  } else if (message.type === 'GET_SESSION_ID') {
    console.log('🆔 Background: Sending session ID:', currentSessionId);
    sendResponse({ sessionId: currentSessionId });
  }
  return true;
});

async function logInteraction(interactionData) {
  try {
    const payload = {
      sessionId: currentSessionId,
      source: 'openai-ui-firefox',
      interaction: {
        prompt: interactionData.prompt,
        context: interactionData.context,
        response: interactionData.response,
        metadata: {
          model: interactionData.model,
          url: interactionData.url,
          timestamp: new Date().toISOString(),
          tokens: interactionData.tokens,
          latency: interactionData.latency,
          browser: 'firefox'
        }
      },
      rawData: interactionData.raw
    };

    const response = await fetch(`${API_BASE_URL}/interactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      console.log('Firefox interaction logged successfully');
    } else {
      console.error('Failed to log Firefox interaction:', await response.text());
    }
  } catch (error) {
    console.error('Error logging Firefox interaction:', error);
  }
}