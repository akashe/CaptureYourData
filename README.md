# CaptureYourData - LLM Interaction Logger

Capture and log your interactions with LLMs (OpenAI UI, GitHub Copilot in VS Code) to build your own training dataset for fine-tuning reasoning models.

## Features

- 🤖 **OpenAI UI Logging**: Browser extension captures ChatGPT conversations
- 💻 **VS Code/GitHub Copilot Logging**: Monitors code completions and suggestions  
- 🗄️ **MongoDB Storage**: Structured data storage for easy querying
- 📊 **Export Capabilities**: JSON, CSV, and training-ready formats
- 🔒 **Local Storage**: All data stays on your machine
- ⚡ **Real-time Capture**: No manual intervention needed

## Quick Start

1. **Prerequisites**
   - Node.js 16+
   - MongoDB (local instance)
   - Chrome/Edge browser
   - VS Code with GitHub Copilot extension

2. **Installation**
   ```bash
   git clone <your-repo>
   cd CaptureYourData
   node scripts/setup.js
   ```

3. **Start the System**
   ```bash
   # Terminal 1: Start the main server
   npm start
   
   # Terminal 2: Start VS Code logger
   npm run vscode-logger
   ```

4. **Build and Install Browser Extensions**
   ```bash
   npm run build-extensions
   ```
   
   **For Chrome/Edge:**
   - Open `chrome://extensions/` (or `edge://extensions/`)
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `dist/chrome-extension/` folder
   
   **For Firefox:**
   - Open `about:debugging`
   - Click "This Firefox" in sidebar
   - Click "Load Temporary Add-on"
   - Select `manifest.json` in `dist/firefox-extension/` folder

## Usage

### OpenAI UI Logging
- Install the browser extension
- Use ChatGPT normally
- Interactions are automatically captured and stored

### VS Code/Copilot Logging  
- Start the VS Code logger
- Use GitHub Copilot in VS Code
- Code completions and suggestions are logged

### Data Access
- View interactions: `GET http://localhost:3000/api/interactions`
- Export data: `GET http://localhost:3000/api/export?format=training`
- Filter by source: `GET http://localhost:3000/api/interactions?source=openai-ui`
- MongoDB Compass (GUI): Connect to `mongodb://localhost:27017/llm_interactions`

## Data Structure

```json
{
  "_id": "ObjectId",
  "sessionId": "session_123_abc", 
  "source": "openai-ui | github-copilot",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "interaction": {
    "prompt": "Your question/request",
    "response": "AI response", 
    "context": {
      "previousMessages": [...],
      "file": "code_file.js",
      "language": "javascript"
    },
    "metadata": {
      "model": "gpt-4",
      "tokens": { "input": 100, "output": 200 },
      "latency": 1500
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
- `npm run vscode-logger` - Start VS Code logger
- `npm run build-extensions` - Build browser extensions for Chrome/Firefox
- `node scripts/setup.js` - Run initial setup

## Privacy & Security

- All data is stored locally on your machine
- No data is sent to external services
- Browser extension only monitors OpenAI domains
- VS Code logger only reads your local log files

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

### VS Code Logger Not Capturing
- Ensure GitHub Copilot is active in VS Code
- Check VS Code logs directory permissions
- Verify the logger service is running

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

This tool is for personal use and research purposes. Ensure you comply with the terms of service of the platforms you're monitoring (OpenAI, GitHub, etc.).