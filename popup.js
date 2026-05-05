const COOKIE_KEYS = [
  'GMAIL_AT',
  'COMPASS',
  'NID',
  'SID',
  '__Secure-1PSID',
  '__Secure-3PSID',
  'HSID',
  'SSID',
  'APISID',
  'SAPISID',
  '__Secure-1PAPISID',
  '__Secure-3PAPISID',
  'OSID',
  '__Secure-OSID',
  '__Host-GMAIL_SCH_GMN',
  '__Host-GMAIL_SCH_GMS',
  '__Host-GMAIL_SCH_GML',
  'SIDCC',
  '__Secure-1PSIDCC',
  '__Secure-3PSIDCC',
  '__Host-GMAIL_SCH'
];

let allRequests = [];
let isCapturing = true;
let sessionData = null;

// Load requests on popup open
chrome.runtime.sendMessage({ type: 'GET_REQUESTS' }, (response) => {
  allRequests = response.requests || [];
  renderRequests();
});

// Load session data
chrome.runtime.sendMessage({ type: 'GET_SESSION_DATA' }, (response) => {
  sessionData = response.sessionData;
  updateSessionStatus();
});

// Listen for new requests
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'REQUEST_CAPTURED' && isCapturing) {
    allRequests.unshift(message.request);
    renderRequests();
  } else if (message.type === 'SESSION_DATA_AVAILABLE') {
    sessionData = message.data;
    updateSessionStatus();
  }
});

// DOM Elements
const clearBtn = document.getElementById('clearBtn');
const pauseBtn = document.getElementById('pauseBtn');
const searchInput = document.getElementById('searchInput');
const typeFilter = document.getElementById('typeFilter');
const requestsBody = document.getElementById('requestsBody');
const requestCount = document.getElementById('requestCount');
const detailsPane = document.getElementById('detailsPane');
const closeDetailsBtn = document.getElementById('closeDetailsBtn');
const exportBtn = document.getElementById('exportBtn');
const viewSessionBtn = document.getElementById('viewSessionBtn');
const sessionIndicator = document.getElementById('sessionIndicator');
const clearSessionBtn = document.getElementById('clearSessionBtn');

// Event Listeners
clearBtn.addEventListener('click', clearRequests);
pauseBtn.addEventListener('click', togglePause);
searchInput.addEventListener('input', renderRequests);
typeFilter.addEventListener('change', renderRequests);
closeDetailsBtn.addEventListener('click', () => {
  detailsPane.style.display = 'none';
});
exportBtn.addEventListener('click', exportRequests);
viewSessionBtn.addEventListener('click', viewSessionData);
clearSessionBtn.addEventListener('click', clearSessionData);

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const tabName = e.target.dataset.tab;
    switchTab(tabName);
  });
});

function clearRequests() {
  chrome.runtime.sendMessage({ type: 'CLEAR_REQUESTS' }, () => {
    allRequests = [];
    renderRequests();
  });
}

function togglePause() {
  isCapturing = !isCapturing;
  pauseBtn.textContent = isCapturing ? 'Pause' : 'Resume';
  pauseBtn.classList.toggle('paused');
}

function renderRequests() {
  let filtered = allRequests;

  // Apply search filter
  const searchTerm = searchInput.value.toLowerCase();
  if (searchTerm) {
    filtered = filtered.filter(r => r.url.toLowerCase().includes(searchTerm));
  }

  // Apply type filter
  const selectedType = typeFilter.value;
  if (selectedType) {
    filtered = filtered.filter(r => r.type === selectedType);
  }

  // Update count
  requestCount.textContent = `${filtered.length} request${filtered.length !== 1 ? 's' : ''}`;

  // Render table
  if (filtered.length === 0) {
    requestsBody.innerHTML = '<tr class="empty"><td colspan="5">No requests found</td></tr>';
    return;
  }

  requestsBody.innerHTML = filtered.map((request, index) => `
    <tr class="request-row" data-request-id="${request.id}" data-index="${index}">
      <td class="status">
        <span class="status-badge status-${getStatusClass(request.status)}">
          ${request.status}
        </span>
      </td>
      <td class="method">${request.method}</td>
      <td class="url" title="${request.url}">
        ${getShortUrl(request.url)}
      </td>
      <td class="type">${request.type}</td>
      <td class="time">${new Date(request.timestamp).toLocaleTimeString()}</td>
    </tr>
  `).join('');

  // Add click listeners
  document.querySelectorAll('.request-row').forEach(row => {
    row.addEventListener('click', () => {
      const index = parseInt(row.dataset.index);
      showDetails(filtered[index]);
    });
  });
}

function getStatusClass(status) {
  if (status === 'pending') return 'pending';
  if (status === 'error') return 'error';
  if (status >= 200 && status < 300) return 'success';
  if (status >= 300 && status < 400) return 'redirect';
  if (status >= 400 && status < 500) return 'client-error';
  if (status >= 500) return 'server-error';
  return 'unknown';
}

function getShortUrl(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname + urlObj.pathname.substring(0, 30);
  } catch {
    return url.substring(0, 50);
  }
}

