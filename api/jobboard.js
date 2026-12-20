import {render,esc,base,jobCard} from '../view.mjs'
import {metadata,indexable,sitemap} from '../referencement.mjs'
import {captions} from '../editorial.mjs'
const project='https://vtnchsjrrwkbunketenm.supabase.co'
const safeJson=v=>JSON.stringify(v).replaceAll('<','\\u003c')
export async function publishedJobs(key,request=fetch){
 const result=await request(project+'/rest/v1/rpc/digitalio_public_jobs',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}',redirect:'error',signal:AbortSignal.timeout(6000)})
 if(!result.ok)throw Error('Jobboard unavailable')
 const rows=await result.json()
 if(!Array.isArray(rows))throw Error('Invalid public job response')
 return rows.filter(j=>j&&j.verified===true&&j.demo===false&&typeof j.slug==='string'&&/^[a-z0-9-]{1,120}$/.test(j.slug)&&new Date(j.expires)>new Date())
}
export function jobDocument(path,data={}){
 const a=render(path,data),url=base+a.path,{title,description,graph}=metadata(a,data),publicURL=indexable(a.path,data)
 const offers=path==='/offres-emploi'?(data.jobs||[]).map(j=>({city:j.city,field:j.field,tech:j.tech,experience:j.experience,mode:j.mode,contract:j.contract,text:Object.values(j).join(' '),html:jobCard(j)})):[]
 return `<!doctype html><html lang="fr-MA" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
 <meta name="description" content="${esc(description.slice(0,200))}"><link rel="canonical" href="${esc(url)}"><meta name="robots" content="${publicURL?'index,follow,max-image-preview:large':'noindex,nofollow'}">
 <meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description.slice(0,200))}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${base}/marrakech.webp"><meta property="og:image:alt" content="${esc(captions.marrakech)}"><meta property="og:locale" content="fr_MA"><meta property="og:site_name" content="Digitalio Maroc"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description.slice(0,200))}"><meta name="twitter:image" content="${base}/marrakech.webp">${publicURL?'<link rel="describedby" type="text/plain" href="'+base+'/llms.txt">':''}
 <meta name="theme-color" content="#102b46"><link rel="icon" type="image/svg+xml" href="/favicon.svg"><script type="application/ld+json">${safeJson({'@context':'https://schema.org','@graph':graph})}</script>
 <link rel="stylesheet" href="/assets/site.css?v=jobboard9"></head><body><div id="app">${a.html}</div><script>window.live=false;window.offers=${safeJson(offers)};window.snapshot=null;</script><script defer src="/assets/site.js?v=jobboard9"></script></body></html>`
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Digitalio-Jobboard','live')
 if(!['GET','HEAD'].includes(req.method))return res.status(405).end()
 const route=req.query?.route,slug=req.query?.slug
 const path=route==='home'?'/':route==='candidates'?'/candidats':route==='list'?'/offres-emploi':route==='detail'&&typeof slug==='string'&&/^[a-z0-9-]{1,120}$/.test(slug)?'/offres-emploi/'+slug:route==='sitemap'?'/sitemap.xml':null
 if(!path)return res.status(404).end()
 let jobs=[]
 try{
  if(!process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_URL?.replace(/\/$/,'')!==project)throw Error('Configuration missing')
  jobs=await publishedJobs(process.env.SUPABASE_PUBLISHABLE_KEY)
 }catch{
  // Keep the institutional pages available, but never misrepresent a failed job lookup as an empty result.
  if(path==='/'||path==='/candidats'){
   res.setHeader('Content-Type','text/html; charset=utf-8')
   return res.status(200).send(jobDocument(path,{production:true,jobs:[],jobsUnavailable:true}))
  }
  res.setHeader('Retry-After','60');res.setHeader('X-Robots-Tag','noindex')
  if(path==='/sitemap.xml')return res.status(503).end()
  res.setHeader('Content-Type','text/html; charset=utf-8')
  return res.status(503).send(jobDocument('/offres-emploi',{production:true,jobs:[],jobsUnavailable:true}))
 }
 const data={production:true,jobs}
 if(path==='/sitemap.xml'){res.setHeader('Content-Type','application/xml; charset=utf-8');return res.status(200).send(sitemap(data))}
 const exists=!path.startsWith('/offres-emploi/')||jobs.some(j=>'/offres-emploi/'+j.slug===path)
 res.setHeader('Content-Type','text/html; charset=utf-8')
 if(!exists)res.setHeader('X-Robots-Tag','noindex, nofollow')
 return res.status(exists?200:404).send(jobDocument(exists?path:'/404',data))
}
