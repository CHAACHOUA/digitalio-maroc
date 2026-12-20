import {strict as assert} from 'node:assert'
import {fixture as demoFile} from './fixtures.mjs'
import {templates,renderMail} from './emails.mjs'
import {readFileSync as read,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {open} from './database.mjs'
import {application} from './app.mjs'
import {random,otp,checkUpload,fakePDF} from './security.mjs'
import {getRoutes} from './view.mjs'
import {jobStates,ats,crm} from './catalog.mjs'
const folder=mkdtempSync(join(tmpdir(),'digitalio-test-')),file=join(folder,'test.db'),key=random(),origin='http://127.0.0.1:4173'
let d=open(file,key),app=application(d,origin),count=0
async function req(path,body,cookie='',status=200,extra={}){
 let r=await app(new Request(origin+path,{method:body?'POST':'GET',headers:{origin,'content-type':'application/json','x-digitalio':'1',cookie,...extra},body:body?JSON.stringify(body):undefined}))
 assert.equal(r.status,status,path+' '+r.status+' / '+status);count++;return r
}
async function api(url,body,cookie,status,extra){return (await req('/api/'+url,body,cookie,status,extra)).json()}
const list=async (k,c,s)=>(await api('list/'+k,null,c,s)).rows
const send=(module,fields,c,s)=>api('manage',{module,...fields},c,s)
async function login(email,password,code){
 const res=await req('/api/login',{email,password,code})
 const cookie=res.headers.get('set-cookie');assert.match(cookie,/HttpOnly; SameSite=Strict/)
 return cookie.split(';')[0]
}
const fixture=()=>({key:crypto.randomUUID(),type:'cv',ack:true,pool:false})
try{
 const seen=new Set()
 const publicPaths=Object.keys(getRoutes()).filter(p=>p!=='/404')
 const auditMenu=(html,path,server=false)=>{
  const menu=html.match(/<dialog id="directory"[\s\S]*?<\/dialog>/)?.[0]
  assert(menu&&html.includes('aria-controls="directory"'),path)
  const links=new Set([...menu.matchAll(/href="([^"]+)"/g)].map(m=>m[1]))
  assert.deepEqual(links,new Set(server?Object.keys(getRoutes({server:true})).filter(p=>p!=='/404'):publicPaths),path)
  assert(!menu.includes('<details'))
  if(path.startsWith('/profils/')){
    assert(html.includes('data-brief')&&html.includes('selected value="'+path.split('/').pop()+'"'),path)
  }
 }
 for(const p of publicPaths)auditMenu(read(new URL('./dist'+p+'/index.html',import.meta.url),'utf8'),p)
 console.log('Navigation directe vérifiée sur '+publicPaths.length+' pages, versions statique et serveur')
 for(const path of Object.keys(getRoutes())){
 let r=await req(path,null,'',path==='/404'?404:200),html=await r.text()
 auditMenu(html,path,true)
 assert.equal(html.match(/<h1>/g)?.length,1,path)
 const title=html.match(/<title>(.+?)<\/title>/)[1];assert(!seen.has(title),title);seen.add(title)
 assert(html.includes('name="viewport"'));assert(html.includes('rel="canonical"'))
 for(const m of html.matchAll(/href="(\/[^"]*)"/g))assert(m[1]==='/favicon.svg'||Object.hasOwn(getRoutes({server:true}),m[1]),path+' vers '+m[1])
 const ld=JSON.parse(html.match(/application\/ld\+json">([^<]+)<\/script>/)[1]);assert(!JSON.stringify(ld).includes('JobPosting'))
 for(const m of html.matchAll(/<script[^>]*>(.*?)<\/script>/gs))if(!m[1].startsWith('{'))new Function(m[1])
 }
 const contact=read(new URL('./dist/contact/index.html',import.meta.url),'utf8').split(/<main[^>]*>/)[1].split('</main>')[0]
 assert.equal(contact.match(/<form /g)?.length,1)
 assert.equal(contact.match(/<select /g)?.length,1)
 assert.deepEqual([...contact.matchAll(/<option>([^<]+)<\/option>/g)].map(m=>m[1]),['Consultant','Entreprise','Partenaire','Autre'])
 assert.deepEqual([...contact.matchAll(/name="(\w+)"/g)].map(m=>m[1]),['profile','first','last','email','phone','company','message'])
 assert(contact.includes('method="dialog"')&&contact.includes('data-to="contact@digitalio.fr"')&&contact.includes('data-subject="[DIGITALIO MAROC]"'))
 for(const old of ['/contact/message','/entreprises/rendez-vous','/entreprises/partenariat']){
  assert(!publicPaths.includes(old))
  assert.equal((await req(old,null,'',301)).headers.get('location'),'/contact')
  const config=JSON.parse(read(new URL('./vercel.json',import.meta.url),'utf8'))
  assert(config.redirects.some(r=>r.source===old&&r.destination==='/contact'&&r.permanent))
 }
 console.log('OK · contact unique, 4 profils et 3 redirections')
 for(const path of ['/llms.txt','/llms-full.txt','/robots.txt']){
  const res=await req(path)
  assert.equal(await res.text(),read(new URL('./dist'+path,import.meta.url),'utf8'))
 }
 const offline=read(new URL('../outputs/Accueil.html',import.meta.url),'utf8')
 new Function(offline.match(/<script>window.live=(.*?)<\/script>/s)[1].replace(/^false;/,''))
 assert(offline.includes('data:image/webp;base64,'))
 console.log('OK · pages, métadonnées, JSON-LD, scripts et liens internes')
 for(const p of ['/services/staffing-it','/services/recrutement-it','/services/portage-salarial','/private/demo.db','/server.mjs','/uploads/a.pdf'])await req(p,null,'',404)
 assert(!(await (await req('/sitemap.xml')).text()).includes('portage-salarial'))
 await req('/admin',null,'',303);await req('/admin/login')
 await req('/api/document/non',null,'',401)
 await api('demo',{...fixture(),type:'poste'},'',403)
 await api('demo',{...fixture(),email:'exemple@example.invalid'},'',400)
 await api('demo',fixture(),'',403,{origin:'https://example.invalid'})
 await api('demo',fixture(),'',403,{'x-digitalio':''})
 await api('demo',{...fixture(),ack:false},'',400)
 await api('demo',{...fixture(),job:'absente'},'',409)
 assert.throws(()=>checkUpload(Buffer.from('refus'),'x.docx'))
 assert.throws(()=>checkUpload(Buffer.from('refus'),'x.pdf'))
 assert.throws(()=>checkUpload(fakePDF('cv'),'x.pdf',30))
 assert.throws(()=>checkUpload(fakePDF('cv'),'x.exe'))
 assert.equal(checkUpload(fakePDF('cv'),'x.pdf'),'application/pdf')
 console.log('OK · refus hors périmètre, contrôles de requête et de fichier')
 const pass=random(),email='admin@example.invalid',secret=d.createAdmin(email,pass),code=otp(secret)
 await api('login',{email,password:pass,code:'non'},'',401)
 const admin=await login(email,pass,code)
 await api('login',{email,password:pass,code},'',401)
 await req('/admin',null,admin)
 const users={}
 for(const role of ['rh','sales','editor']){
 const email=role+'@example.invalid',password=random()
 let {invite}=await send('users',{action:'invite',email,role},admin)
 const token=invite.split('#')[1],{secret}=await api('enrol',{token})
 await api('enrol',{token,password,code:otp(secret,Math.floor(Date.now()/30000)-1)})
 await api('enrol',{token},'',403)
 users[role]={email,password,secret,cookie:await login(email,password,otp(secret))}
 }
 const sales=users.sales.cookie,rh=users.rh.cookie,editor=users.editor.cookie
 await list('candidates',sales,403);await list('users',rh,403);await list('applications',editor,403)
 await list('requests',rh,403);await list('logs',editor,403)
 await send('settings',{id:'staffing-it',enabled:true},admin,403)
 await send('settings',{id:'staffing-it',enabled:true},rh,403)
 await send('users',{action:'invite'},sales,403)
 console.log('OK · MFA, anti-rejeu, invitations à usage unique et limites de rôles')
 let sample=fixture()
 const ack=await req('/api/demo',sample,'',201)
 const receipt=ack.headers.get('set-cookie').split(';')[0]
 const a=await ack.json();assert.equal(a.ref,(await api('demo',sample,'',201)).ref)
 assert((await (await req('/candidature-confirmation',null,receipt)).text()).includes(a.ref))
 assert(!(await (await req('/candidature-confirmation?ref='+a.ref,null,'digitalio_receipt=abc')).text()).includes(a.ref))
 await api('demo',{...sample,type:'besoin'},'',409)
 let apps=await list('applications',rh);assert.equal(apps.length,1)
 let item=apps[0],ticket={kind:'cv',id:item.document}
 await api('ticket',ticket,sales,403);await api('ticket',ticket,rh,403)
 const {url}=await api('ticket',ticket,admin)
 await req(url,null,sales,403);const doc=await req(url,null,admin);assert.deepEqual(Buffer.from(await doc.arrayBuffer()),fakePDF('cv'))
 await req(url,null,admin,403)
 const expired=await api('ticket',ticket,admin)
 d.run('UPDATE tickets SET expires=0')
 await req(expired.url,null,admin,403)
 await send('applications',{id:item.id,stage:ats[3],note:'Démonstration',starts:'2027-01-01T10:00',interview:'RH'},rh)
 assert.equal((await list('applications',admin))[0].interviews.length,1)
 const word=demoFile('besoin','docx')
 await api('demo',{...fixture(),type:'besoin',file:{ext:'docx',content:word.toString('base64')}},'',201)
 await api('demo',{...fixture(),file:{ext:'docx',content:word.toString('base64')}},'',415)
 await api('demo',{...fixture(),file:{ext:'pdf',content:'JVBERi0xLjQ='}},'',415)
 const opp=(await list('deals',sales))[0]
 await send('deals',{id:opp.id,stage:crm[5],next_action:'Essai'},sales)
 const need=(await list('requests',sales))[0]
 const companyTicket=await api('ticket',{kind:'company',id:need.document},sales)
 const downloaded=await req(companyTicket.url,null,sales)
 assert.match(downloaded.headers.get('content-disposition'),/docx/)
 assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()),word)
 assert.equal(Object.keys(templates).length,7)
 for(const t of Object.keys(templates))assert.equal(renderMail(t,{prenom:'Exemple',ref:'TEST',admin:origin,politique:origin,date:'lundi',heure:'10h',lien:origin}).length,2)
 await api('ticket',{kind:'company',id:item.document},sales,403)
 await req('/api/export',null,rh,403)
 await req('/api/export',null,admin)
 assert.equal((await list('companies',rh))[0].contacts,undefined)
 const uid=(await list('users',admin)).find(v=>v.role==='rh').id
 await send('users',{action:'update',role:'rh',cv:true,id:uid},admin)
 await list('applications',rh,401)
 const rh2=await login(users.rh.email,users.rh.password,otp(users.rh.secret,Math.floor(Date.now()/30000)+1))
 const temp=await api('ticket',ticket,rh2)
 await req(temp.url,null,rh2)
 await req('/api/export',null,rh2,403)
 console.log('OK · persistance ATS et CRM, doublons, notes, entretiens, accès et révocation')
 const job={title:'Test local',field:'IT',description:'Test',scope:'interne',mode:'Hybride',city:'Casablanca',tech:'JS',experience:'2 ans',training:'Test',contract:'CDI',missions:'Exemple',skills:'JS',expires:'2099-12-30',status:jobStates[0]}
 await send('jobs',{...job,status:jobStates[2],verified:true},admin,400)
 const {id}=await send('jobs',job,admin)
 await send('jobs',{...job,id,status:jobStates[2]},admin,400)
 await send('jobs',{...job,id,status:jobStates[2],verified:true},admin)
 const slug=d.publicData().jobs[0].slug
 await req('/offres-emploi/'+slug)
 await api('demo',{...fixture(),job:slug},'',201)
 assert.equal(d.one('SELECT count(*) n FROM applications WHERE job_id=?',id).n,1)
 d.run("UPDATE jobs SET expires='2000-01-01' WHERE id=?",id)
 await req('/offres-emploi/'+slug,null,'',404)
 await api('demo',{...fixture(),job:slug},'',409)
 assert.equal(d.publicData().jobs.length,0)
 const edit={id:'/a-propos',title:'Nouvelle page',description:'<script>test</script>'}
 await send('content',edit,editor);assert(!d.publicData().pages[edit.id])
 await send('content',{...edit,action:'publish'},editor,403)
 await send('content',{...edit,action:'publish'},admin)
 assert((await (await req('/a-propos')).text()).includes('&lt;script&gt;test'))
 await send('content',{id:'faq',body:'[["Question",""]]'},editor,400)
 await send('content',{id:'faq',body:'[["Question de test","Réponse de test"]]'},editor)
 assert(!(await (await req('/faq')).text()).includes('Question de test'))
 await send('content',{id:'faq',action:'publish'},admin)
 assert((await (await req('/faq')).text()).includes('Réponse de test'))
 const ui=JSON.parse((await list('content',admin)).find(x=>x.id==='interface').draft)
 await send('content',{id:'interface',...ui,photo:'../demo.db'},admin,400)
 await send('content',{id:'interface',...ui,contact:'Discuter'},editor)
 await send('content',{id:'interface',action:'publish'},admin)
 assert((await (await req('/')).text()).includes('Discuter'))
 d.validated.push('staffing-it')
 await send('settings',{id:'staffing-it',enabled:true},admin)
 await req('/services/staffing-it')
 assert((await (await req('/sitemap.xml')).text()).includes('staffing-it'))
 await send('settings',{id:'staffing-it',enabled:false},admin)
 await req('/services/staffing-it',null,'',404)
 assert(!(await (await req('/sitemap.xml')).text()).includes('staffing-it'))
 const posts=await list('posts',editor);assert.equal(posts.length,8)
 await send('posts',{action:'publish',id:posts[0].id,verified:true},admin,403)
 await send('posts',{action:'publish',id:posts[2].id,verified:true},admin)
 await req('/blog/'+posts[2].slug)
 await send('users',{action:'revoke',id:uid},admin)
 await list('applications',rh2,401)
 assert.equal(d.one('SELECT active FROM profiles WHERE id=?',uid).active,0)
 assert.equal(d.all('PRAGMA foreign_key_check').length,0)
 d.db.close();d=open(file,key);app=application(d,origin)
 assert.equal((await list('deals',sales))[0].stage,crm[5])
 assert.equal((await list('applications',admin)).length,2)
 await api('logout',{},admin)
 await list('logs',admin,401)
 console.log('OK · validation, clôture, CMS, protection HTML, redémarrage, déconnexion')
 console.log(count+' requêtes vérifiées en mémoire, base de test isolée.')
}finally{d.db.close();rmSync(folder,{recursive:true,force:true})}

import {guides,captions,company} from './editorial.mjs'
import {page as staticPage,sitemap as staticMap} from './build.mjs'
const mapXML=staticMap({})
for(const {slug,title,image} of guides){
 const path='/blog/'+slug,html=staticPage(path)
 assert(html.includes('<h1>'+title+'</h1>'))
 assert(html.includes('index,follow')&&!html.includes('noindex,nofollow'))
 assert(html.includes('window.live=false'))
 assert(html.includes('class="work-sample"')&&html.includes('property="og:image"'))
 assert(mapXML.includes(path))
 assert(html.includes('"@type":"Article"'))
 assert(html.includes('content="article"'))
}
assert(!mapXML.includes('/deposer-cv')&&!mapXML.includes('/admin'))
for(const key of Object.keys(captions)){
 const photo=read(new URL('./media/'+key+'.webp',import.meta.url))
 assert.equal(photo.subarray(8,12).toString(),'WEBP')
 assert(photo.length<200000)
}
const legal=staticPage('/mentions-legales')
for(const fact of [...Object.values(company),'Vercel Inc.'])assert(legal.includes(fact))
console.log('OK · guides, données structurées, sélection du sitemap, WebP et mentions légales')

import {tools,compute,portals} from './simulateurs.mjs'
const value=(s,arr)=>compute(s,arr)[0].replace(/\s/g,'')
assert.equal(value('revenu-mission',[2200,18,0,1200,0]),'38400DH')
assert.equal(value('revenu-mission',[1000,10,5,500,2500]),'6500DH')
assert.equal(value('tjm',[24000,12,1600,0,0]),'2134DH/jour')
assert.equal(value('tjm',[16000,20,0,2000,10]),'1000DH/jour')
assert.equal(value('budget-projet',[2400,40,8000,10]),'114400DH')
assert.equal(value('rentabilite',[60000,80,150,2000]),'6mois')
assert.equal(value('rentabilite',[60000,0,150,2000]),'Nonatteint')
for(const p of Object.keys(portals)){
 const rendered=staticPage(p)
 assert(mapXML.includes(p),p)
 assert(rendered.includes('window.live=false'))
 if(p.startsWith('/simulateurs/'))assert(rendered.includes('data-calc=')&&rendered.includes('data-total'))
}
console.log('OK · calculateurs, cas sans retour, fiches et liens du plan de site')

import {base as originSEO} from './view.mjs'
const publishedPaths=Object.keys(getRoutes())
const listed=[...mapXML.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1])
const readDist=p=>read(new URL('./dist/'+p,import.meta.url),'utf8')
const canonicalTitles=new Set(),descriptions=new Set()
for(const path of publishedPaths){
 const pageHTML=readDist(path==='/404'?'404.html':path.slice(1)+(path==='/'?'':'/')+'index.html')
 const title=pageHTML.match(/<title>(.+?)<\/title>/)[1],desc=pageHTML.match(/<meta name="description" content="(.*?)"/)[1]
 const canonical=pageHTML.match(/rel="canonical" href="([^"]+)"/)[1]
 assert.equal(canonical,originSEO+path,path)
 const inMap=listed.includes(canonical)
 const headings=[...pageHTML.split('<main')[1].split('</main>')[0].matchAll(/<h([1-6])\b/g)].map(m=>Number(m[1]))
 assert(!headings.some((h,i)=>i>0&&h>headings[i-1]+1),path+' '+headings.join(' '))
 assert.equal(inMap,pageHTML.includes('name="robots" content="index,follow'),path)
 if(!inMap)continue
 assert(!canonicalTitles.has(title)&&!descriptions.has(desc),path)
 canonicalTitles.add(title);descriptions.add(desc)
 const structured=JSON.parse(pageHTML.match(/application\/ld\+json">([^<]+)<\/script>/)[1])['@graph']
 assert(structured.some(n=>n['@type']==='Organization'&&n.address.addressLocality==='Marrakech'))
 if(path!=='/')assert(structured.some(n=>n['@type']==='BreadcrumbList'&&n.itemListElement.at(-1).item===canonical))
 if(path==='/faq')assert(structured.some(n=>n['@type']==='FAQPage'&&n.mainEntity.length>4))
 if(path.startsWith('/services/'))assert(structured.some(n=>n['@type']==='Service'))
 assert(pageHTML.includes('og:locale')&&pageHTML.includes('twitter:card'))
}
assert.equal(canonicalTitles.size,listed.length)
assert(readDist('robots.txt').includes('Sitemap: '+originSEO+'/sitemap.xml'))
for(const p of ['/faq','/contact','/services/conseil-it','/expertises','/plan-du-site'])assert(listed.includes(originSEO+p))
for(const f of ['llms.txt','llms-full.txt']){
 const raw=readDist(f)
 assert(!/\/(admin|api|deposer-cv|candidature-|services\/(staffing-it|portage-salarial|recrutement-it))/.test(raw))
 for(const m of raw.matchAll(/\]\((https?:[^)]+)\)/g))assert(m[1]===originSEO+'/llms-full.txt'||listed.includes(m[1]),m[1])
}
assert(readDist('llms-full.txt').length>readDist('llms.txt').length)
new Function(readDist('assets/site.js'))
console.log('SEO · '+listed.length+' URL canoniques uniques, balises, schémas, robots et références vérifiés')

