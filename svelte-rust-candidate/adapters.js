import vercel from '@sveltejs/adapter-vercel';
import node from '@sveltejs/adapter-node';
import cloudflare from '@sveltejs/adapter-cloudflare';

export function deploymentAdapter() {
	switch (process.env.DEPLOY_TARGET || 'node') {
		case 'cloudflare': return cloudflare({worker: true, remoteBindings: false, persistState: false});
		case 'node': return node();
		case 'vercel': return vercel();
		default: throw Error('Unsupported deployment target.');
	}
}
