const { MongoClient } = require('mongodb');
require('dotenv').config();

class DatabaseConnection {
  constructor() {
    this.client = null;
    this.db = null;
    this.uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/llm_interactions';
  }

  async connect() {
    try {
      this.client = new MongoClient(this.uri);
      await this.client.connect();
      this.db = this.client.db();
      console.log('Connected to MongoDB successfully');
      await this.setupIndexes();
      return this.db;
    } catch (error) {
      console.error('Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  async setupIndexes() {
    const collections = ['interactions', 'sessions'];
    
    for (const collectionName of collections) {
      const collection = this.db.collection(collectionName);
      
      if (collectionName === 'interactions') {
        await collection.createIndex({ timestamp: -1 });
        await collection.createIndex({ source: 1 });
        await collection.createIndex({ sessionId: 1 });
      } else if (collectionName === 'sessions') {
        await collection.createIndex({ startTime: -1 });
        await collection.createIndex({ source: 1 });
      }
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.close();
      console.log('Disconnected from MongoDB');
    }
  }

  getDb() {
    return this.db;
  }
}

module.exports = new DatabaseConnection();