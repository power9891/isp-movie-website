# CINESTRX

CINESTRX is a Cloudflare Workers + D1 movie catalogue for ISP-authorized media sources.

## Current features
- Public movie catalogue and Live TV setting
- Password-protected admin panel, movie CRUD, theme manager and website settings
- Source Manager for approved HTML directory listings
- Connection test and manual directory scan
- Hourly scheduled scans for enabled sources
- Video filename parsing, year extraction, stable fingerprint deduplication and multiple source links
- Scan run history and per-source error reporting

## D1 migrations
The initial database may already have been created by applying `schema.sql`. The baseline migration uses `CREATE TABLE IF NOT EXISTS`, so it can safely establish Wrangler's migration history against that existing schema. Apply migrations once:

```bash
npx wrangler d1 migrations apply isp-movie-website-db --remote
```

Do not apply `migrations/0002_catalog_auto_import.sql` manually if using the Wrangler migration command; Wrangler applies it in order.

## Source scanning requirements and limits
- The scanner currently supports ordinary HTTP/HTTPS HTML directory listings with links to folders and video files.
- It does not yet parse JavaScript-only file managers, proprietary APIs, FTP/SFTP, authenticated indexes, or undocumented endpoints.
- MovieHaat main site, its published `/Upload/` directory endpoint, and the ISP source are seeded by migration 0002. The scanner checks only `moviehaat.net`, `www.moviehaat.net`, `cdn2.moviehaat.net:8080` and RFC1918 private IPv4 source addresses. Source links are restricted to the configured source origin and directory path.
- A public Cloudflare Worker may not be able to route to private ISP addresses such as `172.16.50.14`. If the connection test fails, the ISP must provide an approved reachable API or network integration path. Do not interpret a failed scan as an empty catalogue.
- Hourly Cron is configured. Scans only run for enabled sources and record errors if a source cannot be reached.
- Imported records contain filenames, inferred title/year/category, and direct file URLs. Posters, full metadata and YouTube trailer discovery are not yet automatically enriched.
- The scanner indexes file links only; it does not download or proxy movie files. Only import and distribute content that the source owner authorizes.

## Deployment
Cloudflare is connected to the GitHub repository for Worker deployment. After pushing code, check the Worker deployment status and `/api/health`. D1 schema migrations are separate from Worker code deployment and must be applied to the remote D1 database.


## Experimental Cloudflare Pages deployment

The `pages-adaptation` branch contains a separate Pages Advanced Mode build. It bundles the existing Worker entry point into `dist/_worker.js` and copies the existing `public/` site into `dist/`. It does not change the default `main` branch or the existing Worker deployment.

For the Pages project, use:
- Production branch: `pages-adaptation`
- Build command: `npm run pages:build`
- Build output directory: `dist`
- Root directory: `/` (repository root)
- Framework preset: `None`

Before treating Pages as production-ready, configure these bindings in the Pages project's Settings:
- D1 database binding: variable name `DB`, database `isp-movie-website-db` (same existing database; do not create or migrate a new database).
- Secret `ADMIN_PASSWORD`: use the same existing Worker secret value.
- Optional secrets `TMDB_API_KEY`, `RESEND_API_KEY` and variable `RESEND_FROM_EMAIL`, matching the existing Worker configuration where those features are used.

Pages Advanced Mode provides the `ASSETS` binding automatically. Verify public catalogue, admin login, movie requests, admin APIs, and all static admin pages before directing users to the Pages URL.

Pages does not replace the existing Worker's Cron Trigger. Keep the original `isp-movie-website` Worker deployed with its existing scheduled trigger; it continues scheduled catalogue/source work against the same D1 database. Do not disable or delete the original Worker during Pages testing.

This branch is experimental until a successful Cloudflare Pages build and end-to-end verification are confirmed.
