import { health } from '#lib/server/backend/engine.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => health();
