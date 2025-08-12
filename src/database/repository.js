const { ObjectId } = require('mongodb');
const dbConnection = require('./connection');
const { InteractionModel, SessionModel, ConversationModel } = require('./models');

class InteractionRepository {
  constructor() {
    this.db = null;
  }

  async init() {
    this.db = await dbConnection.connect();
    return this;
  }

  async saveInteraction(interactionData) {
    try {
      InteractionModel.validate(interactionData);
      
      const interaction = {
        ...InteractionModel.createSchema(),
        ...interactionData,
        timestamp: new Date()
      };

      const result = await this.db.collection('interactions').insertOne(interaction);
      console.log(`Saved interaction with ID: ${result.insertedId}`);
      return result.insertedId;
    } catch (error) {
      console.error('Error saving interaction:', error);
      throw error;
    }
  }

  async startSession(sessionData) {
    try {
      const session = {
        ...SessionModel.createSchema(),
        ...sessionData,
        startTime: new Date(),
        interactionCount: 0
      };

      const result = await this.db.collection('sessions').insertOne(session);
      return result.insertedId;
    } catch (error) {
      console.error('Error starting session:', error);
      throw error;
    }
  }

  async endSession(sessionId) {
    try {
      const interactionCount = await this.db.collection('interactions')
        .countDocuments({ sessionId });

      await this.db.collection('sessions').updateOne(
        { sessionId },
        { 
          $set: { 
            endTime: new Date(),
            interactionCount 
          }
        }
      );
    } catch (error) {
      console.error('Error ending session:', error);
      throw error;
    }
  }

  async getInteractions(filters = {}, limit = 100, skip = 0) {
    try {
      const query = {};
      
      if (filters.source) query.source = filters.source;
      if (filters.sessionId) query.sessionId = filters.sessionId;
      if (filters.dateRange) {
        query.timestamp = {
          $gte: new Date(filters.dateRange.start),
          $lte: new Date(filters.dateRange.end)
        };
      }

      const results = await this.db.collection('interactions')
        .find(query)
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(skip)
        .toArray();

      return results;
    } catch (error) {
      console.error('Error retrieving interactions:', error);
      throw error;
    }
  }

  async exportData(format = 'json') {
    try {
      const interactions = await this.getInteractions({}, 10000, 0);
      
      if (format === 'training') {
        return interactions.map(interaction => ({
          prompt: interaction.interaction.prompt,
          response: interaction.interaction.response,
          context: interaction.interaction.context,
          metadata: {
            source: interaction.source,
            timestamp: interaction.timestamp,
            model: interaction.interaction.metadata?.model
          }
        }));
      }
      
      return interactions;
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  }

  // Conversation-based storage methods
  async upsertConversation(conversationData) {
    try {
      ConversationModel.validate(conversationData);
      
      const existingConversation = await this.db.collection('conversations').findOne({
        conversationId: conversationData.conversationId
      });

      if (existingConversation) {
        // Update existing conversation with new message
        const result = await this.db.collection('conversations').updateOne(
          { conversationId: conversationData.conversationId },
          { 
            $push: { 
              messages: {
                timestamp: new Date(),
                role: conversationData.role,
                content: conversationData.content,
                metadata: conversationData.messageMetadata || {}
              }
            },
            $set: { 
              lastUpdated: new Date(),
              messageCount: existingConversation.messageCount + 1
            }
          }
        );
        console.log(`Updated conversation ${conversationData.conversationId} with new message`);
        return existingConversation._id;
      } else {
        // Create new conversation
        const conversation = {
          ...ConversationModel.createSchema(),
          conversationId: conversationData.conversationId,
          sessionId: conversationData.sessionId,
          source: conversationData.source,
          title: conversationData.title || 'Untitled Conversation',
          startTime: new Date(),
          lastUpdated: new Date(),
          messageCount: 1,
          messages: [{
            timestamp: new Date(),
            role: conversationData.role,
            content: conversationData.content,
            metadata: conversationData.messageMetadata || {}
          }],
          metadata: conversationData.conversationMetadata || {}
        };

        const result = await this.db.collection('conversations').insertOne(conversation);
        console.log(`Created new conversation with ID: ${result.insertedId}`);
        return result.insertedId;
      }
    } catch (error) {
      console.error('Error upserting conversation:', error);
      throw error;
    }
  }

  async addMessageToConversation(conversationId, role, content, messageMetadata = {}) {
    try {
      const result = await this.db.collection('conversations').updateOne(
        { conversationId: conversationId },
        { 
          $push: { 
            messages: {
              timestamp: new Date(),
              role: role,
              content: content,
              metadata: messageMetadata
            }
          },
          $set: { lastUpdated: new Date() },
          $inc: { messageCount: 1 }
        }
      );

      if (result.matchedCount === 0) {
        throw new Error(`Conversation ${conversationId} not found`);
      }

      console.log(`Added ${role} message to conversation ${conversationId}`);
      return result.modifiedCount > 0;
    } catch (error) {
      console.error('Error adding message to conversation:', error);
      throw error;
    }
  }

  async getConversation(conversationId) {
    try {
      return await this.db.collection('conversations').findOne({ conversationId });
    } catch (error) {
      console.error('Error getting conversation:', error);
      throw error;
    }
  }
}

module.exports = InteractionRepository;