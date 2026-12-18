import {contactAliases} from './catalog.mjs'
import {readFileSync as read,readdirSync} from 'node:fs'
import {page,sitemap,robots,safeJson,fonts,references} from './build.mjs'
import {getRoutes} from './view.mjs'
import {perms,roles,allowed} from './database.mjs'
import {jobStates,ats,crm,categories} from './catalog.mjs'
import {random,hash,password,matches,validateOTP,requireThat as must,fail,mfaSecret} from './security.mjs'
import {change} from './actions.mjs'
const asset=f=>read(new URL(f,import.meta.url))
const css=fonts+asset('style.css')+'\n'+asset('admin.css'),js=asset('admin.js'),photo=asset('dist/equipe.webp')
const adminPage=(nonce,me)=>`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Digitalio · Gestion</title><style>${css}</style></head>
<body><main id="console"></main><script nonce="${nonce}">const me=${safeJson(me)};const config=${safeJson(me?{roles,jobStates,ats,crm,categories,modules:perms[me.role].split(' ')}:{})};${js}</script></body></html>`
export function application(d,origin){
 const {one,all,run,box,log,insert}=d
 const photos=new Map([['equipe.webp',photo]])
 for(const ent of readdirSync(new URL('./media/',import.meta.url),{withFileTypes:true})){if(ent.isFile()&&/^[a-zA-Z0-9_-]+\.webp$/.test(ent.name)&&ent.name!=='equipe.webp'){let content=asset('media/'+ent.name);if(content.length<=2000000&&content.subarray(8,12).toString()==='WEBP')photos.set(ent.name,content)}}
 d.images=Array.from(photos.keys())
 const buckets=new Map(),https=origin.startsWith('https://')
 function throttle(key,limit){
 const now=Date.now()
 if(buckets.size>5000)for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k)
 let v=buckets.get(key)
 if(!v||v.until<=now){v={n:0,until:now+60000};buckets.set(key,v)}
 must(++v.n<=limit,429,'Trop de tentatives. Réessayez dans une minute.')
 }
 return async function handle(request,ip='local'){
 const url=new URL(request.url),p=url.pathname,nonce=random(),post=request.method==='POST'
 const headers={'Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`,'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}
 if(https)headers['Strict-Transport-Security']='max-age=31536000'
 const reply=(body,type='text/html; charset=utf-8',status=200,extra={})=>new Response(body,{status,headers:{...headers,'Content-Type':type,...extra}})
 const json=(v,s=200,h={})=>reply(JSON.stringify(v),'application/json; charset=utf-8',s,h)
 const redirect=(to,status=303)=>reply('','text/plain',status,{Location:to})
 const cookie=(token,age)=>'digitalio_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age+(https?'; Secure':'')
 try{
 must(url.origin===origin&&(!request.headers.has('host')||request.headers.get('host')===url.host),403,'Origine refusée.')
 must(post||request.method==='GET',405,'Méthode refusée.')
 throttle(ip,240)
 const sid=hash(request.headers.get('cookie')?.match(/(?:^|; *)digitalio_session=([a-f0-9]{64})/i)?.[1]||'')
 const me=one('SELECT p.id,p.email,p.cv,p.export_ok,r.role_id role FROM sessions s JOIN profiles p ON p.id=s.profile_id JOIN user_roles r ON r.profile_id=p.id WHERE s.id=? AND s.expires>? AND p.active=1',sid,Date.now())
 let b={}
 if(post){
 must(request.headers.get('origin')===origin&&request.headers.get('x-digitalio')==='1'&&request.headers.get('content-type')?.split(';')[0]==='application/json',403,'Requête refusée.')
 const raw=await request.text();must(raw.length<=64000,413,'Requête trop longue.')
 try{b=JSON.parse(raw)}catch{fail(400,'JSON invalide.')}
 must(b&&typeof b==='object'&&!Array.isArray(b))
 if(p==='/api/demo'){
 throttle('demo'+ip,15)
 const result=d.demo(b)
 if(b.type!=='cv')return json(result,201)
 const receipt=box.seal(JSON.stringify({ref:result.ref,until:Date.now()+600000}))
 return json(result,201,{'Set-Cookie':'digitalio_receipt='+receipt+'; HttpOnly; SameSite=Strict; Path=/candidature-confirmation; Max-Age=600'+(https?'; Secure':'')})
 }
 if(p==='/api/login'){
 throttle('auth'+ip,8)
 must(typeof b.email==='string'&&typeof b.password==='string'&&b.password.length<=256)
 const u=one('SELECT * FROM profiles WHERE email=? AND active=1',b.email.toLowerCase().trim())
 const passOK=matches(b.password,u?.password)
 const step=passOK&&validateOTP(box.open(u.totp).toString(),b.code,u.last_step)
 if(!step){log(u?.id||null,'Échec de connexion','login');fail(401,'Identifiants ou code refusés. Utilisez un nouveau code.')}
 const token=random()
 run('DELETE FROM sessions WHERE expires<=? OR profile_id=?',Date.now(),u.id)
 run('UPDATE profiles SET last_step=? WHERE id=?',step,u.id)
 insert('sessions',{id:hash(token),profile_id:u.id,expires:Date.now()+28800000})
 log(u.id,'Connexion','session')
 return json({ok:true},200,{'Set-Cookie':cookie(token,28800)})
 }
 if(p==='/api/enrol'){
 throttle('enrol'+ip,12)
 must(typeof b.token==='string')
 let v=one('SELECT i.id,i.profile_id,p.totp FROM invitations i JOIN profiles p ON i.profile_id=p.id WHERE i.id=? AND i.expires>? AND p.active=0',hash(b.token),Date.now())
 must(v,403,'Lien invalide ou expiré.')
 if(!b.password){const secret=mfaSecret();run('UPDATE profiles SET totp=? WHERE id=?',box.seal(secret),v.profile_id);return json({secret})}
 must(typeof b.password==='string'&&b.password.length>=14&&b.password.length<=256&&v.totp)
 const step=validateOTP(box.open(v.totp).toString(),b.code)
 must(step,403,'Code temporaire incorrect.')
 d.tx(()=>{run('UPDATE profiles SET password=?,last_step=?,active=1 WHERE id=?',password(b.password),step,v.profile_id);run('DELETE FROM invitations WHERE profile_id=?',v.profile_id);log(v.profile_id,'Activation MFA','compte')})
 return json({ok:true})
 }
 must(me,401,'Session requise.')
 if(p==='/api/logout'){run('DELETE FROM sessions WHERE id=?',sid);return json({ok:true},200,{'Set-Cookie':cookie('',0)})}
 if(p==='/api/manage')return json(change(d,me,b))
 if(p==='/api/ticket'){
 must(typeof b.id==='string'&&['cv','company'].includes(b.kind))
 const doc=d.document(me,b.kind,b.id);must(doc,403,'Accès au document refusé.')
 const t=random()
 run('DELETE FROM tickets WHERE expires<=?',Date.now())
 insert('tickets',{id:hash(t),document_id:doc.id,kind:b.kind,session_id:sid,expires:Date.now()+60000})
 log(me.id,'Lien temporaire',b.id);return json({url:'/api/document/'+t})
 }
 fail(404,'Fonction indisponible.')
 }
 if(p==='/admin/login')return me?redirect('/admin'):reply(adminPage(nonce,null))
 if(p==='/admin'||p.startsWith('/admin/'))return me?reply(adminPage(nonce,me)):redirect('/admin/login')
 if(p.startsWith('/api/')){
 must(me,401,'Session requise.')
 if(p.startsWith('/api/document/')){
 const t=one('SELECT * FROM tickets WHERE id=? AND session_id=? AND expires>?',hash(p.slice('/api/document/'.length)),sid,Date.now())
 must(t,403,'Lien invalide ou expiré.');run('DELETE FROM tickets WHERE id=?',t.id)
 const doc=d.document(me,t.kind,t.document_id);must(doc,403,'Accès refusé.')
 const bytes=box.open(doc.content);must(hash(bytes)===doc.digest,409,'Document invalide.')
 log(me.id,'Téléchargement',doc.id)
 const ext=doc.mime==='application/pdf'?'pdf':'docx'
 return reply(bytes,doc.mime,200,{'Content-Disposition':'attachment; filename="demonstration.'+ext+'"'})
 }
 if(p==='/api/export'){
 must(me.role==='admin'||(me.role==='rh'&&me.export_ok),403,'Export interdit.')
 log(me.id,'Export candidats','CSV')
 const items=all('SELECT first,last,city,field,skills FROM candidates')
 const safe=x=>'"'+String(x).replace(/^[\s=+@-]+/,"'").replaceAll('"','""')+'"'
 return reply('\uFEFFPrénom;Nom;Ville;Métier;Compétences\r\n'+items.map(r=>Object.values(r).map(safe).join(';')).join('\r\n'),'text/csv;charset=utf-8',200,{'Content-Disposition':'attachment; filename="candidats-demo.csv"'})
 }
 if(p.startsWith('/api/list/')){
 const k=p.slice(10)
 const rows=d.dashboard(me,k)
 if(['candidates','applications','companies','requests','partners'].includes(k))log(me.id,'Consultation',k)
 const owners=['applications','candidates','companies','deals'].includes(k)&&!(me.role==='rh'&&k==='companies')?all("SELECT p.id,p.email FROM profiles p JOIN user_roles r ON p.id=r.profile_id WHERE p.active=1 AND r.role_id IN ('admin',?)",['applications','candidates'].includes(k)?'rh':'sales'):[]
 return json({rows,owners,images:k==='content'?d.images:[]})
 }
 fail(404,'Module inconnu.')
 }
 if(photos.has(p.slice(1)))return reply(photos.get(p.slice(1)),'image/webp')
 if(p==='/llms.txt'||p==='/llms-full.txt')return reply(references(p==='/llms-full.txt'),'text/plain; charset=utf-8')
 if(p==='/robots.txt')return reply(robots,'text/plain')
 if(!post&&contactAliases.includes(p.replace(/\/$/,'')))return redirect('/contact',301)
 const data=d.publicData()
 if(p==='/candidature-confirmation'){
 const raw=request.headers.get('cookie')?.match(/(?:^|; *)digitalio_receipt=([a-zA-Z0-9+/=]{1,512})(?:;|$)/)?.[1]
 if(raw){
 let receipt
 try{receipt=JSON.parse(box.open(raw).toString())}catch{}
 if(receipt?.until>Date.now()&&typeof receipt.ref==='string'&&one('SELECT id FROM applications WHERE ref=?',receipt.ref))data.receipt=receipt.ref
 }
 }
 if(photos.has(data.ui?.photo))data.hero='/'+data.ui.photo
 if(p==='/sitemap.xml')return reply(sitemap(data),'application/xml')
 if(p!=='/'&&p.endsWith('/')&&Object.hasOwn(getRoutes(data),p.slice(0,-1)))return redirect(p.slice(0,-1)+url.search,301)
 const found=Object.hasOwn(getRoutes(data),p)&&p!=='/404'
 return reply(page(found?p:'/404',data,null,nonce),'text/html;charset=utf-8',found?200:404)
 }catch(e){if(!e.status)console.error('Erreur serveur',e.code||e.name);return json({error:e.status?e.message:'Erreur interne. Aucune confirmation disponible.'},e.status||500)}
 }
}
