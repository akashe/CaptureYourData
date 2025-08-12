#!/usr/bin/env node

const VSCodeLogger = require('../src/loggers/vscode-logger');

console.log('🔍 Starting VS Code/GitHub Copilot logger...');

const logger = new VSCodeLogger();

process.on('SIGINT', () => {
  console.log('\n🛑 Stopping VS Code logger...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Stopping VS Code logger...');
  process.exit(0);
});

console.log('✅ VS Code logger is running. Press Ctrl+C to stop.');
console.log('📊 Interactions will be logged to: http://localhost:3000/api/interactions');