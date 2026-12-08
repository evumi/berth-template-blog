import { createFileRoute } from '@tanstack/react-router';
import { desc,eq } from 'drizzle-orm';
import { db } from '../db';import { post } from '../db/schema';import { site } from '../server/posts';import { rss } from '../lib/rss';
export const Route=createFileRoute('/rss.xml')({server:{handlers:{GET:async()=>new Response(rss(site(),await db.select().from(post).where(eq(post.status,'published')).orderBy(desc(post.publishedAt)).limit(50)),{headers:{'Content-Type':'application/rss+xml; charset=utf-8','Cache-Control':'public, max-age=60, stale-while-revalidate=600'}})}}});
