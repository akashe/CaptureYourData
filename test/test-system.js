const axios = require('axios');
const { generateSessionId } = require('../src/utils/helpers');

async function testSystem() {
  const baseUrl = 'http://localhost:3000/api';
  
  console.log('🧪 Testing CaptureYourData system...\n');
  
  try {
    // Test health endpoint
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get(`${baseUrl.replace('/api', '')}/health`);
    console.log('✅ Health check:', healthResponse.data.status);
    
    // Test session creation
    console.log('\n2. Testing session creation...');
    const sessionResponse = await axios.post(`${baseUrl}/sessions`, {
      source: 'test',
      metadata: { test: true }
    });
    console.log('✅ Session created:', sessionResponse.data.sessionId);
    const sessionId = sessionResponse.data.sessionId;
    
    // Test interaction logging
    console.log('\n3. Testing interaction logging...');
    const interactionResponse = await axios.post(`${baseUrl}/interactions`, {
      sessionId: sessionId,
      source: 'test',
      interaction: {
        prompt: 'What is the capital of France?',
        response: 'The capital of France is Paris.',
        context: {
          previousMessages: [],
          conversationLength: 1
        },
        metadata: {
          model: 'test-model',
          tokens: { input: 10, output: 15 },
          latency: 1000
        }
      }
    });
    console.log('✅ Interaction logged:', interactionResponse.data.id);
    
    // Test data retrieval
    console.log('\n4. Testing data retrieval...');
    const getResponse = await axios.get(`${baseUrl}/interactions?sessionId=${sessionId}`);
    console.log('✅ Retrieved interactions:', getResponse.data.data.length);
    
    // Test export
    console.log('\n5. Testing export...');
    const exportResponse = await axios.get(`${baseUrl}/export?format=training`);
    console.log('✅ Export successful, records:', exportResponse.data.length);
    
    console.log('\n🎉 All tests passed! System is working correctly.');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
    process.exit(1);
  }
}

testSystem();