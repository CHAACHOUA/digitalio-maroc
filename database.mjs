import { DatabaseSync } from 'node:sqlite'
import {randomUUID as uid} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {categories,drafts,services,ats,crm,faq,domains} from './catalog.mjs'
import {getRoutes} from './view.mjs'
import {sample} from './forms.mjs'
import {vault,password,random,hash,requireThat as must,mfaSecret,checkUpload} from './security.mjs'
import {checkedFixture} from './fixtures.mjs'
export const roles={admin:'Super Admin',rh:'RH',sales:'Commercial',editor:'Éditeur'}
export const perms={admin:'home candidates applications jobs companies requests deals partners content posts users settings logs',rh:'home candidates applications jobs companies',sales:'home companies requests deals partners',editor:'home content posts'}
export const allowed=(u,k)=>!!u&&perms[u.role]?.split(' ').includes(k)
export const slug=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,95)
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Casablanca'}).format(new Date())
export function open(file,key,validated=[]){
 const box=vault(key),db=new DatabaseSync(file)
 db.exec('PRAGMA foreign_keys=ON;PRAGMA recursive_triggers=OFF;PRAGMA busy_timeout=5000;PRAGMA secure_delete=ON;')
 let principal=null
 db.function('current_profile',()=>principal)
 const one=(q,...args)=>db.prepare(q).get(...args)
 const all=(q,...args)=>db.prepare(q).all(...args)
 const run=(q,...args)=>db.prepare(q).run(...args)
 const insert=(table,obj)=>{const v={id:uid(),...obj};run('INSERT INTO '+table+' ('+Object.keys(v).join(',')+') VALUES ('+Object.keys(v).map(()=>'?').join(',')+')',...Object.values(v));return v.id}
 const tx=f=>{db.exec('BEGIN IMMEDIATE');try{let result=f();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
 const log=(actor,action,target)=>insert('activity_logs',{actor,action,target})
 if(!one('PRAGMA user_version').user_version)db.exec(readFileSync(new URL('./migrations/001.sql',import.meta.url),'utf8'))
 if(!one('SELECT id FROM roles LIMIT 1'))tx(()=>{
 for(const [id,label] of Object.entries(roles))insert('roles',{id,label})
 for(const [slug,title,,,,,regulated] of services){insert('services',{slug,title,regulated:Number(!!regulated)});if(regulated)insert('feature_flags',{id:slug})}
 for(const [title,cat,summary,...text] of drafts)insert('articles',{slug:slug(title),title,category:categories[cat],summary,body:text.join('\n\n'),status:'Brouillon'})
 for(const [id,[title,description,meta]] of Object.entries(getRoutes({flags:services.map(s=>s[0])})))if(id!=='/404')insert('site_settings',{id,draft:JSON.stringify({title:id==='/'?'Connectons les talents aux ambitions des entreprises.':title,description,meta:meta||''})})
 insert('site_settings',{id:'faq',draft:JSON.stringify(faq)})
 })
 function createAdmin(email,pass){
 must(!one("SELECT id FROM user_roles WHERE role_id='admin'"),409,'Administrateur déjà configuré.')
 must(/^\S+@\S+\.\S+$/.test(email)&&pass.length>=14)
 const secret=mfaSecret()
 tx(()=>{const id=insert('profiles',{email:email.toLowerCase(),password:password(pass),totp:box.seal(secret)});insert('user_roles',{profile_id:id,role_id:'admin'});log(id,'Initialisation','admin')})
 return secret
 }
 if(!one("SELECT id FROM site_settings WHERE id='interface'"))insert('site_settings',{id:'interface',draft:JSON.stringify({services:'Nos services',expertises:'Expertises',entreprises:'Entreprises',candidats:'Candidats',contact:'Contact',company:'Je suis une entreprise',candidate:'Je suis un candidat',domains:'Découvrir nos expertises',coord:'',photo:'equipe.webp'})})
 if(!one("SELECT id FROM site_settings WHERE id='specialites'"))insert('site_settings',{id:'specialites',draft:JSON.stringify(domains)})
 const flags=()=>all('SELECT id FROM feature_flags WHERE enabled=1').map(r=>r.id).filter(k=>validated.includes(k))
 function publicData(){
 let pages={},questions=faq,ui={},topics=domains
 for(const row of all('SELECT id,published FROM site_settings WHERE published IS NOT NULL')){
 if(row.id==='faq')questions=JSON.parse(row.published);else if(row.id==='interface')ui=JSON.parse(row.published);else if(row.id==='specialites')topics=JSON.parse(row.published);else pages[row.id]=JSON.parse(row.published)
 }
 const active=flags()
 const jobs=all("SELECT * FROM jobs WHERE status='Publiée' AND verified=1 AND expires>=? AND published<=? AND (scope='interne' OR ?=1) ORDER BY published DESC",today(),new Date().toISOString(),Number(active.includes('recrutement-it')))
 const posts=all("SELECT * FROM articles WHERE status='Publié' ORDER BY published DESC").filter(a=>!['Recrutement IT','Freelance et portage'].includes(a.category)||active.includes(a.category==='Recrutement IT'?'recrutement-it':'portage-salarial'))
 return {server:true,production:false,flags:active,pages,ui,domains:topics,faq:questions,jobs,posts}
 }
 function demo(b){
 must(b.ack===true&&typeof b.key==='string'&&/^[a-f0-9-]{36}$/.test(b.key)&&['cv','besoin','contact','rdv','poste','partenaire'].includes(b.type)&&Object.keys(b).every(k=>['key','type','job','ack','pool','file'].includes(k)),400,'Seul le scénario fictif prédéfini est autorisé.')
 const bytes=checkedFixture(b.type,b.file)
 must(b.type!=='poste'||flags().includes('recrutement-it'),403,'Activité fermée.')
 const job=b.job?publicData().jobs.find(j=>j.slug===b.job):null
 must(!b.job||job&&b.type==='cv',409,'Offre fermée ou inconnue.')
 const existing=one('SELECT ref,kind FROM submissions WHERE id=?',hash(b.key))
 must(!existing||existing.kind===b.type,409,'Cette référence de test a déjà été utilisée pour un autre parcours.')
 if(existing)return {ref:existing.ref}
 const cv=b.type==='cv',v=sample(b.type),ref=(cv?'CV-':'PRO-')+random().slice(0,12).toUpperCase()
 return tx(()=>{
 insert('submissions',{id:hash(b.key),ref,kind:b.type})
 const doc={digest:hash(bytes),mime:checkUpload(bytes,'demo.'+(b.file?.ext||'pdf'),Number(process.env.MAX_UPLOAD_BYTES||10485760)),scan:'interne-fictif',content:box.seal(bytes)}
 if(cv){
 const {first,last,city,field,email,availability,phone,experience,skills,contract}=v
 let id=one('SELECT id FROM candidates WHERE email=?',email)?.id
 if(!id){id=insert('candidates',{first,last,city,field,email,availability,phone,experience:Number(experience),skills,contract})
 for(const skill of skills.split(', '))insert('candidate_skills',{candidate_id:id,skill})}
 const application_id=insert('applications',{candidate_id:id,job_id:job?.id||null,ref,source:job?'Offre':'Spontanée',scope:job?.scope||'interne',message:v.message,stage:ats[0]})
 insert('candidate_documents',{candidate_id:id,application_id,...doc})
 for(const purpose of ['démonstration','vivier'])insert('candidate_consents',{candidate_id:id,purpose,granted:Number(purpose==='démonstration'||b.pool===true),notice_version:'DEMO-1'})
 }else{
 let cid=one('SELECT id FROM companies WHERE name=?',v.company)?.id
 if(!cid){
 cid=insert('companies',{name:v.company,city:v.city,sector:v.sector,status:crm[0]})
 insert('company_contacts',{company_id:cid,name:v.name,position:v.position,email:v.email,phone:v.phone,preference:v.preference})}
 const request_id=insert('company_requests',{company_id:cid,ref,kind:b.type,title:v.title,details:JSON.stringify(v),status:'Nouveau'})
 insert('opportunities',{company_id:cid,request_id,title:v.title,stage:crm[0]})
 if(['besoin','poste'].includes(b.type))insert('company_documents',{request_id,...doc})
 }
 for(const kind of cv?['confirmation_cv','alerte_rh']:['confirmation_besoin','alerte_commercial'])insert('notifications',{kind,reference:ref})
 log('demo','Dépôt fictif',ref)
 return {ref}
 })
 }
 function dashboard(u,k){
 must(allowed(u,k),403,'Accès refusé.')
 const hr=allowed(u,'applications'),sales=allowed(u,'deals')
 if(k==='home'){
 const stats={},groups={}
 if(hr){
 const c=one("SELECT count(*) n,sum(stage=?) fresh,sum(stage IN (?,?)) todo FROM applications",ats[0],ats[0],ats[1])
 Object.assign(stats,{'Candidats':one('SELECT count(*) n FROM candidates').n,'Nouvelles candidatures':c.fresh||0,'À traiter':c.todo||0,'Offres actives':publicData().jobs.length,'En validation':one("SELECT count(*) n FROM jobs WHERE status='En attente de validation'").n})
 for(const [label,col] of Object.entries({'Métier':'c.field','Ville':'c.city','Source':'a.source','Mois':'substr(a.created_at,1,7)'}))groups[label]=all('SELECT '+col+' label,count(*) n FROM applications a JOIN candidates c ON a.candidate_id=c.id GROUP BY 1 ORDER BY 1')
 }
 if(sales)Object.assign(stats,{'Nouvelles demandes':one("SELECT count(*) n FROM company_requests WHERE status='Nouveau'").n,'Opportunités':one('SELECT count(*) n FROM opportunities').n})
 if(allowed(u,'posts'))stats['Articles en brouillon']=one("SELECT count(*) n FROM articles WHERE status='Brouillon'").n
 return {stats,groups}
 }
 if(k==='settings')return all('SELECT * FROM feature_flags').map(x=>({...x,validated:validated.includes(x.id),enabled:flags().includes(x.id)}))
 if(k==='companies'&&!sales)return all('SELECT id,name,sector,city FROM companies')
 if(k==='companies')return all('SELECT * FROM companies').map(r=>({...r,contacts:all('SELECT * FROM company_contacts WHERE company_id=?',r.id),history:all('SELECT ref,title,created_at,status FROM company_requests WHERE company_id=?',r.id),deals:all('SELECT title,stage FROM opportunities WHERE company_id=?',r.id),notes:all('SELECT body,created_at FROM notes WHERE company_id=?',r.id)}))
 if(k==='candidates')return all('SELECT * FROM candidates').map(r=>({...r,history:all('SELECT ref,stage,created_at FROM applications WHERE candidate_id=?',r.id)}))
 if(k==='applications')return all('SELECT a.*,c.first,c.last,c.city,c.field,c.skills,c.experience,c.tags,j.title,d.id document FROM applications a JOIN candidates c ON c.id=a.candidate_id LEFT JOIN jobs j ON j.id=a.job_id LEFT JOIN candidate_documents d ON d.application_id=a.id ORDER BY a.created_at DESC').map(r=>({...r,notes:all('SELECT body,created_at FROM notes WHERE application_id=?',r.id),interviews:all('SELECT starts,title FROM interviews WHERE application_id=?',r.id)}))
 if(k==='requests'||k==='partners')return all('SELECT r.*,d.id document FROM company_requests r LEFT JOIN company_documents d ON d.request_id=r.id ORDER BY r.created_at DESC').filter(r=>k==='requests'||r.kind==='partenaire')
 if(k==='users')return all('SELECT p.id,p.email,p.active,p.cv,p.export_ok,r.role_id role FROM profiles p JOIN user_roles r ON p.id=r.profile_id')
 if(k==='jobs')return all('SELECT * FROM jobs ORDER BY created_at DESC').map(r=>r.status==='Publiée'&&r.expires<today()?{...r,status:'Expirée'}:r)
 return all({deals:'SELECT * FROM opportunities',posts:'SELECT * FROM articles',content:'SELECT * FROM site_settings',logs:'SELECT * FROM activity_logs ORDER BY rowid DESC LIMIT 300'}[k])
 }
 function document(u,kind,id){
 if(kind==='cv'){principal=u.id;try{return one('SELECT * FROM permitted_cv WHERE id=?',id)}finally{principal=null}}
 must(kind==='company'&&allowed(u,'requests'),403,'Accès refusé.')
 return one("SELECT * FROM company_documents WHERE id=? AND scan IN ('interne-fictif','propre')",id)
 }
 return {db,one,all,run,tx,log,insert,box,createAdmin,publicData,demo,dashboard,document,flags,validated}
}
