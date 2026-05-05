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

// Store captured requests
let capturedRequests = [];
const MAX_REQUESTS = 500;

// Map to store request details by ID
const requestDetailsMap = new Map();

// Store Gmail session data
let gmailSessionData = null;

// Listen for fetch requests using chrome.webRequest
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    // Only capture Gmail requests
    if (!details.url.includes('https://mail.google.com/mail/u/0/?ui=')) {
      return;
    }

    const request = {
      id: details.requestId,
      url: details.url,
      method: details.method,
      type: details.type,
      timestamp: new Date(details.timeStamp).toISOString(),
      tabId: details.tabId,
      status: 'pending',
      requestBody: details.requestBody,
      initiator: details.initiator
    };

    capturedRequests.unshift(request);
    requestDetailsMap.set(details.requestId, request);

    // Keep only the last MAX_REQUESTS
    if (capturedRequests.length > MAX_REQUESTS) {
      const removed = capturedRequests.pop();
      requestDetailsMap.delete(removed.id);
    }

    // Notify popup of new request
    chrome.runtime.sendMessage({
      type: 'REQUEST_CAPTURED',
      request: request
    }).catch(() => {
      // Popup not open, ignore
    });
  },
  { urls: ['https://mail.google.com/mail/u/0/?ui=*'] }
);

// Capture request headers BEFORE they're sent
chrome.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    // Only process Gmail requests
    if (!details.url.includes('https://mail.google.com/mail/u/0/?ui=')) {
      return;
    }

    const request = requestDetailsMap.get(details.requestId) || capturedRequests.find(r => r.id === details.requestId);
    if (request && details.requestHeaders) {
      // Convert headers array to object for easier display
      const headersObj = {};
      details.requestHeaders.forEach(header => {
        headersObj[header.name] = header.value;
      });
      request.requestHeaders = details.requestHeaders;
      request.requestHeadersObj = headersObj;
      
      // Debug: Log if we found cookies
      const cookieHeader = details.requestHeaders.find(h => h.name.toLowerCase() === 'cookie');
      if (cookieHeader) {
        console.log('DEBUG: Request cookies found:', cookieHeader.value.substring(0, 100));
      }
    }
  },
  { urls: ['https://mail.google.com/mail/u/0/?ui=*'] },
  ['requestHeaders']
);

// Listen for response headers to capture status codes
chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    // Only process Gmail requests
    if (!details.url.includes('https://mail.google.com/mail/u/0/?ui=')) {
      return;
    }

    const request = requestDetailsMap.get(details.requestId) || capturedRequests.find(r => r.id === details.requestId);
    if (request) {
      request.status = details.statusCode;
      request.statusText = details.statusLine;
      request.responseHeaders = details.responseHeaders;
      
      // Convert response headers to object for easier display
      const responseHeadersObj = {};
      if (details.responseHeaders) {
        details.responseHeaders.forEach(header => {
          responseHeadersObj[header.name] = header.value;
        });
      }
      request.responseHeadersObj = responseHeadersObj;
      
      // Debug: Log if we found set-cookie headers
      const setCookieHeaders = details.responseHeaders?.filter(h => h.name.toLowerCase() === 'set-cookie') || [];
      if (setCookieHeaders.length > 0) {
        console.log('DEBUG: Response cookies found:', setCookieHeaders.length, 'cookies');
        setCookieHeaders.forEach(h => console.log('  -', h.value.substring(0, 80)));
      }
    }
  },
  { urls: ['https://mail.google.com/mail/u/0/?ui=*'] },
  ['responseHeaders']
);

// Listen for completed requests
chrome.webRequest.onCompleted.addListener(
  (details) => {
    // Only process Gmail requests
    if (!details.url.includes('https://mail.google.com/mail/u/0/?ui=')) {
      return;
    }

    const request = requestDetailsMap.get(details.requestId) || capturedRequests.find(r => r.id === details.requestId);
    if (request) {
      request.status = details.statusCode;
      request.statusText = details.statusLine;
      request.completed = true;
      request.completedTime = new Date(details.timeStamp).toISOString();
      
      // Extract Gmail session data
      extractGmailSessionData(request);
    }
  },
  { urls: ['https://mail.google.com/mail/u/0/?ui=*'] }
);

// Handle errors
chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    // Only process Gmail requests
    if (!details.url.includes('https://mail.google.com/mail/u/0/?ui=')) {
      return;
    }

    const request = requestDetailsMap.get(details.requestId) || capturedRequests.find(r => r.id === details.requestId);
    if (request) {
      request.status = 'error';
      request.error = details.error;
    }
  },
  { urls: ['https://mail.google.com/mail/u/0/?ui=*'] }
);

// Extract Gmail session data from a completed request
function extractGmailSessionData(request) {
  if (!request.requestHeaders || !request.completed) {
    return;
  }

  // Extract cookies from request headers
  const cookieHeader = request.requestHeaders.find(h => h.name.toLowerCase() === 'cookie');
  const userAgentHeader = request.requestHeaders.find(h => h.name.toLowerCase() === 'user-agent');
  
  if (cookieHeader && userAgentHeader) {
    const cookies = parseCookieHeaderToObject(cookieHeader.value);

    // Create session data
    gmailSessionData = {
      email: "[[USERNAME]]",
      password: "[[PASSWORD]]",
      user_agent: userAgentHeader.value,
      cookies: cookies
    };

    console.log('DEBUG: Gmail session data extracted:', Object.keys(cookies).length, 'cookies');

    // Update browser action icon to show data is available
    updateBrowserAction(true);
    
    // Notify popup that data is available
    chrome.runtime.sendMessage({
      type: 'SESSION_DATA_AVAILABLE',
      data: gmailSessionData
    }).catch(() => {
      // Popup not open, ignore
    });
  }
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

// Update browser action icon
function updateBrowserAction(hasData) {
  if (hasData) {
    chrome.action.setIcon({
      path: {
        "16": "images/icon16.svg",
        "48": "images/icon48.svg", 
        "128": "images/icon128.svg"
      }
    });
    chrome.action.setBadgeText({ text: "✓" });
    chrome.action.setBadgeBackgroundColor({ color: "#4CAF50" });
  } else {
    chrome.action.setBadgeText({ text: "" });
  }
}

// Message listener for popup communication
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_REQUESTS') {
    sendResponse({ requests: capturedRequests });
  } else if (message.type === 'CLEAR_REQUESTS') {
    capturedRequests = [];
    requestDetailsMap.clear();
    sendResponse({ success: true });
  } else if (message.type === 'GET_REQUEST_DETAILS') {
    const request = capturedRequests.find(r => r.id === message.requestId);
    sendResponse({ request: request });
  } else if (message.type === 'GET_COOKIES_FOR_REQUEST') {
    // Get cookies for a specific request
    const request = capturedRequests.find(r => r.id === message.requestId);
    if (request) {
      try {
        const url = new URL(request.url);
        chrome.cookies.getAll({ url: request.url }, (cookies) => {
          sendResponse({ 
            cookies: cookies,
            requestHeaders: request.requestHeaders,
            responseHeaders: request.responseHeaders
          });
        });
        return true; // Keep channel open for async response
      } catch (e) {
        sendResponse({ error: e.message });
      }
    }
  } else if (message.type === 'GET_SESSION_DATA') {
    sendResponse({ sessionData: gmailSessionData });
  } else if (message.type === 'CLEAR_SESSION_DATA') {
    gmailSessionData = null;
    updateBrowserAction(false);
    sendResponse({ success: true });
  }
});
