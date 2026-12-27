// Local development only. Never forward the probe credential, cookies or a caller-supplied URL.
const allowed = new Set(['/','/api/backend/health','/t/agency-studio-os','/thumbs/agency-studio-os.webp','/robots.txt']);
export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.hostname !== '127.0.0.1' || !env.NONCE || request.headers.get('x-probe') !== env.NONCE)
      return new Response(null, {status:403});
    if (request.method !== 'GET') return new Response(null,{status:405});
    if (u.search || !allowed.has(u.pathname)) return new Response(null,{status:404});
    if (!env.STAGE) return new Response(null,{status:503});
    const r = await env.STAGE.fetch(new Request('https://catalog.invalid'+u.pathname,{redirect:'manual'}));
    const headers = new Headers(r.headers);
    headers.delete('set-cookie');
    headers.delete('location');
    headers.set('cache-control','private, no-store');
    headers.set('x-robots-tag','noindex, nofollow');
    return new Response(r.body,{status:r.status,headers});
  }
};
