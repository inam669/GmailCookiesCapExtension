# Gmail Session Capture Extension

A specialized browser extension that captures Gmail session data including cookies and user agent for session management and automation purposes.

**Author:** Inam Ulhaq

**Email:** ulhaqinam737@gmail.com

> This extension is developed only for educational purposes and is a solo private project.

## Features

- **Gmail-Focused**: Only captures requests to `https://mail.google.com/mail/u/0/?ui=*` URLs
- **Session Data Extraction**: Automatically extracts cookies and user agent from Gmail requests
- **JSON Export**: Creates structured JSON with email, password placeholders, user agent, and all cookies
- **Visual Indicators**: Browser action icon shows green checkmark when session data is captured
- **Session Viewer**: Dedicated popup to view formatted JSON with syntax highlighting
- **One-Click Copy**: Copy complete session data to clipboard
- **Real-time Monitoring**: Captures Gmail requests as they happen
- **Request Details**: View complete request/response headers and cookies
- **Session Management**: Clear/reset captured session data

## Installation

### Chrome/Edge

1. Clone or download this repository
2. Open Chrome/Edge and go to `chrome://extensions/` or `edge://extensions/`
3. Enable "Developer mode" (toggle in the top right)
4. Click "Load unpacked"
5. Select the folder containing this extension
6. The extension should now appear in your browser toolbar

## Usage

### Capturing Gmail Session Data

1. **Login to Gmail**: Visit https://mail.google.com and log in to your account
2. **Make Requests**: Navigate around Gmail (check emails, compose, etc.) to generate requests
3. **Watch for Indicator**: Look for green checkmark (✓) on the extension icon
4. **View Session Data**: Click extension icon → "View Session" button
5. **Copy JSON**: Use the "Copy JSON" button to copy the complete session data

### Session Data Structure

The extension captures data in this JSON format:

```json
{
  "email": "[[USERNAME]]",
  "password": "[[PASSWORD]]",
  "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36...",
  "cookies": {
    "GMAIL_AT": "AF6bupPzLqrs4-FqZ0DiU1b3UGmcux4Glw",
    "COMPASS": "gmail_ps=CrMBAAlriVcK0T1yE2WpNKEIe64RKt5uyn27BSy9M2rT...",
    "SID": "g.a0009gjFhbmjKqvwV90iPgL7yba1ZmmXHxYXdU3hRDmCRdTBh1D9Fqx3rT6MRU1HpvdAEu20xwACgYKAX0SARUSFQHGX2MiCGItJFBsRnZvaXTmALnSPxoVAUF8yKoXOjQodEVu8gUSeoW44af10076",
    // ... all Gmail cookies
  }
}
```

### Extension Interface

#### Main Popup
- **Request Count**: Shows number of captured Gmail requests
- **Session Status**: Displays "Session data captured ✓" when data is available
- **View Session**: Button to open the JSON viewer
- **Clear**: Button to reset session data
- **Request Table**: Shows captured Gmail requests with status, method, URL, type, and time

#### Request Details
Click any request to see:
- **Overview**: Basic request information
- **Cookies**: Request cookies (sent) and response cookies (set)
- **Request Headers**: All headers sent with the request
- **Response Headers**: All headers received from the server

#### Session Data Viewer
- **Syntax Highlighted JSON**: Color-coded JSON display
- **Copy Button**: One-click copy to clipboard
- **Auto-Update**: Refreshes when new session data is captured

## Permissions

This extension requires the following permissions:

- `webRequest`: To intercept Gmail network requests
- `cookies`: To access and extract cookie data
- `storage`: To store captured session data
- `tabs`: To identify which tab made the request
- `<all_urls>`: To capture requests from Gmail

## Technical Details

- **Manifest V3**: Uses modern Chrome extension APIs
- **Service Worker**: Background processing for request interception
- **Filtered URLs**: Only monitors `https://mail.google.com/mail/u/0/?ui=*` patterns
- **Cookie Extraction**: Parses Cookie headers and extracts individual cookie values
- **User Agent Capture**: Extracts User-Agent header from requests
- **JSON Formatting**: Creates structured session data for automation use

## Troubleshooting

### No Session Data Captured
- Ensure you're logged into Gmail
- Make some requests (navigate, refresh, send emails)
- Check browser console for any errors
- Try reloading the extension

