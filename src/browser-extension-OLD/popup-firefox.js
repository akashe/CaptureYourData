document.addEventListener('DOMContentLoaded', async () => {
  const browserAPI = typeof browser !== 'undefined' ? browser : chrome;
  const statusEl = document.getElementById('status');
  const sessionEl = document.getElementById('session-id');
  const countEl = document.getElementById('interaction-count');
  const lastActivityEl = document.getElementById('last-activity');
  
  try {
    // Get session ID from background script
    const response = await browserAPI.runtime.sendMessage({ type: 'GET_SESSION_ID' });
    
    if (response && response.sessionId) {
      statusEl.textContent = 'Active (Firefox)';
      statusEl.className = 'status active';
      sessionEl.textContent = response.sessionId.substring(0, 12) + '...';
      
      // Fetch interaction count
      await updateStats(response.sessionId);
    } else {
      statusEl.textContent = 'Inactive';
      statusEl.className = 'status inactive';
    }
  } catch (error) {
    console.error('Error checking Firefox status:', error);
    statusEl.textContent = 'Error - Check if server is running';
    statusEl.className = 'status inactive';
  }
  
  // Export button
  document.getElementById('export-btn').addEventListener('click', () => {
    browserAPI.tabs.create({ 
      url: 'http://localhost:3000/api/export?format=training'
    });
  });
  
  // Settings button (placeholder)
  document.getElementById('settings-btn').addEventListener('click', () => {
    alert('Settings coming soon! Firefox extension is working.');
  });
});

async function updateStats(sessionId) {
  try {
    const response = await fetch(`http://localhost:3000/api/interactions?sessionId=${sessionId}`);
    
    if (response.ok) {
      const data = await response.json();
      document.getElementById('interaction-count').textContent = data.data.length;
      
      if (data.data.length > 0) {
        const lastActivity = new Date(data.data[0].timestamp);
        document.getElementById('last-activity').textContent = formatTime(lastActivity);
      }
    }
  } catch (error) {
    console.error('Error fetching Firefox stats:', error);
    document.getElementById('interaction-count').textContent = 'Error';
  }
}

function formatTime(date) {
  const now = new Date();
  const diff = now - date;
  
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}