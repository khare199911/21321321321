# URL Shortener

A simple URL shortener API built with [Hono](https://hono.dev).

## Features

- **Create** short URLs from long URLs
- **Redirect** from short codes to original URLs
- **Track** click counts for each short URL
- **Delete** short URLs
- **Frontend** UI for managing shortened URLs

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/shorten` | Create a short URL |
| `GET` | `/api/urls` | List all URLs with click counts |
| `GET` | `/api/urls/:shortCode` | Get stats for a specific URL |
| `DELETE` | `/api/urls/:shortCode` | Delete a short URL |
| `GET` | `/:shortCode` | Redirect to original URL |
| `GET` | `/` | Frontend UI |

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## Usage

### Create a short URL

```bash
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/honojs/hono"}'
```

### Get all URLs

```bash
curl http://localhost:3000/api/urls
```

### Visit a short URL

Open `http://localhost:3000/<shortCode>` in your browser to be redirected.
