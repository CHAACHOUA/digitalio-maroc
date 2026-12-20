import {portalPage} from './portal-page.mjs'
import {contactAliases,retiredForms} from './catalog.mjs'
import {compute,attachCalculators} from './simulateurs.mjs'
import {guides,captions} from './editorial.mjs'
import {render,esc,getRoutes,base,jobCard} from './view.mjs'
import {readFileSync as read,writeFileSync as write,mkdirSync,existsSync,unlinkSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
export const dir=fileURLToPath(new URL('.',import.meta.url))
const load=f=>read(path.join(dir,f),'utf8')
export const fonts=['Montserrat','Inter'].map(f=>{let file=path.join(dir,'media',f+'.woff2');return existsSync(file)?"@font-face{font-family:'"+f+"';font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,"+read(file).toString('base64')+") format('woff2') }":''}).join('')
const style=fonts+load('style.css'),client=load('client.js').replace('/*CALCULATORS*/',()=>`(${attachCalculators.toString()})(${compute.toString()});`)
const publicClient=client.slice(0,client.indexOf(" let ex=$('#example')"))+client.slice(client.indexOf(" const f=$('#filters')"))
export const safeJson=x=>JSON.stringify(x).replaceAll('<','\\u003c')
import {metadata,indexable,robots,sitemap,references} from './referencement.mjs'
export {robots,sitemap,references}
import {createHash} from 'node:crypto'
const version=x=>createHash('sha256').update(x).digest('hex').slice(0,12)
export function page(p,data={},snapshot=null,nonce=''){
 const a=render(p,data),url=base+a.path,n=nonce?' nonce="'+nonce+'"':''
 const {title,description,graph}=metadata(a,data),publicURL=indexable(a.path,data)
 const external=!snapshot&&!nonce&&!data.server
 const offers=p==='/offres-emploi'?(data.jobs||[]).map(j=>({city:j.city,field:j.field,tech:j.tech,experience:j.experience,mode:j.mode,contract:j.contract,text:Object.values(j).join(' '),html:jobCard(j)})):[]
 return `<!doctype html><html lang="fr-MA" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
 <meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(url)}"><meta name="robots" content="${publicURL?'index,follow,max-image-preview:large':'noindex,nofollow'}">
 <meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${base}/marrakech.webp"><meta property="og:image:alt" content="${esc(captions.marrakech)}"><meta property="og:locale" content="fr_MA"><meta property="og:site_name" content="Digitalio Maroc"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${base}/marrakech.webp">${publicURL?'<link rel="describedby" type="text/plain" href="'+base+'/llms.txt">':''}<meta property="og:type" content="${p.startsWith('/blog/')?'article':'website'}">
 <meta name="theme-color" content="#102b46"><link rel="icon" type="image/svg+xml" href="/favicon.svg">
 <script${n} type="application/ld+json">${safeJson({'@context':'https://schema.org','@graph':graph})}</script>
 ${external?'<link rel="stylesheet" href="/assets/site.css?v='+version(style)+'">':'<style>'+style+'</style>'}</head><body><div id="app">${snapshot?snapshot['/'].html.replaceAll('href="/','href="#/'):a.html}</div><script${n}>window.live=${!!data.server};window.offers=${safeJson(offers)};window.snapshot=${safeJson(snapshot)};</script>${external?'<script defer src="/assets/site.js?v='+version(publicClient)+'"></script>':'<script'+n+'>'+client+'</script>'}</body></html>`
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.join(dir,'build.mjs')){
 process.chdir(dir)
 mkdirSync('dist/assets',{recursive:true})
 write('dist/favicon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#ffffff"/><rect x="3" y="19" width="5" height="10" rx="1" fill="#bae6fd"/><rect x="10" y="14" width="5" height="15" rx="1" fill="#38bdf8"/><rect x="17" y="9" width="5" height="20" rx="1" fill="#0ea5e9"/><rect x="24" y="4" width="5" height="25" rx="1" fill="#0369a1"/></svg>')
 write('dist/assets/site.css',style)
 write('dist/assets/site.js',publicClient)
 write('dist/assets/portal.js',load('portal-client.js'))
 write('dist/assets/portal.css',load('portal.css'))
 mkdirSync('dist/connexion',{recursive:true})
 write('dist/connexion/index.html',portalPage())
 write('dist/equipe.webp',read('media/equipe.webp'))
 write('dist/llms.txt',references())
 write('dist/llms-full.txt',references(true))
 const snap={}
 for(const [legacy,destination] of Object.entries({...retiredForms,...Object.fromEntries(contactAliases.map(p=>[p,'/contact']))})){
  mkdirSync('dist'+legacy,{recursive:true})
  write('dist'+legacy+'/index.html',`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${destination}"><link rel="canonical" href="${base}${destination}"><title>Digitalio Maroc</title></head><body><a href="${destination}">Continuer sur Digitalio</a></body></html>`)
 }
 for(const name of Object.keys(captions))write('dist/'+name+'.webp',read('media/'+name+'.webp'))
 for(const p of Object.keys(getRoutes())){
 const a=render(p)
 snap[p]={html:a.html,title:a.title}
 if(p!=='/404')mkdirSync('dist'+p,{recursive:true})
 write('dist'+(p==='/404'?'/404.html':p.replace(/\/$/,'')+'/index.html'),page(p))
 }
 snap['/'].html=snap['/'].html.replace('/equipe.webp','data:image/webp;base64,'+read('dist/equipe.webp').toString('base64'))
 write('dist/robots.txt',robots);write('dist/sitemap.xml',sitemap({}))
 mkdirSync('../outputs',{recursive:true})
 const assets=Object.fromEntries(Object.keys(captions).map(k=>[k,'data:image/webp;base64,'+read('media/'+k+'.webp').toString('base64')]))
 write('../outputs/Accueil.html',page('/',{},snap).replace('window.snapshot=', 'window.illustrations='+safeJson(assets)+';window.snapshot='))
 // Dynamic public routes must not be shadowed by static output on Vercel.
 if(process.env.VERCEL==='1')for(const f of ['dist/index.html','dist/candidats/index.html','dist/offres-emploi/index.html','dist/sitemap.xml'])if(existsSync(f))unlinkSync(f)
 console.log(Object.keys(snap).length+' pages dont la 404')
}

