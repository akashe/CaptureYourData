# CaptureYourData - LLM Interaction Logger

Capture and log your interactions with LLMs (OpenAI UI, GitHub Copilot in VS Code) to build your own training dataset for fine-tuning reasoning models.

## Features

- 🤖 **OpenAI UI Logging**: Browser extension captures complete ChatGPT conversations
- 💬 **Conversation-Based Storage**: Groups messages by conversation ID for better context
- 🗄️ **MongoDB Storage**: Structured data storage with conversation collections
- 📊 **Export Capabilities**: JSON, CSV, and training-ready formats
- 🔒 **Local Storage**: All data stays on your machine
- ⚡ **Real-time Capture**: Automatic detection with 5-second refresh rate
- 🔄 **Progressive Response Handling**: Captures streaming ChatGPT responses correctly

## Quick Start

1. **Prerequisites**
   - Node.js 16+
   - MongoDB (local instance)
   - Firefox or Chrome/Edge browser

2. **Installation**
   ```bash
   git clone <your-repo>
   cd CaptureYourData
   node scripts/setup.js
   ```

3. **Start the System**
   ```bash
   # Start the main server
   npm start
   ```

4. **Install Browser Extension**
   
   **For Firefox (Recommended):**
   - Open `about:debugging`
   - Click "This Firefox" in sidebar
   - Click "Load Temporary Add-on"
   - Select `manifest.json` in `src/browser-extension/` folder
   
   **For Chrome/Edge:**
   - Open `chrome://extensions/` (or `edge://extensions/`)
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `src/browser-extension/` folder (may need Manifest V3 updates)

## Usage

### OpenAI UI Logging
- Install the browser extension
- Navigate to ChatGPT (chatgpt.com)
- Start or continue conversations
- Complete conversations are automatically captured and stored by conversation ID
- Extension monitors every 5 seconds for new messages
- Progressive responses (streaming) are handled correctly

### Data Access
- View conversations: `GET http://localhost:3000/api/conversations`
- View individual interactions: `GET http://localhost:3000/api/interactions`
- Export data: `GET http://localhost:3000/api/export?format=training`
- Filter by source: `GET http://localhost:3000/api/conversations?source=openai-ui`
- MongoDB Compass (GUI): Connect to `mongodb://localhost:27017/llm_interactions`

## Data Structure

### Conversation-Based Storage (New)
```json
{
  "_id": "ObjectId",
  "conversationId": "chatgpt-conversation-uuid",
  "sessionId": "session_123_abc",
  "source": "openai-ui",
  "messages": [
    {
      "timestamp": "2024-01-01T00:00:00.000Z",
      "role": "user",
      "content": "Your question/request",
      "metadata": { "model": "gpt-4" }
    },
    {
      "timestamp": "2024-01-01T00:00:30.000Z",
      "role": "assistant", 
      "content": "AI response",
      "metadata": { "model": "gpt-4" }
    }
  ],
  "messageCount": 2,
  "metadata": {
    "url": "https://chatgpt.com/c/conversation-id",
    "browser": "firefox",
    "captureMethod": "force-reload-logger",
    "version": "2.0"
  }
}
```

### Legacy Individual Interactions (Still Supported)
```json
{
  "_id": "ObjectId",
  "sessionId": "session_123_abc", 
  "source": "openai-ui",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "interaction": {
    "prompt": "Your question/request",
    "response": "AI response", 
    "metadata": {
      "model": "gpt-4",
      "url": "https://chatgpt.com"
    }
  }
}
```

## Configuration

Edit `config/default.json` or use environment variables:

```bash
MONGODB_URI=mongodb://localhost:27017/llm_interactions
PORT=3000
LOG_LEVEL=info
```

## Scripts

- `npm start` - Start the main server
- `npm run dev` - Start with auto-reload
- `node scripts/setup.js` - Run initial setup

## Privacy & Security

- All data is stored locally on your machine
- No data is sent to external services
- Browser extension only monitors ChatGPT domains (chatgpt.com, chat.openai.com)
- Extension processes messages locally before sending to your local server

## Troubleshooting

### MongoDB Connection Issues
```bash
# Start MongoDB locally
mongod --dbpath /path/to/your/db

# Or use MongoDB Compass for GUI management
```

### Browser Extension Not Working

**Chrome/Edge:**
- Check if extension is enabled in chrome://extensions/
- Verify permissions on OpenAI domains
- Check browser console for errors

**Firefox:**
- Extension is temporary - reload after Firefox restart
- Check if extension is enabled in about:debugging
- Verify permissions on OpenAI domains
- Check browser console for errors
- Note: Firefox extension will disappear when browser closes

### Extension Not Capturing New Messages
- Check browser console for errors (F12 → Console)
- Verify the local server is running on http://localhost:3000
- Check if extension detects conversation changes
- Look for "FORCE RELOAD" logs in browser console
- Try refreshing the ChatGPT page

## Export Formats

### Training Format
```json
{
  "prompt": "User input",
  "response": "AI response", 
  "context": "Relevant context",
  "metadata": { "source": "openai-ui", "model": "gpt-4" }
}
```

### Full Export
Complete interaction records with all metadata and session information.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable  
5. Submit a pull request

## License

ISC License - see LICENSE file for details.

## Disclaimer

This tool is for personal use and research purposes. Ensure you comply with OpenAI's terms of service when using ChatGPT.