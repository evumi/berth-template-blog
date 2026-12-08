import { z } from 'zod';
import { createBerthS3 } from '@evumi/better-auth-berth/s3';
import { requireAdmin } from './auth';
export const uploadInput=z.object({route:z.literal('commons'),files:z.array(z.object({name:z.string().min(1).max(255),size:z.number().int().min(1).max(8*1024*1024),type:z.enum(['image/png','image/jpeg','image/webp','image/gif'])})).min(1).max(1)});
export async function upload(request:Request){
 try {
 await requireAdmin(request.headers);
 const origin=process.env.BETTER_AUTH_URL||process.env.BERTH_PUBLIC_URL||'http://localhost:3121';
 if(request.headers.get('origin')!==new URL(origin).origin)return Response.json({error:{message:'Invalid origin'}},{status:403});
 if(Number(request.headers.get('content-length'))>4096)return new Response(null,{status:413});
 const body=await request.text();if(body.length>4096)return new Response(null,{status:413});
 const data=uploadInput.parse(JSON.parse(body));if(!process.env.S3_PUBLIC_URL_BASE)throw new Error('Media storage is not configured');
 const s3=createBerthS3();const extensions:Record<string,string>={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'};
 const files=data.files.map(file=>{const key=`uploads/${crypto.randomUUID()}.${extensions[file.type]}`;return {file:{...file,objectInfo:{key}},signedUrl:s3.presign(key,{method:'PUT',expiresIn:300,type:file.type})};});
 return Response.json({files,metadata:{}},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return Response.json({error:{type:'upload_error',message:e instanceof Response?'Administrator access required':e instanceof z.ZodError?'Choose a PNG, JPEG, WebP or GIF under 8 MB':'Upload unavailable'}},{status:e instanceof Response?e.status:400,headers:{'Cache-Control':'no-store'}});}
}
