// Local build only. No CLI deployment, route creation or credential discovery.
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const target='wasm32-unknown-unknown';
const env={ ...process.env, DEPLOY_TARGET:'cloudflare', CF_TELEMETRY_DISABLED:'1', DO_NOT_TRACK:'1',
	CARGO_PROFILE_RELEASE_OPT_LEVEL:'s', CARGO_PROFILE_RELEASE_CODEGEN_UNITS:'1', CARGO_PROFILE_RELEASE_STRIP:'symbols' };
const options={env,stdio:'inherit'};
execFileSync('cargo',['build','--manifest-path','backend/Cargo.toml','--lib','--target',target,'--release','--locked'],options);
copyFileSync(join(env.CARGO_TARGET_DIR || 'backend/target',target,'release/starter_api.wasm'),'src/lib/server/backend/catalog.wasm');
execFileSync('bun',['run','build'],options);
await import('./finalize-worker.mjs');
if (env.PORTAL_PUBLIC_CATALOG === '1') await import('./finalize-catalog.mjs');
