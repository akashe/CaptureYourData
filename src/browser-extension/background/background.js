const API_BASE_URL = 'http://localhost:3000/api';
let currentSessionId = null;

// Firefox/Chrome compatibility
const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

browserAPI.runtime.onInstalled.addListener(() => {
  console.log('CaptureYourData extension installed');
  initializeSession();
});

if (browserAPI.runtime.onStartup) {
  browserAPI.runtime.onStartup.addListener(() => {
    initializeSession();
  });
}

async function initializeSession() {
  try {
    const response = await fetch(`${API_BASE_URL}/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        source: 'openai-ui',
        metadata: {
          userAgent: navigator.userAgent,
          platform: 'browser-extension',
          version: chrome.runtime.getManifest().version
        }
      })
    });

    if (response.ok) {
      const data = await response.json();
      currentSessionId = data.sessionId;
      console.log('Session initialized:', currentSessionId);
    }
  } catch (error) {
    console.error('Failed to initialize session:', error);
  }
}

browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('🔄 Extension: Received message type:', message.type);
  
  if (message.type === 'LOG_INTERACTION') {
    logInteraction(message.data).then(() => {
      sendResponse({ success: true });
    }).catch(error => {
      console.error('Error in LOG_INTERACTION:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep message channel open for async response
  } 
  
  else if (message.type === 'LOG_CONVERSATION') {
    console.log('📨 Extension: Processing LOG_CONVERSATION message');
    logConversation(message.data).then(() => {
      sendResponse({ success: true });
    }).catch(error => {
      console.error('Error in LOG_CONVERSATION:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep message channel open for async response
  } 
  
  else if (message.type === 'GET_SESSION_ID') {
    sendResponse({ sessionId: currentSessionId });
  }
  
  return false; // Close message channel for synchronous responses
});

async function logInteraction(interactionData) {
  try {
    const payload = {
      sessionId: currentSessionId,
      source: 'openai-ui',
      interaction: {
        prompt: interactionData.prompt,
        context: interactionData.context,
        response: interactionData.response,
        metadata: {
          model: interactionData.model,
          url: interactionData.url,
          timestamp: new Date().toISOString(),
          tokens: interactionData.tokens,
          latency: interactionData.latency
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
      console.log('Interaction logged successfully');
    } else {
      console.error('Failed to log interaction:', await response.text());
    }
  } catch (error) {
    console.error('Error logging interaction:', error);
  }
}

async function logConversation(conversationData) {
  try {
    console.log('📋 FRESH FIREFOX: Processing conversation data:', {
      conversationId: conversationData.conversationId,
      role: conversationData.role,
      contentLength: conversationData.content?.length,
      hasUserMessage: !!conversationData.userMessage,
      hasAssistantMessage: !!conversationData.assistantMessage
    });

    // NEW FORMAT: Single message per call
    if (conversationData.role && conversationData.content) {
      const payload = {
        conversationId: conversationData.conversationId,
        sessionId: currentSessionId,
        source: conversationData.source || 'openai-ui',
        role: conversationData.role,
        content: conversationData.content,
        messageMetadata: conversationData.messageMetadata || {
          timestamp: new Date().toISOString()
        },
        conversationMetadata: conversationData.conversationMetadata || {}
      };

      console.log(`📤 FRESH FIREFOX: Sending ${conversationData.role} message to API`);

      const response = await fetch(`${API_BASE_URL}/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ FRESH FIREFOX: ${conversationData.role} message logged successfully:`, result);
      } else {
        const errorText = await response.text();
        console.error(`❌ FRESH FIREFOX: Failed to log ${conversationData.role} message:`, errorText);
      }
      return;
    }

    // OLD FORMAT: Handle legacy userMessage/assistantMessage format (fallback)
    if (conversationData.userMessage && conversationData.assistantMessage) {
      console.log('📋 FRESH FIREFOX: Using legacy format');
      // ... legacy code remains the same for compatibility
      const userPayload = {
        conversationId: conversationData.conversationId,
        sessionId: currentSessionId,
        source: conversationData.source || 'openai-ui',
        role: 'user',
        content: conversationData.userMessage.content,
        messageMetadata: {
          timestamp: conversationData.userMessage.timestamp
        },
        conversationMetadata: conversationData.metadata
      };

      const assistantPayload = {
        conversationId: conversationData.conversationId,
        sessionId: currentSessionId,
        source: conversationData.source || 'openai-ui',
        role: 'assistant',
        content: conversationData.assistantMessage.content,
        messageMetadata: {
          timestamp: conversationData.assistantMessage.timestamp
        },
        conversationMetadata: conversationData.metadata
      };

      await Promise.all([
        fetch(`${API_BASE_URL}/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(userPayload)
        }),
        fetch(`${API_BASE_URL}/conversations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(assistantPayload)
        })
      ]);

      console.log(`✅ FRESH FIREFOX: Legacy conversation logged`);
    }

  } catch (error) {
    console.error('❌ FRESH FIREFOX: Failed to log conversation:', error);
  }
}