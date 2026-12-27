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
