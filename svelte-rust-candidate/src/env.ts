import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  RUST_API_URL: { schema: (value) => value },
  PORTAL_CONVEX_URL: { schema: (value) => value },
  PORTAL_ADMIN_ENABLED: { schema: (value) => value }
});