function showDetails(request) {
  document.getElementById('detailsPane').style.display = 'block';
  document.getElementById('detailUrl').textContent = request.url;
  document.getElementById('detailMethod').textContent = request.method || 'GET';
  document.getElementById('detailStatus').textContent = request.status || 'pending';
  document.getElementById('detailType').textContent = request.type;
  document.getElementById('detailTime').textContent = new Date(request.timestamp).toLocaleString();
  
  // Calculate size if possible (rough estimate)
  const bodySize = request.requestBody ? JSON.stringify(request.requestBody).length : 0;
  const headerSize = (request.requestHeaders || []).reduce((sum, h) => sum + h.name.length + h.value.length + 4, 0);
  document.getElementById('detailSize').textContent = bodySize > 0 ? `${bodySize} bytes` : 'N/A';
  
  // Format request headers for display
  if (request.requestHeaders && request.requestHeaders.length > 0) {
    const requestHeaders = request.requestHeaders
      .map(h => `${h.name}: ${h.value}`)
      .join('\n');
    document.getElementById('requestHeadersContent').textContent = requestHeaders;
  } else {
    document.getElementById('requestHeadersContent').textContent = 'No request headers captured';
  }

  // Format response headers for display
  if (request.responseHeaders && request.responseHeaders.length > 0) {
    const responseHeaders = request.responseHeaders
      .map(h => `${h.name}: ${h.value}`)
      .join('\n');
    document.getElementById('responseHeadersContent').textContent = responseHeaders;
  } else {
    document.getElementById('responseHeadersContent').textContent = 'No response headers captured';
  }

  // Extract and display request cookies from headers
  const requestCookies = extractRequestCookies(request.requestHeaders);
  document.getElementById('requestCookiesContent').textContent = requestCookies;

  // Extract and display response cookies (set-cookie headers)
  const responseCookies = extractResponseCookies(request.responseHeaders);
  document.getElementById('responseCookiesContent').textContent = responseCookies;
  
  // Also try to get cookies from Chrome's cookie store if header cookies are missing
  if (requestCookies === 'No cookies found in request' || requestCookies === 'No request headers found') {
    chrome.runtime.sendMessage(
      { type: 'GET_COOKIES_FOR_REQUEST', requestId: request.id },
      (response) => {
        if (response && response.cookies && response.cookies.length > 0) {
          const cookiesObj = parseChromeCookies(response.cookies);
          document.getElementById('requestCookiesContent').textContent = JSON.stringify(cookiesObj, null, 2);
        }
      }
    );
  }

  // Switch to overview tab by default
  switchTab('overview');
}

function switchTab(tabName) {
  // Hide all tab contents
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  
  // Remove active class from all tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  // Show selected tab content
  const tabContent = document.getElementById(tabName);
  if (tabContent) {
    tabContent.classList.add('active');
  }
  
  // Mark selected tab as active
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Extract cookies from request headers
function extractRequestCookies(requestHeaders) {
  if (!requestHeaders || requestHeaders.length === 0) {
    return 'No request headers found';
  }
  
  const cookieHeader = requestHeaders.find(h => h.name.toLowerCase() === 'cookie');
  if (!cookieHeader) {
    console.log('DEBUG: No cookie header found in request headers');
    console.log('DEBUG: Available headers:', requestHeaders.map(h => h.name).join(', '));
    return 'No cookies found in request';
  }
  
  console.log('DEBUG: Found cookie header, length:', cookieHeader.value.length);
  
  const cookiesObj = parseCookieHeaderToObject(cookieHeader.value);
  return JSON.stringify(cookiesObj, null, 2);
}

function parseCookieHeaderToObject(cookieHeaderValue) {
  const parsed = {};
  cookieHeaderValue.split(';').map(c => c.trim()).filter(c => c).forEach(cookie => {
    const [name, ...valueParts] = cookie.split('=');
    const value = valueParts.join('=');
    if (name) {
      parsed[name] = value;
    }
  });
  const cookies = {};
  COOKIE_KEYS.forEach(key => {
    if (parsed.hasOwnProperty(key)) {
      cookies[key] = parsed[key];
    }
  });
  return cookies;
}

function parseChromeCookies(cookiesArray) {
  const parsed = {};
  cookiesArray.forEach(cookie => {
    if (COOKIE_KEYS.includes(cookie.name)) {
      parsed[cookie.name] = cookie.value;
    }
  });
  const cookies = {};
  COOKIE_KEYS.forEach(key => {
    if (parsed.hasOwnProperty(key)) {
      cookies[key] = parsed[key];
    }
  });
  return cookies;
}

// Extract cookies from response headers (set-cookie)
function extractResponseCookies(responseHeaders) {
  if (!responseHeaders || responseHeaders.length === 0) {
    return 'No response headers found';
  }
  
  const setCookieHeaders = responseHeaders.filter(h => h.name.toLowerCase() === 'set-cookie');
  if (setCookieHeaders.length === 0) {
    return 'No cookies set in response';
  }
  
  return setCookieHeaders.map(header => header.value).join('\n\n');
}

// Export all requests as JSON
function exportRequests() {
  const dataStr = JSON.stringify(allRequests, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `network-requests-${new Date().getTime()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

// Update session status display
function updateSessionStatus() {
  if (sessionData) {
    sessionIndicator.textContent = 'Session data captured ✓';
    sessionIndicator.style.color = '#4CAF50';
    viewSessionBtn.style.display = 'inline-block';
    clearSessionBtn.style.display = 'inline-block';
  } else {
    sessionIndicator.textContent = 'No session data';
    sessionIndicator.style.color = '#666';
    viewSessionBtn.style.display = 'none';
    clearSessionBtn.style.display = 'none';
  }
}

// View session data
function viewSessionData() {
  // Open the session popup in a new tab
  chrome.tabs.create({
    url: chrome.runtime.getURL('session-popup.html')
  });
}

// Clear session data
function clearSessionData() {
  chrome.runtime.sendMessage({ type: 'CLEAR_SESSION_DATA' }, (response) => {
    if (response.success) {
      sessionData = null;
      updateSessionStatus();
    }
  });
}