import {contactReady} from './contact-config.mjs'
import handler,{mailFor,deliver} from './api/contact.js'
import {retiredForms} from './catalog.mjs'
const cfg={VERCEL_ENV:'production',SMTP_HOST:'smtp.example.invalid',SMTP_FROM:'contact@digitalio.fr',SMTP_PORT:'587',SMTP_USER:'example',SMTP_PASS:'example'}
assert.equal(contactReady(cfg),false)
assert.equal(contactReady({...cfg,CONTACT_APPROVED:'true'}),true)
assert.equal(contactReady({...cfg,CONTACT_APPROVED:'true',VERCEL_ENV:'preview'}),false)
if(!contactReady()){
 let code=0
 await handler({method:'POST'},{setHeader(){},status(s){code=s;return this},json(){}})
 assert.equal(code,503)
}
const sampleContact={profile:'Entreprise',first:'Test',last:'Exemple',email:'test@example.invalid',company:'Exemple',phone:'+212 600000000',message:'Question fictive'}
for(const fields of [{to:'other@example.invalid'},{email:'test@example.invalid\r\nBcc: other@example.invalid'},{profile:'x'},{message:' '},{message:'x'.repeat(2001)}])assert.equal(mailFor({...sampleContact,...fields}),null)
for(const profile of ['Entreprise','Consultant','Partenaire','Autre']){
 const mail=mailFor({...sampleContact,profile})
 assert(mail.text.includes(profile))
 assert.equal(mail.replyTo,sampleContact.email)
 let delivered=false
 await deliver(mail,cfg,{createTransport(options){assert(options.requireTLS);return {async sendMail(out){
  assert.equal(out.subject,'[DIGITALIO MAROC]')
  assert.equal(out.to,'contact@digitalio.fr')
  delivered=true
  return {accepted:[out.to]}
 }}}})
 assert(delivered)
}
for(const p of publishedPaths){
 const source=readDist(p==='/404'?'404.html':p.slice(1)+(p==='/'?'':'/')+'index.html')
 assert.equal(source.toLowerCase().includes(company.owner.toLowerCase()),p==='/mentions-legales',p)
 assert(!/mode démo|· démo|formulaire de démonstration|version de démonstration|sont en démonstration|tester le formulaire|zones d’intervention prioritaires/i.test(source),p)
 assert(source.includes('"areaServed":{"@type":"Country","name":"Maroc"}')||p==='/404')
}
for(const [old,to] of Object.entries(retiredForms)){
 assert(!publishedPaths.includes(old))
 assert(readDist(old.slice(1)+'/index.html').includes('url='+to))
}
for(const p of ['llms.txt','llms-full.txt','assets/site.js','sitemap.xml'])assert(!/chaachoua|mode démo|sont en démonstration|api\/demo/i.test(readDist(p)),p)
console.log('OK · couverture nationale, mentions légales, envoi simulé isolé et verrouillage SMTP')
