import { z } from 'zod';

export const backendHealth = z.object({
	ok: z.literal(true),
	stack: z.literal('Rust + Axum'),
	version: z.string().min(1).max(64)
});
