const API_BASE_URL = 'http://localhost:3000/api';
let currentSessionId = null;

chrome.runtime.onInstalled.addListener(() => {
  console.log('CaptureYourData extension installed');
  initializeSession();
});

chrome.runtime.onStartup.addListener(() => {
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

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'LOG_INTERACTION') {
    logInteraction(message.data);
  } else if (message.type === 'LOG_CONVERSATION') {
    logConversation(message.data);
  } else if (message.type === 'GET_SESSION_ID') {
    sendResponse({ sessionId: currentSessionId });
  }
  return true;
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
    // Log user message first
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

    const userResponse = await fetch(`${API_BASE_URL}/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(userPayload)
    });

    if (userResponse.ok) {
      console.log('User message logged successfully');
    }

    // Log assistant message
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

    const assistantResponse = await fetch(`${API_BASE_URL}/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(assistantPayload)
    });

    if (assistantResponse.ok) {
      console.log('Assistant message logged successfully');
      console.log(`Conversation ${conversationData.conversationId} updated`);
    }
  } catch (error) {
    console.error('Failed to log conversation:', error);
  }
}