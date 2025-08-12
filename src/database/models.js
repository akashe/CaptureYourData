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

module.exports = {
  InteractionModel,
  SessionModel
};