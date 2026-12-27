import { defineConfig } from 'cf/config';

// Configuration for a local caller. The target is fixed, opt-in and never production.
// No CLI deployment command is included. Do not deploy this caller.
export default defineConfig({
  worker: {
    name:'portal-loopback-probe',
    entrypoint:'./caller.js',
    workersDev:false, previewUrls:false,
    compatibilityDate:'2026-12-01',
    observability:{enabled:false},
    limits:{cpuMs:10},
    env:{
      STAGE:{
        type:'worker', worker:'templates-portal-stage',
        dev:{remote:process.env.CONNECT_PRIVATE_STAGE === 'templates-portal-stage'}
      }
    }
  }
});
