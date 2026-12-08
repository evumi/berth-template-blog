import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server';
import { and, count, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { post } from '../db/schema';
import { requireAdmin } from './auth';
import { plainText, slugify, validateContent } from '../lib/content';
export function site(){ return {name:process.env.SITE_NAME||'Fieldnotes',description:process.env.SITE_DESCRIPTION||'Notes on making things, paying attention, and the web.',url:process.env.BERTH_PUBLIC_URL||process.env.BETTER_AUTH_URL||'http://localhost:3121',media:process.env.S3_PUBLIC_URL_BASE||''}; }
const summary={id:post.id,slug:post.slug,title:post.title,description:post.description,readingTime:post.readingTime,publishedAt:post.publishedAt,status:post.status};
export const listPosts=createServerFn({method:'GET'}).validator(z.number().int().min(1).max(10000)).handler(async({data:page})=>{
 const where=eq(post.status,'published'); const [total]=await db.select({n:count()}).from(post).where(where);
 return {posts:await db.select(summary).from(post).where(where).orderBy(desc(post.publishedAt),desc(post.id)).limit(8).offset((page-1)*8),pages:Math.max(1,Math.ceil(total.n/8)),page,site:site()};
});
export const getPost=createServerFn({method:'GET'}).validator(z.string().max(150)).handler(async({data:slug})=>{
 const [item]=await db.select().from(post).where(and(eq(post.slug,slug),eq(post.status,'published'))).limit(1);
 return {post:item||null,site:site()};
});
async function guard(){setResponseHeader('Cache-Control','no-store');return requireAdmin(getRequestHeaders());}
export const adminSession=createServerFn({method:'GET'}).handler(async()=>{const s=await guard();return {email:s.user.email,media:site().media};});
export const adminList=createServerFn({method:'GET'}).handler(async()=>{await guard();return db.select(summary).from(post).orderBy(desc(post.updatedAt)).limit(500);});
export const adminGet=createServerFn({method:'GET'}).validator(z.string().max(100)).handler(async({data:id})=>{await guard();const [p]=await db.select().from(post).where(eq(post.id,id));return p||null;});
const input=z.object({id:z.string().max(100).optional(),title:z.string().trim().min(1).max(200),slug:z.string().trim().max(100),description:z.string().max(500),coverKey:z.string().regex(/^uploads\/[a-z0-9-]+\.(png|jpg|webp|gif)$/).nullable(),content:z.unknown(),status:z.enum(['draft','published'])});
export const savePost=createServerFn({method:'POST'}).validator(input).handler(async({data})=>{
 await guard(); const content=validateContent(data.content); const now=Date.now(); const id=data.id||crypto.randomUUID();
 const [existing]=data.id?await db.select().from(post).where(eq(post.id,id)):[]; if(data.id&&!existing)throw new Error('Post not found');
 const base=slugify(data.slug||data.title);const readingTime=Math.max(1,Math.ceil(content.map(plainText).join(' ').split(/\s+/).length/220));
 for(let attempt=0;attempt<10;attempt++){
 const slug=attempt?`${base}-${crypto.randomUUID().slice(0,8)}`:base;
 const values={title:data.title,slug,description:data.description,coverKey:data.coverKey,content:JSON.stringify(content),readingTime,status:data.status,publishedAt:data.status==='published'?(existing?.publishedAt||now):null,updatedAt:now};
 try { if(existing)await db.update(post).set(values).where(eq(post.id,id));else await db.insert(post).values({...values,id,createdAt:now});return {id,slug}; }catch(e){if(!String(e).includes('UNIQUE constraint failed: post.slug'))throw e;}
 }throw new Error('Could not allocate unique slug');
});
export const deletePost=createServerFn({method:'POST'}).validator(z.string().max(100)).handler(async({data:id})=>{await guard();await db.delete(post).where(eq(post.id,id));return {ok:true};});
