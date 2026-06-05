// NeuralVault Security Playground Logic

let state = {
  accessToken: '',
  user: null
};

// Log logger helper
function addLog(text, type = 'info') {
  const container = document.getElementById('logs-container');
  if (!container) return; // Skip if logs not yet visible
  
  const log = document.createElement('div');
  log.className = `log-entry ${type}`;
  
  const timestamp = new Date().toLocaleTimeString();
  log.textContent = `${timestamp} - ${text}`;
  
  container.appendChild(log);
  container.scrollTop = container.scrollHeight;
}

function clearLogs() {
  const container = document.getElementById('logs-container');
  if (container) {
    container.innerHTML = '';
    addLog('Logs cleared.', 'system-log');
  }
}

// Copy Access Token to Clipboard
function copyToken() {
  if (!state.accessToken) return;
  navigator.clipboard.writeText(state.accessToken);
  addLog('Access token copied to clipboard.', 'system-log');
  
  const copyBtn = document.getElementById('copy-token-btn');
  copyBtn.textContent = 'Copied!';
  setTimeout(() => {
    copyBtn.textContent = 'Copy';
  }, 1500);
}

// View switching routing helper
function showView(viewName) {
  const loginView = document.getElementById('login-view');
  const dashboardView = document.getElementById('dashboard-view');
  
  if (viewName === 'dashboard') {
    loginView.classList.remove('active');
    loginView.style.display = 'none';
    dashboardView.style.display = 'block';
    // Small delay to trigger fade in transition
    setTimeout(() => {
      dashboardView.classList.add('active');
    }, 50);
  } else {
    dashboardView.classList.remove('active');
    dashboardView.style.display = 'none';
    loginView.style.display = 'flex';
    setTimeout(() => {
      loginView.classList.add('active');
    }, 50);
  }
}

// Set up UI states
function updateUI() {
  const headerEmailEl = document.getElementById('header-user-email');
  const headerRoleEl = document.getElementById('header-user-role');
  const emailEl = document.getElementById('session-email');
  const roleEl = document.getElementById('session-role');
  const tokenEl = document.getElementById('session-token');

  if (state.user) {
    const roleLower = state.user.role.toLowerCase();
    
    // Header Info
    headerEmailEl.textContent = state.user.email;
    headerRoleEl.textContent = state.user.role;
    headerRoleEl.className = `profile-role role-${roleLower}`;
    
    // Detail Session State Info
    emailEl.textContent = state.user.email;
    roleEl.textContent = state.user.role;
    roleEl.className = `session-value role-${roleLower}`;
    tokenEl.textContent = state.accessToken;
    
    showView('dashboard');
  } else {
    showView('login');
  }
}

// Write to mock server terminal
function setConsoleOutput(status, message, code) {
  const consoleStatus = document.getElementById('console-status');
  const consoleBody = document.getElementById('console-output');
  if (!consoleStatus || !consoleBody) return;

  if (code >= 200 && code < 300) {
    consoleStatus.className = 'console-status-badge success-badge';
    consoleStatus.textContent = `${status} (${code} OK)`;
  } else {
    consoleStatus.className = 'console-status-badge error-badge';
    consoleStatus.textContent = `${status} (${code})`;
  }

  consoleBody.textContent = JSON.stringify(message, null, 2);
}

