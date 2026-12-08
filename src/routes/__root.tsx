import { createRootRoute, HeadContent, Link, Outlet, Scripts } from '@tanstack/react-router';
import { ArrowUpRight, Rss } from 'lucide-react';
import '../styles.css';
export const Route=createRootRoute({head:()=>({meta:[{charSet:'utf-8'},{name:'viewport',content:'width=device-width, initial-scale=1'}],links:[{rel:'alternate',type:'application/rss+xml',title:'RSS',href:'/rss.xml'}]}),component:Root});
function Root(){return <html lang="en"><head><HeadContent/></head><body><div className="site-shell"><header className="site-header"><Link to="/" search={{page:1}} className="wordmark"><span className="brand-mark">f.</span> fieldnotes</Link><nav><Link to="/" search={{page:1}}>Journal</Link><a href="/rss.xml" aria-label="RSS feed"><Rss size={16}/></a><Link to="/admin">Studio <ArrowUpRight size={14}/></Link></nav></header><Outlet/><footer><span>A small place for considered words.</span><span>Built on Berth · <a href="/rss.xml">RSS</a></span></footer></div><Scripts/></body></html>;}
