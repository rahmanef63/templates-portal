// Validate the opt-in config locally, without starting the CLI, logging in or resolving bindings.
import { CloudflareConfigSchema } from '@cloudflare/config';
import assert from 'node:assert/strict';
const results=[];
for(const value of ['','unrelated','templates-portal-stage']){
  process.env.CONNECT_PRIVATE_STAGE=value;
  const {default:config}=await import('./private-caller/cloudflare.config.ts?variant='+results.length);
  const {worker} = CloudflareConfigSchema.parse(config);
  const remote=value==='templates-portal-stage';
  assert.deepEqual(worker.env,{STAGE:{type:'worker',worker:'templates-portal-stage',dev:{remote}}});
  assert.equal(worker.entrypoint,'./caller.js');
  assert.equal(worker.workersDev,false);
  assert.equal(worker.previewUrls,false);
  assert.equal(worker.observability.enabled,false);
  assert.ok(!worker.domains && !worker.routes && !worker.triggers);
  results.push({input:value||'default',remote});
}
console.log(JSON.stringify(results));