// Submit authentications
async function loginUser(email, password) {
  const errorMsgEl = document.getElementById('login-error-message');
  errorMsgEl.style.display = 'none';
  
  const submitBtn = document.getElementById('login-submit-btn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Authenticating...';

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    
    if (res.ok && data.status === 'success') {
      state.accessToken = data.accessToken;
      state.user = data.user;
      
      updateUI();
      
      addLog(`Login successful as ${data.user.role}! Token saved.`, 'res-success');
      setConsoleOutput('SUCCESS', data, res.status);
    } else {
      errorMsgEl.textContent = data.message || 'Invalid email or password.';
      errorMsgEl.style.display = 'block';
      addLog(`Login failed: ${data.message || 'Unauthorized'}`, 'res-error');
      setConsoleOutput('UNAUTHORIZED', data, res.status);
    }
  } catch (err) {
    errorMsgEl.textContent = `Server Error: ${err.message}`;
    errorMsgEl.style.display = 'block';
    addLog(`Network error during login: ${err.message}`, 'res-error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign In';
  }
}

// Form submit helper
function handleFormLogin(event) {
  event.preventDefault();
  const emailVal = document.getElementById('email').value;
  const passwordVal = document.getElementById('password').value;
  loginUser(emailVal, passwordVal);
}

// Click prefill login helper
function quickFillAndLogin(email, password) {
  document.getElementById('email').value = email;
  document.getElementById('password').value = password;
  loginUser(email, password);
}

// Refresh access token via cookie
async function refreshToken() {
  addLog('Sending token refresh rotation request...', 'req-log');

  try {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const data = await res.json();

    if (res.ok && data.status === 'success') {
      state.accessToken = data.accessToken;
      
      // Decrypt/Parse user payload from access token to maintain state
      const tokenPayloadBase64 = state.accessToken.split('.')[1];
      const decodedPayload = JSON.parse(atob(tokenPayloadBase64));
      
      state.user = {
        id: decodedPayload.id,
        email: decodedPayload.email,
        role: decodedPayload.role
      };
      
      addLog('Access token refreshed successfully.', 'res-success');
      setConsoleOutput('SUCCESS', data, res.status);
      updateUI();
    } else {
      addLog(`Refresh failed: ${data.message || 'Unknown error'}. Returning to login.`, 'res-error');
      state.accessToken = '';
      state.user = null;
      setConsoleOutput('REFRESH_EXPIRED', data, res.status);
      updateUI();
    }
  } catch (err) {
    addLog(`Network error during refresh: ${err.message}`, 'res-error');
    setConsoleOutput('NETWORK_ERROR', { error: err.message }, 500);
  }
}

// Logout session
async function logout() {
  addLog('Sending logout request...', 'req-log');

  try {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${state.accessToken}`
      }
    });

    const data = await res.json();
    addLog('Logged out. Session revoked and cookie cleared.', 'res-success');
    setConsoleOutput('SUCCESS', data, res.status);
  } catch (err) {
    addLog(`Network error during logout: ${err.message}`, 'res-error');
  }

  // Clear memory credentials
  state.accessToken = '';
  state.user = null;
  
  // Clear inputs
  document.getElementById('email').value = '';
  document.getElementById('password').value = '';
  const errorMsgEl = document.getElementById('login-error-message');
  if (errorMsgEl) errorMsgEl.style.display = 'none';

  updateUI();
}

// Call AI Model endpoints
async function callApi(endpoint, method) {
  const url = `/api/models/${endpoint}`;
  addLog(`Invoking ${method} request to ${url}...`, 'req-log');

  const headers = {};
  if (state.accessToken) {
    headers['Authorization'] = `Bearer ${state.accessToken}`;
  }

  try {
    const res = await fetch(url, {
      method,
      headers
    });

    const data = await res.json();

    if (res.ok) {
      addLog(`API access granted. Response code 200.`, 'res-success');
      setConsoleOutput('SUCCESS', data, res.status);
    } else {
      addLog(`API access denied: ${data.message} (HTTP ${res.status})`, 'res-error');
      setConsoleOutput('FORBIDDEN/UNAUTHORIZED', data, res.status);
    }
  } catch (err) {
    addLog(`Network error during API call: ${err.message}`, 'res-error');
    setConsoleOutput('NETWORK_ERROR', { error: err.message }, 500);
  }
}

// Auto Login Bootstrapper (checks if active refresh session cookie exists on page load)
async function autoLoginOnLoad() {
  try {
    // Run refresh token endpoint immediately
    const res = await fetch('/api/auth/refresh', { method: 'POST' });
    const data = await res.json();

    if (res.ok && data.status === 'success') {
      state.accessToken = data.accessToken;
      
      const tokenPayloadBase64 = state.accessToken.split('.')[1];
      const decodedPayload = JSON.parse(atob(tokenPayloadBase64));
      
      state.user = {
        id: decodedPayload.id,
        email: decodedPayload.email,
        role: decodedPayload.role
      };
      
      updateUI();
      addLog(`Welcome back! Session restored via auto-login refresh.`, 'system-log');
      setConsoleOutput('AUTO_LOGIN_SUCCESS', data, res.status);
    } else {
      // No active refresh session, display login view
      updateUI();
    }
  } catch (err) {
    console.warn('Auto login failed:', err);
    updateUI();
  }
}

// Run bootstrap when DOM loads
window.addEventListener('DOMContentLoaded', autoLoginOnLoad);
