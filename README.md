# ISP Movie Website — Starter Package

This is the first deployable foundation, not the finished automatic-import product.

## Included
- Responsive movie catalogue frontend
- Worker API for listing movies
- D1 schema for persistent movie IDs, metadata, server sources, and settings
- Live TV URL setting defaulting to `http://172.19.17.28`

## Important limitations
- No admin authentication or admin CRUD screens are included yet.
- No automatic ISP folder scanner is included yet.
- A public Cloudflare Worker cannot automatically access private ISP addresses such as `172.16.50.14` unless the ISP provides a reachable integration path.
- Only list and stream content you are authorized to distribute.

## Next implementation stages
1. Create a Cloudflare D1 database and put its database ID into `wrangler.jsonc`.
2. Apply `schema.sql`.
3. Deploy the Worker and verify `/api/health`.
4. Build secured admin authentication and movie/server management.
5. Confirm the ISP server's directory-listing protocol and a network integration method before implementing automatic import.
