import { resolve,sep } from 'node:path';
const {default:app}=await import(resolve('dist/server/server.js'));
const root=resolve('dist/client');
Bun.serve({port:Number(process.env.PORT||3121),async fetch(request){const pathname=new URL(request.url).pathname;const path=resolve(root,'.'+decodeURIComponent(pathname));if((request.method==='GET'||request.method==='HEAD')&&path.startsWith(root+sep)){const file=Bun.file(path);if(await file.exists())return new Response(request.method==='HEAD'?null:file);}return app.fetch(request);}});
