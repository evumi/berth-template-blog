export type SlateNode = { type?:string; text?:string; children?:SlateNode[]; [key:string]:unknown };
export function safeUrl(value:unknown): string|undefined {
 if(typeof value !== 'string' || /[\\\x00-\x20\x7f]/.test(value)) return;
 if(value.startsWith('/') && !value.startsWith('//') || value.startsWith('#')) return value;
 try { const u=new URL(value); if(['http:','https:'].includes(u.protocol) && !u.username && !u.password) return u.href; } catch {}
}
export function validateContent(value:unknown): SlateNode[] {
 if(!Array.isArray(value) || JSON.stringify(value).length>500000) throw new Error('Content must be an array under 500 KB');
 let count=0;
 function visit(node:unknown,depth:number) { if(depth>20 || ++count>10000) throw new Error('Content nesting or node limit exceeded'); if(!node || typeof node!=='object' || Array.isArray(node)) throw new Error('Invalid content node'); const n=node as SlateNode; if(n.text!==undefined && typeof n.text!=='string') throw new Error('Invalid text'); if(n.children!==undefined){if(!Array.isArray(n.children)) throw new Error('Invalid children');n.children.forEach(c=>visit(c,depth+1));} }
 value.forEach(n=>visit(n,0)); return value;
}
export function plainText(n:SlateNode):string { return typeof n.text==='string'?n.text:n.children?.map(plainText).join('')||''; }
export function slugify(s:string) { return s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100)||'post'; }
