import { createBerthDrizzle } from '@evumi/better-auth-berth/drizzle';
import * as schema from './schema';
export const db = createBerthDrizzle({ env: { ...process.env, LIBSQL_URL: process.env.LIBSQL_URL || 'file:local.db' }, schema });
