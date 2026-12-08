// Adapted from virgoone/meme packages/auth/src/server.ts; see NOTICE.
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { withBerth } from '@evumi/better-auth-berth';
import { db } from '../db';
import * as schema from '../db/schema';
import { isAdmin } from './access';
export const auth = betterAuth(withBerth({
 baseURL: process.env.BETTER_AUTH_URL || process.env.BERTH_PUBLIC_URL || 'http://localhost:3121',
 secret: process.env.BETTER_AUTH_SECRET,
 database: drizzleAdapter(db,{provider:'sqlite',schema}),
 user: { additionalFields: { role: { type:'string', defaultValue:'user', input:false } } },
 plugins: [emailOTP({ otpLength:6, expiresIn:600, allowedAttempts:3, async sendVerificationOTP({email,otp}) {
  if (!process.env.RESEND_API_KEY) { if(process.env.NODE_ENV === 'development') { console.info(`[development OTP] ${email}: ${otp}`); return; } throw new Error('Email delivery is not configured'); }
  if(!process.env.EMAIL_FROM) throw new Error('EMAIL_FROM is required');
  const response = await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.EMAIL_FROM,to:email,subject:'Your sign-in code',text:`Your sign-in code is ${otp}. It expires in 10 minutes.`}),signal:AbortSignal.timeout(10000)});
  if(!response.ok) throw new Error('Email delivery failed');
 }})]
}));
export async function requireAdmin(headers: Headers) {
 const session = await auth.api.getSession({headers});
 if(!session || !isAdmin(session.user.email,session.user.emailVerified)) throw new Response('Administrator access required',{status:403,headers:{'Cache-Control':'no-store'}});
 return session;
}