### Extension Not Loading
- Verify all files are present in the extension folder
- Check that manifest.json is valid JSON
- Ensure you're loading the correct folder in Developer mode

### Cookies Not Showing
- Gmail may block some header access for security
- The extension uses multiple methods to capture cookies
- Check the browser console for debug messages

### Status Codes
- **Green**: 2xx (Success)
- **Blue**: 3xx (Redirect)
- **Yellow**: Pending requests
- **Orange**: 4xx (Client errors)
- **Red**: 5xx (Server errors) or network errors

### Filters
- **Search**: Type to filter requests by URL
- **Type Filter**: Select a specific request type to view only those requests

### Buttons
- **Clear**: Remove all captured requests
- **Pause**: Stop capturing requests (helpful to freeze the list for inspection)

### Details Pane Tabs

When you click on a request, a details pane opens at the bottom with three tabs:

1. **Overview** - Quick summary of the request:
   - URL
   - HTTP Method (GET, POST, etc.)
   - Response Status Code
   - Request Type
   - Timestamp
   - Approximate Size

2. **Request Headers** - All HTTP headers sent in the request:
   - Standard headers (User-Agent, Accept, etc.)
   - Custom headers
   - Authorization headers
   - Content headers
   - Cookies

3. **Response Headers** - All HTTP headers returned by the server:
   - Server information
   - Content-Type and encoding
   - Cache control directives
   - Set-Cookie headers
   - Custom response headers

## Permissions

This extension requires the following permissions to function:

- `webRequest`: To intercept and monitor network requests
- `storage`: To store captured request data
- `tabs`: To identify which tab made the request
- `<all_urls>`: To capture requests from all websites

## Technical Details

### Files

- **manifest.json**: Extension configuration and permissions
- **background.js**: Service worker that captures network requests using Chrome APIs
- **popup.html**: User interface for viewing captured requests
- **popup.js**: UI logic and request filtering
- **styles.css**: UI styling

### How It Works

1. The background service worker listens to `chrome.webRequest` events
2. When a request is initiated, it captures:
   - Request ID, URL, HTTP method, request type
   - Timestamp and Tab ID
   - Request body information
3. Before headers are sent (`onBeforeSendHeaders`), it captures:
   - All HTTP request headers (User-Agent, Authorization, Cookies, custom headers, etc.)
4. When response headers are received (`onHeadersReceived`), it captures:
   - Response status code and status text
   - All response headers (Server, Content-Type, Set-Cookie, Cache-Control, etc.)
5. On completion (`onCompleted`), it updates the status
6. On errors (`onErrorOccurred`), it marks the request as errored
7. Data is stored in memory (up to 500 recent requests)
8. The popup communicates with the background script to display captured requests with full header details

## Limitations

- Requests are stored in memory only; they will be lost when the browser closes or the extension is reloaded
- Some system requests or browser internal requests may not be captured
- Response bodies are not captured (only headers) for privacy and performance reasons
- Request bodies are captured but displayed as raw objects
- Some sensitive headers may be filtered by the browser for security reasons
- HTTP/2 pseudo-headers (`:authority`, `:method`, `:path`, `:scheme`) are converted to standard HTTP headers in the capture process
- Extension works on public websites but may have limited access on certain restricted sites or local file URLs

## Future Enhancements

Potential improvements for future versions:

- [ ] Export captured requests to HAR format
- [ ] Persistent storage of requests (localStorage or IndexedDB)
- [ ] Response body inspection
- [ ] Request/response timing analysis
- [ ] Ability to replay requests
- [ ] Advanced filtering and sorting
- [ ] Request body inspection
- [ ] WebSocket message capture

## Troubleshooting

### Extension not capturing requests?

1. Ensure "Developer mode" is enabled in `chrome://extensions/`
2. Check that the extension has the necessary permissions
3. Try refreshing the page after the extension is loaded
4. Verify the extension is not paused (check the "Pause" button)

### Too many requests?

Click "Clear" to remove all requests, or use the search/filter functionality to focus on specific requests.

### Extension icon not showing?

The extension may be hidden. Click the puzzle icon in Chrome's toolbar and pin the Network Request Capture extension.

## License

This extension is provided as-is for educational and personal use.

## Support

For issues or suggestions, please check the code comments in the source files or review the extension's operation in your browser's developer tools.
