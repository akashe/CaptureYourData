const { ObjectId } = require('mongodb');

class InteractionModel {
  static createSchema() {
    return {
      _id: new ObjectId(),
      sessionId: String,
      source: String, // 'openai-ui', 'github-copilot', 'vscode-extension'
      timestamp: new Date(),
      interaction: {
        prompt: String,
        context: Object, // Additional context like file content, conversation history
        response: String,
        metadata: {
          model: String,
          tokens: {
            input: Number,
            output: Number
          },
          latency: Number,
          url: String, // For web interactions
          file: String, // For code interactions
          language: String // Programming language for code contexts
        }
      },
      rawData: Object // Store complete raw request/response for debugging
    };
  }

  static validate(interaction) {
    const required = ['source', 'interaction'];
    for (const field of required) {
      if (!interaction[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    
    if (!interaction.interaction.prompt) {
      throw new Error('Missing interaction prompt');
    }
    
    return true;
  }
}

class SessionModel {
  static createSchema() {
    return {
      _id: new ObjectId(),
      sessionId: String,
      source: String,
      startTime: new Date(),
      endTime: Date,
      interactionCount: Number,
      metadata: {
        userAgent: String,
        platform: String,
        version: String
      }
    };
  }
}

class ConversationModel {
  static createSchema() {
    return {
      _id: new ObjectId(),
      conversationId: String, // ChatGPT conversation ID from URL
      sessionId: String,
      source: String,
      title: String, // Conversation title if available
      startTime: new Date(),
      lastUpdated: new Date(),
      messageCount: Number,
      messages: [
        {
          timestamp: new Date(),
          role: String, // 'user' or 'assistant'
          content: String,
          metadata: {
            messageId: String,
            tokens: {
              input: Number,
              output: Number
            }
          }
        }
      ],
      metadata: {
        model: String,
        url: String,
        totalTokens: {
          input: Number,
          output: Number
        }
      }
    };
  }

  static validate(conversation) {
    const required = ['conversationId', 'source'];
    for (const field of required) {
      if (!conversation[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    
    return true;
  }
}

module.exports = {
  InteractionModel,
  SessionModel,
  ConversationModel
};