const crypto = require('crypto');

function generateSessionId() {
  return `session_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
}

function extractCodeContext(text, language = 'javascript') {
  const lines = text.split('\n');
  const maxContextLines = 50;
  
  if (lines.length <= maxContextLines) {
    return {
      fullContext: text,
      contextType: 'complete',
      language
    };
  }
  
  const startLines = lines.slice(0, 25).join('\n');
  const endLines = lines.slice(-25).join('\n');
  
  return {
    fullContext: `${startLines}\n\n... [truncated ${lines.length - 50} lines] ...\n\n${endLines}`,
    contextType: 'truncated',
    totalLines: lines.length,
    language
  };
}

function sanitizePrompt(prompt) {
  return prompt.replace(/[\x00-\x1F\x7F-\x9F]/g, '').trim();
}

function parseUserAgent(userAgent) {
  const isVSCode = userAgent.includes('VS Code') || userAgent.includes('vscode');
  const isBrowser = userAgent.includes('Mozilla') || userAgent.includes('Chrome');
  
  return {
    isVSCode,
    isBrowser,
    raw: userAgent
  };
}

module.exports = {
  generateSessionId,
  extractCodeContext,
  sanitizePrompt,
  parseUserAgent
};