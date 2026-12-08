import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';
export function getRouter(){return createRouter({routeTree,scrollRestoration:true,defaultNotFoundComponent:()=> <main><h1>Page not found</h1><a href="/">Return to the journal</a></main>,defaultErrorComponent:()=> <main><h1>Something went wrong</h1><p>Please reload and try again.</p></main>});}
declare module '@tanstack/react-router' { interface Register { router: ReturnType<typeof getRouter> } }
