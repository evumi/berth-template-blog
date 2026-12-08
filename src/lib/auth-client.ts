// Adapted from virgoone/meme packages/auth/src/client.ts; see NOTICE.
import { createAuthClient } from 'better-auth/react';
import { emailOTPClient } from 'better-auth/client/plugins';
export const authClient = createAuthClient({plugins:[emailOTPClient()]});
