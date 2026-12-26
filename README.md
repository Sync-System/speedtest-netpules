# Speedtest4u

**Speedtest4u** — a free, self-hosted internet speed test. Measures download, upload, ping, jitter, and latency under load (bufferbloat), run entirely against this project's own server, no third-party test infrastructure required.

Live at [speedtest4u.com](https://speedtest4u.com).

## Structure

- `server/` — Express backend: streams the download/upload test payloads, resolves IP/ISP/location, ping endpoint
- `worker/` — Cloudflare Worker: the same measurement endpoints, served from the edge
- `web/` — Preact + Vite + TypeScript frontend: the speed test UI

## Development

```bash
npm install
npm run dev
```

Starts the Express backend on `:8787` and the frontend on `:5173` together.

The local backend measures your own machine, not your internet. For real speeds from a local page, run `npm run dev:live`, which tests against the deployed backend.

To develop against the Worker instead, run `npm run dev -w worker` and `npm run dev -w web` in separate terminals.

## Tests

```bash
npm test
```

## Content

Guides, policies and the FAQ are in `web/src/content/`. Each page is built as a static HTML file, and the sitemap is generated from the same list. Set `contactEmail` in `web/src/content/site.ts` to publish the Contact page.

## Production

```bash
npm run build
npm start
```

Builds the frontend and serves it from the same Express server as the API, single origin.
