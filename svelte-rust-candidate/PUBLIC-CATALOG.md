# Public catalog release

The default build stays in private staging. The Cloudflare-only opt-in serves the eight existing catalog entries with SvelteKit and Rust WASM. It disables the optional Convex adapter even if a runtime variable is present. It needs no credentials, migrations, admin API or outbound requests. A project with a live CMS needs a separate review before using this profile.

From this directory with the locked packages, Node 24.24, Bun 1.4.5 or compatible, Rust with the wasm32-unknown-unknown target and local Playwright Chromium available, run the following commands.

```sh
bun install --frozen-lockfile
bun run check
PORTAL_PUBLIC_CATALOG=1 node scripts/build-worker.mjs
node tests/public-catalog.mjs
```

The browser test accepts CHROMIUM_PATH for a local executable. Output goes to test-results/public unless CATALOG_EVIDENCE is set. The WASM digest pins the reviewed release binary. Rust version or dependency source paths can affect the bytes. Independently validate a changed binary before updating the pin.

Review the complete manifest before uploading. Upload only the runtime JS and WASM modules, static assets and header rules. The only binding is ASSETS. Keep the CPU cap at 50 ms, static files first, workers.dev and version previews disabled. Test by authenticated service binding before adding any route. No script here writes provider settings.

Only successful public pages served from the canonical HTTPS host allow indexing. User responses are private and never stored. Do not advertise a hosted demo until its domain, repository and interactions are verified. The old repository and deployment instructions remain intact.

For a first release preserve the exact old CNAME, TTL, proxy state, existing routes and ownership receipt. Route only the verified host. Roll back a failed release to a previously verified compatible version when available. To restore a previous DNS-only origin, revert its proxy state and release only the newly assigned route after traffic has drained. The old origin may still be paused. Never redirect the portal to a private service.
