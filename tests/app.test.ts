import { beforeAll,afterAll,describe,test,expect } from 'bun:test';
import { resolve } from 'node:path';
import { unlink } from 'node:fs/promises';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { safeUrl,validateContent,slugify } from '../src/lib/content';
import { isAdmin } from '../src/server/access';
import { rss } from '../src/lib/rss';
const dbPath=resolve(`test-${crypto.randomUUID()}.db`);
process.env.LIBSQL_URL=`file:${dbPath}`;
process.env.BETTER_AUTH_SECRET='test-only-secret-with-at-least-thirty-two-characters';
process.env.BETTER_AUTH_URL='http://localhost:3121';
process.env.ADMIN_EMAILS='writer@example.com';
process.env.NODE_ENV='development';
let db:typeof import('../src/db').db;
let auth:typeof import('../src/server/auth').auth;
let requireAdmin:typeof import('../src/server/auth').requireAdmin;
let app:{fetch:(r:Request)=>Promise<Response>};
let cookie='';
beforeAll(async()=>{
 ({db}=await import('../src/db'));await migrate(db,{migrationsFolder:'./drizzle'});
 const {post}=await import('../src/db/schema');
 await db.insert(post).values(['published','draft'].map(status=>({id:status,slug:`test-${status}`,title:`Test ${status} title`,description:'A useful description',content:'[{"type":"p","children":[{"text":"SSR article body"}]}]',status:status as 'published'|'draft',publishedAt:status==='published'?Date.now():null,createdAt:Date.now(),updatedAt:Date.now()})));
 ({auth,requireAdmin}=await import('../src/server/auth'));
 app=(await import(resolve('dist/server/server.js'))).default;
});
afterAll(async()=>{db?.$client.close();await unlink(dbPath).catch(()=>{});});
describe('content boundaries',()=>{
 test('rejects active and ambiguous URLs',()=>{for(const url of ['javascript:alert(1)','//evil.test','/\\evil.test','https://user:pass@evil.test','data:text/html,x'])expect(safeUrl(url)).toBeUndefined();expect(safeUrl('/uploads/image.png')).toBe('/uploads/image.png');});
 test('bounds nesting, node count and size',()=>{let deep:unknown={text:'x'};for(let i=0;i<23;i++)deep={children:[deep]};expect(()=>validateContent([deep])).toThrow();expect(()=>validateContent(Array.from({length:10001},()=>({text:''})))).toThrow();expect(()=>validateContent([{text:'a'.repeat(500001)}])).toThrow();});
 test('normalizes slugs and escapes RSS',()=>{expect(slugify('A new idea!')).toBe('a-new-idea');expect(rss({name:'A & B',description:'<script>',url:'https://example.com'},[])).toContain('A &amp; B');});
 test('current allowlist and verified email control authority',()=>{expect(isAdmin('WRITER@example.com',true,' writer@example.com ')).toBe(true);expect(isAdmin('writer@example.com',false,'writer@example.com')).toBe(false);expect(isAdmin('writer@example.com',true,'other@example.com')).toBe(false);});
});
test('production fetch export renders SSR and excludes drafts',async()=>{
 expect(typeof app.fetch).toBe('function');
 const archive=await app.fetch(new Request('http://localhost:3121/?page=1'));
 expect(archive.status).toBe(200);const html=await archive.text();expect(html).toContain('Test published title');expect(html).not.toContain('Test draft title');
 const article=await app.fetch(new Request('http://localhost:3121/test-published'));expect(article.status).toBe(200);expect(await article.text()).toContain('SSR article body');
 const draft=await app.fetch(new Request('http://localhost:3121/test-draft'));expect(draft.status).toBe(404);
 const feed=await app.fetch(new Request('http://localhost:3121/rss.xml'));expect(feed.status).toBe(200);expect(await feed.text()).not.toContain('Test draft title');
 const admin=await app.fetch(new Request('http://localhost:3121/admin'));expect([302,307]).toContain(admin.status);
});
test('OTP signs in and allowlist revocation immediately blocks existing session',async()=>{
 let code='';const original=console.info;console.info=(...args:unknown[])=>{const m=args.join(' ').match(/\[development OTP\].*: (\d{6})/);if(m)code=m[1];};
 try{await auth.api.sendVerificationOTP({body:{email:'writer@example.com',type:'sign-in'}});}finally{console.info=original;}
 expect(code).toMatch(/^\d{6}$/);
 const response=await auth.handler(new Request('http://localhost:3121/api/auth/sign-in/email-otp',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:3121'},body:JSON.stringify({email:'writer@example.com',otp:code})}));
 expect(response.status).toBe(200);cookie=response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');expect(cookie).toContain('session_token');
 const headers=new Headers({cookie});expect((await requireAdmin(headers)).user.email).toBe('writer@example.com');
 process.env.ADMIN_EMAILS='other@example.com';await expect(requireAdmin(headers)).rejects.toBeInstanceOf(Response);process.env.ADMIN_EMAILS='writer@example.com';
 await expect(requireAdmin(new Headers())).rejects.toBeInstanceOf(Response);
});
test('upload endpoint rejects unauthenticated and cross-origin requests',async()=>{
 const {upload}=await import('../src/server/upload');
 const make=(headers:Record<string,string>)=>new Request('http://localhost:3121/api/upload',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({route:'commons',files:[{name:'test.png',size:10,type:'image/png'}]})});
 expect((await upload(make({Origin:'http://localhost:3121'}))).status).toBe(403);
 expect((await upload(make({cookie,Origin:'https://evil.example'}))).status).toBe(403);
});

test('authenticated signing matches pinned Better Upload protocol',async()=>{
 const {upload}=await import('../src/server/upload');
 Object.assign(process.env,{S3_PUBLIC_URL_BASE:'https://media.example.com',BERTH_S3_ENDPOINT:'https://s3.example.com',BERTH_S3_BUCKET:'media',BERTH_S3_ACCESS_KEY_ID:'test-key',BERTH_S3_SECRET_ACCESS_KEY:'test-secret',BERTH_S3_REGION:'us-east-1'});
 const response=await upload(new Request('http://localhost:3121/api/upload',{method:'POST',headers:{cookie,Origin:'http://localhost:3121','Content-Type':'application/json'},body:JSON.stringify({route:'commons',files:[{name:'cover.png',type:'image/png',size:100}]})}));
 expect(response.status).toBe(200);const result=await response.json();expect(result.files[0].file.objectInfo.key).toMatch(/^uploads\/[a-z0-9-]+\.png$/);expect(result.files[0].file.name).toBe('cover.png');expect(result.files[0].signedUrl).toContain('X-Amz-Signature');expect(response.headers.get('cache-control')).toBe('no-store');
});
test('database enforces unique slugs',async()=>{
 const {post}=await import('../src/db/schema');
 await expect(Promise.resolve(db.insert(post).values({id:'collision',slug:'test-published',title:'Collision',content:'[]',createdAt:Date.now(),updatedAt:Date.now()}))).rejects.toThrow();
});
