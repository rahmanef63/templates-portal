# Free Templates portal

This is a separate SvelteKit frontend with a shared Rust catalog. The original Next.js portal and its Convex schema stay at repository root. Run all commands below from this directory. Do not change the production project root or point a build at the entire repository.

The generated starter-origin.json records the original Rust profile and its source commit. It is not a list of later customizations. The seed, copy, images, Brand Kit, guides and standalone image utility originate in the parent repository. Compare the seed against ../data/templates.ts whenever editing the catalog. It contains seven branded sites and Blank Project. The Notion demo is a separate identity and is not substituted for Blank Project.

## Local build and tests

Use Node 24.24+, Bun 1.4.5 or a compatible 1.x release, Rust 1.100.1 with rustfmt, clippy and the wasm32-unknown-unknown standard library. A locally installed Playwright Chromium can be selected using CHROMIUM_PATH. No cloud login is needed. Set PORTAL_EVIDENCE to an isolated output directory for receipts and local screenshots.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run check
cargo fmt --manifest-path backend/Cargo.toml --all -- --check
cargo clippy --manifest-path backend/Cargo.toml --locked --all-targets -- -D warnings
bun run test:api
bun run build:worker
bun run test:wasm
bun run test:worker
```

The Worker build compiles Rust into a server-only WebAssembly module. The Cloudflare adapter imports the compiled module. Each lookup uses a new instance. The input window holds 256 KiB. Responses are bounded to 512 KiB. No HTTP fallback is used for the Worker engine. Test /api/backend/health and the index together. A healthy Worker must report Rust + WebAssembly and return the original catalog in order. A health response alone is insufficient.

The alternative Node adapter uses a native Axum service. Use two separate ports on loopback. The tests start the processes with fresh environments and disposable local data.

```sh
cargo build --manifest-path backend/Cargo.toml --locked
DEPLOY_TARGET=node bun run build
bun run test:adapter
bun run test:portal
```

For development, run bun run dev:api in one shell and RUST_API_URL=http://127.0.0.1:8788 bun run dev in another. The Node and Vercel targets require an independently provisioned native service. Keeping an adapter does not certify that a deploy button is ready. Existing GitHub and demo links are preserved. They are never followed by the test suite. The copied setup instructions concern end users deploying the original templates to their own accounts. Never run those deployment commands as a build step here.

## Data and isolation

Leave PORTAL_CONVEX_URL and PORTAL_ADMIN_ENABLED unset for local staging. The original public seed is explicit in data-catalog-source. A configured but unavailable or invalid content source is marked seed-unavailable. An empty public table is seed-empty. Neither is evidence of a working tenant. If enabled later, only an explicitly approved Convex Free deployment is allowed. Validate the actual project, quotas, callbacks, origin, URL, owner, row projection, concurrent mutation guards and recovery on disposable fixtures first. No secrets, cookies or access tokens go to Rust. No self-hosted endpoint is implicitly trusted.

Public pages are Svelte components. The isolated admin retains a lazy React 19 compatibility layer for existing Convex Auth and mutations. It is offline by default. The shared schema protects forms and public reads. Enforce equivalent authorization and validation at the datastore before allowing remote writes. The original Convex functions are not replaced or deployed by this candidate.

## Deployment limits and recovery

The stage configuration binds no domain, has no public development URL or preview URL and has local bindings only. It sets 50 ms CPU per invocation. This is not an account spend limit. Use the local Worker runtime for verification. Do not expose a preview by changing those flags. Assets are served first. Only original public assets can be placed in static, since asset-first responses bypass application authentication. Immutable cache directives apply only to fingerprinted assets. Dynamic HTML and data use private, no-store. Staging responses and robots disallow indexing. Review the production SEO switch and regenerate the social image from an approved snapshot with node tests/render-og.mjs if the catalog changes.

Before any release, verify a protected environment, production authority, service limits, public routes, dashboard behavior, staging logs without sensitive fields, live links, accessibility, screenshots and rollback on the exact tested revision. Save the existing host target, TTL, Worker route and version. The original custom domain remains unchanged until approval and successful checks. Revert to the previous Worker version or saved route and DNS target if smoke checks fail. Restoring an already paused target will not restore availability. Retain the previous source and private proof. No billing, database migration or third-party service provisioning is included.
