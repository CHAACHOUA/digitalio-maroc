import {contactAliases} from './catalog.mjs'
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
export const safeJson=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const editorial=p=>p.startsWith('/profils/')||['/','/expertises','/entreprises','/a-propos','/notre-methode'].includes(p)||p==='/services'||p==='/consultants'||p==='/simulateurs'||p.startsWith('/simulateurs/')||p==='/secteurs'||p==='/ressources'||p.startsWith('/ressources/')||p==='/blog'||guides.some(a=>'/blog/'+a.slug===p)
const noindex=p=>/^\/(404|admin|deposer-cv|candidature-|contact\/message|entreprises\/)/.test(p)
export const robots='User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+base+'/sitemap.xml\n'
export const sitemap=data=>'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(getRoutes(data)).filter(p=>!noindex(p)&&(data.server||data.production||editorial(p))).map(p=>'<url><loc>'+esc(base+p)+'</loc></url>').join('')+'</urlset>'
export function page(p,data={},snapshot=null,nonce=''){
 const a=render(p,data),url=base+a.path,n=nonce?' nonce="'+nonce+'"':''
 const offers=p==='/offres-emploi'?(data.jobs||[]).map(j=>({city:j.city,field:j.field,tech:j.tech,experience:j.experience,mode:j.mode,contract:j.contract,text:Object.values(j).join(' '),html:jobCard(j)})):[]
 return `<!doctype html><html lang="fr-MA" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(a.title)}</title>
 <meta name="description" content="${esc(a.desc)}"><link rel="canonical" href="${esc(url)}"><meta name="robots" content="${noindex(a.path)||(!data.production&&!editorial(a.path))?'noindex,nofollow':'index,follow'}">
 <meta property="og:title" content="${esc(a.title)}"><meta property="og:description" content="${esc(a.desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${base}/${guides.find(g=>'/blog/'+g.slug===p)?.image||({'/a-propos':'marrakech','/contact':'marrakech','/entreprises':'pilotage','/candidats':'cv','/blog':'pilotage','/services/data-ia':'data'})[p]||'equipe'}.webp"><meta property="og:type" content="${p.startsWith('/blog/')?'article':'website'}">
 <meta name="theme-color" content="#102b46"><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 26'%3E%3Cpath stroke='%232478cf' stroke-width='5' d='M3 26V15M11 26V10M18 26V5M25 26V0'/%3E%3C/svg%3E">
 <script${n} type="application/ld+json">${safeJson({'@context':'https://schema.org','@graph':a.schema})}</script>
 <style>${style}</style></head><body><div id="app">${snapshot?snapshot['/'].html.replaceAll('href="/','href="#/'):a.html}</div><script${n}>window.live=${!!data.server};window.offers=${safeJson(offers)};window.snapshot=${safeJson(snapshot)};${client}</script></body></html>`
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.join(dir,'build.mjs')){
 process.chdir(dir)
 const snap={}
 for(const legacy of contactAliases){
  mkdirSync('dist'+legacy,{recursive:true})
  write('dist'+legacy+'/index.html',`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=/contact"><link rel="canonical" href="${base}/contact"><title>Contact Digitalio</title></head><body><a href="/contact">Contacter Digitalio</a></body></html>`)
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
 console.log(Object.keys(snap).length+' pages dont la 404')
}
