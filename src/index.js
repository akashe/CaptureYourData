const express = require('express');
const cors = require('cors');
const InteractionRepository = require('./database/repository');
const { generateSessionId } = require('./utils/helpers');
require('dotenv').config();

class CaptureYourDataServer {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3000;
    this.repository = null;
    this.setupMiddleware();
    this.setupRoutes();
  }

  setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  }

  setupRoutes() {
    this.app.post('/api/interactions', async (req, res) => {
      try {
        const interactionData = {
          sessionId: req.body.sessionId || generateSessionId(),
          source: req.body.source,
          interaction: req.body.interaction,
          rawData: req.body.rawData
        };

        const id = await this.repository.saveInteraction(interactionData);
        res.json({ success: true, id });
      } catch (error) {
        console.error('Error saving interaction:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    this.app.get('/api/interactions', async (req, res) => {
      try {
        const filters = {
          source: req.query.source,
          sessionId: req.query.sessionId,
          dateRange: req.query.start && req.query.end ? {
            start: req.query.start,
            end: req.query.end
          } : null
        };

        const limit = parseInt(req.query.limit) || 100;
        const skip = parseInt(req.query.skip) || 0;

        const interactions = await this.repository.getInteractions(filters, limit, skip);
        res.json({ success: true, data: interactions });
      } catch (error) {
        console.error('Error retrieving interactions:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    this.app.get('/api/export', async (req, res) => {
      try {
        const format = req.query.format || 'json';
        const data = await this.repository.exportData(format);
        
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename=llm_interactions_${Date.now()}.json`);
        res.json(data);
      } catch (error) {
        console.error('Error exporting data:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    this.app.post('/api/sessions', async (req, res) => {
      try {
        const sessionData = {
          sessionId: generateSessionId(),
          source: req.body.source,
          metadata: req.body.metadata || {}
        };

        const id = await this.repository.startSession(sessionData);
        res.json({ success: true, sessionId: sessionData.sessionId, id });
      } catch (error) {
        console.error('Error starting session:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });

    this.app.get('/health', (req, res) => {
      res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    });
  }

  async start() {
    try {
      this.repository = await new InteractionRepository().init();
      
      this.app.listen(this.port, () => {
        console.log(`CaptureYourData server running on port ${this.port}`);
        console.log(`Health check: http://localhost:${this.port}/health`);
      });
    } catch (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
  }
}

const server = new CaptureYourDataServer();
server.start();