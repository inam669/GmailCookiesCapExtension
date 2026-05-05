let sessionData = null;

// Load session data on popup open
chrome.runtime.sendMessage({ type: 'GET_SESSION_DATA' }, (response) => {
  sessionData = response.sessionData;
  displaySessionData();
});

// Listen for new session data
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'SESSION_DATA_AVAILABLE') {
    sessionData = message.data;
    displaySessionData();
  }
});

// DOM Elements
const copyBtn = document.getElementById('copyBtn');
const sessionContent = document.getElementById('sessionContent');

// Event Listeners
copyBtn.addEventListener('click', copyToClipboard);

function displaySessionData() {
  if (!sessionData) {
    sessionContent.innerHTML = '<div class="no-data">No session data captured yet. Visit Gmail and make some requests.</div>';
    copyBtn.style.display = 'none';
    return;
  }

  copyBtn.style.display = 'block';

  // Format JSON with syntax highlighting
  const formattedJson = syntaxHighlight(JSON.stringify(sessionData, null, 2));
  sessionContent.innerHTML = formattedJson;
}

function syntaxHighlight(json) {
  json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, function (match) {
    let cls = 'json-number';
    if (/^"/.test(match)) {
      if (/:$/.test(match)) {
        cls = 'json-key';
      } else {
        cls = 'json-string';
      }
    } else if (/true|false/.test(match)) {
      cls = 'json-boolean';
    }
    return '<span class="' + cls + '">' + match + '</span>';
  });
}

function copyToClipboard() {
  if (!sessionData) return;

  const jsonText = JSON.stringify(sessionData, null, 2);
  navigator.clipboard.writeText(jsonText).then(() => {
    // Show feedback
    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    copyBtn.style.background = '#2e7d32';
    setTimeout(() => {
      copyBtn.textContent = originalText;
      copyBtn.style.background = '#4CAF50';
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy: ', err);
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = jsonText;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);

    const originalText = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    copyBtn.style.background = '#2e7d32';
    setTimeout(() => {
      copyBtn.textContent = originalText;
      copyBtn.style.background = '#4CAF50';
    }, 2000);
  });
}