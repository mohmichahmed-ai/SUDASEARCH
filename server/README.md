# SUDASEARCH API (Render Web Service)

This folder contains the server-side Tavily integration. It is intentionally separate from the Vite frontend.

## Render service settings

Create a **Web Service** from this same GitHub repository:

- Name: `sudasearch-api`
- Branch: `feature/tavily-backend` for the isolated test deployment (do not merge into `main` yet)
- Root Directory: `server`
- Runtime: `Node`
- Build Command: `npm install`
- Start Command: `npm start`
- Instance type: Free (if currently offered; do not add a payment method or upgrade)

Add these environment variables in the Web Service settings:

- `TAVILY_API_KEY`: the secret copied from Tavily (enter it directly in Render; never commit it)
- `ALLOWED_ORIGINS`: `https://sudasearch.onrender.com`

The API exposes `GET /health` and `POST /api/search`.

## Frontend configuration

In the existing Render Static Site service, set the build-time environment variable:

- `VITE_API_BASE_URL`: the public URL assigned to the new API Web Service, without a trailing slash.

Then trigger a new frontend deploy.

## Local development

Run the API from this directory with `npm start` (port 8787 by default), and run the Vite frontend separately. Vite proxies `/api` requests to `http://localhost:8787`.

## Security and limits

- Tavily credentials are read only from the server environment.
- The API limits each client address to 20 searches per minute and each query to 400 characters.
- Search uses Tavily's basic depth and returns at most 8 source results per request.
- No AI answer synthesis is enabled; the current UI displays sourced search results.
- Render Free Web Services may sleep when idle. Check current Render limits before creating the service; do not select a paid instance.
