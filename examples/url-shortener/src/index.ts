import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'

interface UrlEntry {
  originalUrl: string
  shortCode: string
  clicks: number
  createdAt: string
}

const urlStore = new Map<string, UrlEntry>()

function generateShortCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

const app = new Hono()

app.use('/api/*', cors())

// Serve static frontend
app.use('/static/*', serveStatic({ root: './' }))

// API: Create a short URL
app.post('/api/shorten', async (c) => {
  const body = await c.req.json<{ url: string }>()
  const originalUrl = body.url

  if (!originalUrl) {
    return c.json({ error: 'URL is required' }, 400)
  }

  try {
    new URL(originalUrl)
  } catch {
    return c.json({ error: 'Invalid URL format' }, 400)
  }

  let shortCode = generateShortCode()
  while (urlStore.has(shortCode)) {
    shortCode = generateShortCode()
  }

  const entry: UrlEntry = {
    originalUrl,
    shortCode,
    clicks: 0,
    createdAt: new Date().toISOString(),
  }

  urlStore.set(shortCode, entry)

  return c.json({
    shortCode,
    shortUrl: `http://localhost:3000/${shortCode}`,
    originalUrl,
  }, 201)
})

// API: List all URLs with click counts
app.get('/api/urls', (c) => {
  const urls = Array.from(urlStore.values())
  return c.json({ urls, total: urls.length })
})

// API: Get stats for a specific short URL
app.get('/api/urls/:shortCode', (c) => {
  const shortCode = c.req.param('shortCode')
  const entry = urlStore.get(shortCode)

  if (!entry) {
    return c.json({ error: 'Short URL not found' }, 404)
  }

  return c.json(entry)
})

// API: Delete a short URL
app.delete('/api/urls/:shortCode', (c) => {
  const shortCode = c.req.param('shortCode')

  if (!urlStore.has(shortCode)) {
    return c.json({ error: 'Short URL not found' }, 404)
  }

  urlStore.delete(shortCode)
  return c.json({ message: 'URL deleted successfully' })
})

// Serve frontend at root
app.get('/', (c) => {
  return c.html(frontendHtml)
})

// Redirect short URL and track clicks
app.get('/:shortCode', (c) => {
  const shortCode = c.req.param('shortCode')
  const entry = urlStore.get(shortCode)

  if (!entry) {
    return c.json({ error: 'Short URL not found' }, 404)
  }

  entry.clicks++
  return c.redirect(entry.originalUrl, 302)
})

const frontendHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>URL Shortener - Powered by Hono</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding: 40px 20px;
    }
    .container {
      background: white;
      border-radius: 16px;
      padding: 40px;
      max-width: 700px;
      width: 100%;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    h1 {
      text-align: center;
      color: #333;
      margin-bottom: 8px;
      font-size: 2em;
    }
    .subtitle {
      text-align: center;
      color: #888;
      margin-bottom: 30px;
      font-size: 0.95em;
    }
    .input-group {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
    }
    input[type="url"] {
      flex: 1;
      padding: 14px 18px;
      border: 2px solid #e0e0e0;
      border-radius: 10px;
      font-size: 16px;
      transition: border-color 0.2s;
      outline: none;
    }
    input[type="url"]:focus { border-color: #667eea; }
    button {
      padding: 14px 28px;
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
      border: none;
      border-radius: 10px;
      font-size: 16px;
      cursor: pointer;
      transition: transform 0.1s, opacity 0.2s;
      font-weight: 600;
    }
    button:hover { opacity: 0.9; transform: scale(1.02); }
    button:active { transform: scale(0.98); }
    .result {
      background: #f0f4ff;
      border: 1px solid #d0d8f0;
      border-radius: 10px;
      padding: 16px;
      margin-bottom: 20px;
      display: none;
    }
    .result.show { display: block; }
    .result a {
      color: #667eea;
      font-weight: 600;
      word-break: break-all;
    }
    .result .copy-btn {
      display: inline-block;
      padding: 6px 14px;
      font-size: 13px;
      margin-left: 10px;
      background: #667eea;
      border-radius: 6px;
    }
    .error {
      background: #fff0f0;
      border: 1px solid #f0d0d0;
      color: #c00;
      border-radius: 10px;
      padding: 14px;
      margin-bottom: 20px;
      display: none;
    }
    .error.show { display: block; }
    h2 {
      color: #333;
      margin: 30px 0 16px;
      font-size: 1.3em;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      text-align: left;
      padding: 12px;
      border-bottom: 1px solid #eee;
      font-size: 14px;
    }
    th { color: #666; font-weight: 600; text-transform: uppercase; font-size: 12px; }
    td a { color: #667eea; text-decoration: none; }
    td a:hover { text-decoration: underline; }
    .clicks-badge {
      background: #667eea;
      color: white;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 600;
    }
    .empty-state {
      text-align: center;
      color: #aaa;
      padding: 30px;
      font-style: italic;
    }
    .delete-btn {
      padding: 4px 12px;
      font-size: 12px;
      background: #e74c3c;
      border-radius: 6px;
    }
    .refresh-btn {
      padding: 8px 18px;
      font-size: 13px;
      background: #555;
      border-radius: 6px;
      margin-bottom: 10px;
    }
    .original-url {
      max-width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>URL Shortener</h1>
    <p class="subtitle">Powered by Hono</p>

    <div class="input-group">
      <input type="url" id="urlInput" placeholder="https://example.com/very-long-url..." />
      <button onclick="shortenUrl()">Shorten</button>
    </div>

    <div class="error" id="error"></div>
    <div class="result" id="result"></div>

    <h2>Shortened URLs</h2>
    <button class="refresh-btn" onclick="loadUrls()">Refresh</button>
    <div id="urlList"></div>
  </div>

  <script>
    async function shortenUrl() {
      const input = document.getElementById('urlInput');
      const url = input.value.trim();
      const errorEl = document.getElementById('error');
      const resultEl = document.getElementById('result');

      errorEl.classList.remove('show');
      resultEl.classList.remove('show');

      if (!url) {
        errorEl.textContent = 'Please enter a URL';
        errorEl.classList.add('show');
        return;
      }

      try {
        const res = await fetch('/api/shorten', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url })
        });
        const data = await res.json();

        if (!res.ok) {
          errorEl.textContent = data.error || 'Something went wrong';
          errorEl.classList.add('show');
          return;
        }

        resultEl.innerHTML =
          '<strong>Short URL:</strong> ' +
          '<a href="' + data.shortUrl + '" target="_blank">' + data.shortUrl + '</a>' +
          '<button class="copy-btn" onclick="copyToClipboard(\\'' + data.shortUrl + '\\')">Copy</button>';
        resultEl.classList.add('show');
        input.value = '';
        loadUrls();
      } catch (err) {
        errorEl.textContent = 'Failed to shorten URL. Please try again.';
        errorEl.classList.add('show');
      }
    }

    function copyToClipboard(text) {
      navigator.clipboard.writeText(text).then(() => {
        alert('Copied to clipboard!');
      });
    }

    async function deleteUrl(shortCode) {
      await fetch('/api/urls/' + shortCode, { method: 'DELETE' });
      loadUrls();
    }

    async function loadUrls() {
      try {
        const res = await fetch('/api/urls');
        const data = await res.json();

        const container = document.getElementById('urlList');

        if (data.urls.length === 0) {
          container.innerHTML = '<p class="empty-state">No shortened URLs yet. Create one above!</p>';
          return;
        }

        let html = '<table><thead><tr><th>Short Code</th><th>Original URL</th><th>Clicks</th><th>Created</th><th></th></tr></thead><tbody>';

        data.urls.forEach(function(u) {
          const shortUrl = 'http://localhost:3000/' + u.shortCode;
          const date = new Date(u.createdAt).toLocaleString();
          html += '<tr>' +
            '<td><a href="' + shortUrl + '" target="_blank">' + u.shortCode + '</a></td>' +
            '<td class="original-url" title="' + u.originalUrl + '">' + u.originalUrl + '</td>' +
            '<td><span class="clicks-badge">' + u.clicks + '</span></td>' +
            '<td>' + date + '</td>' +
            '<td><button class="delete-btn" onclick="deleteUrl(\\'' + u.shortCode + '\\')">Delete</button></td>' +
            '</tr>';
        });

        html += '</tbody></table>';
        container.innerHTML = html;
      } catch (err) {
        document.getElementById('urlList').innerHTML = '<p class="empty-state">Failed to load URLs</p>';
      }
    }

    document.getElementById('urlInput').addEventListener('keypress', function(e) {
      if (e.key === 'Enter') shortenUrl();
    });

    loadUrls();
  </script>
</body>
</html>`

console.log('URL Shortener starting on http://localhost:3000')

serve({
  fetch: app.fetch,
  port: 3000,
}, (info) => {
  console.log('Server is running on http://localhost:' + info.port)
})
