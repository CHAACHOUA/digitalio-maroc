import {ats,crm,categories,jobStates} from './catalog.mjs'
import {allowed,roles,slug,today} from './database.mjs'
import {random,hash,requireThat as must,fail} from './security.mjs'
export function change(d,user,b){
 const {run,one,insert,tx,log}=d
 const {module:k,id,action}=b
 must(allowed(user,k),403,'Accès refusé.')
 const val=(k,max=500,req=true)=>{
 let x=b[k]??''
 must(typeof x==='string'&&x.trim().length<=max&&(!req||x.trim()),400,'Champ à vérifier : '+k)
 return x.trim()
 }
 const choose=(k,options)=>{let x=val(k);must(options.includes(x));return x}
 const own=(role)=>{const a=val('owner',60,false);if(!a)return null
 must(one("SELECT p.id FROM profiles p JOIN user_roles r ON p.id=r.profile_id WHERE p.active=1 AND p.id=? AND r.role_id IN ('admin',?)",a,role));return a}
 const docId=typeof id==='string'?id.slice(0,128):''
 return tx(()=>{
 let result={ok:true}
 if(k==='users'){
 let target=docId
 if(action==='invite'){
 const email=val('email',254).toLowerCase()
 must(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&!one('SELECT id FROM profiles WHERE email=?',email),409,'Adresse invalide ou déjà enregistrée.')
 target=insert('profiles',{email,active:0})
 insert('user_roles',{profile_id:target,role_id:choose('role',['rh','sales','editor'])})
 }else{
 must(one("SELECT profile_id FROM user_roles WHERE profile_id=? AND role_id!='admin'",target),403,'Le compte principal est protégé.')
 }
 run('DELETE FROM sessions WHERE profile_id=?',target)
 run('DELETE FROM invitations WHERE profile_id=?',target)
 if(action==='invite'||action==='reset'){
 const code=random()
 run('UPDATE profiles SET active=0,password=NULL,totp=NULL,last_step=0 WHERE id=?',target)
 insert('invitations',{id:hash(code),profile_id:target,expires:Date.now()+3600000})
 result.invite='/admin/login#'+code
 }else if(action==='revoke'){run('UPDATE profiles SET active=0 WHERE id=?',target)}
 else if(action==='update'){
 const role=choose('role',['rh','sales','editor'])
 run('UPDATE user_roles SET role_id=? WHERE profile_id=?',role,target)
 run('UPDATE profiles SET cv=?,export_ok=? WHERE id=?',Number(role==='rh'&&!!b.cv),Number(role==='rh'&&!!b.export_ok),target)
 }else fail(400,'Action inconnue.')
 log(user.id,action,target);return result
 }
 if(k==='settings'){
 must(d.validated.includes(id)||!b.enabled,403,'Validation juridique préalable nécessaire.')
 must(run('UPDATE feature_flags SET enabled=? WHERE id=?',Number(!!b.enabled),docId).changes)
 }else if(k==='content'){
 const row=one('SELECT * FROM site_settings WHERE id=?',docId);must(row)
 if(action==='publish'){
 must(user.role==='admin',403,'Validation réservée au Super Admin.')
 run('UPDATE site_settings SET published=draft WHERE id=?',docId)
 }else{
 let updated
 if(id==='interface'){
 const defaults=JSON.parse(row.draft);updated=Object.fromEntries(Object.keys(defaults).map(x=>[x,val(x,x==='coord'?180:['services','expertises','entreprises','candidats','contact'].includes(x)?16:55,x!=='coord')]))
 must(/^[a-zA-Z0-9_-]+\.webp$/.test(updated.photo)&&d.images?.includes(updated.photo),400,'Image inconnue.')
 }else if(id==='specialites'){
 const initial=JSON.parse(row.draft);updated=initial.map((v,i)=>[val('topic'+i,90),val('text'+i,500),v[2]])
 }else if(id==='faq'){
 try{updated=JSON.parse(val('body',25000))}catch{fail(400,'JSON non valide.')}
 must(Array.isArray(updated)&&updated.length>0&&updated.length<=60&&updated.every(v=>Array.isArray(v)&&v.length===2&&v.every(s=>typeof s==='string'&&s.trim().length>0)),400,'Vérifiez les questions et les réponses. Aucun champ ne doit rester vide.')
 }else updated={title:val('title',145),description:val('description',700),meta:val('meta',155,false)}
 run('UPDATE site_settings SET draft=? WHERE id=?',JSON.stringify(updated),docId)
 }
 }else if(k==='jobs'){
 const status=choose('status',jobStates),title=val('title',120),scope=choose('scope',['interne','tiers'])
 const old=docId&&one('SELECT * FROM jobs WHERE id=?',docId)
 must(!docId||old,404,'Offre inconnue.')
 must(scope==='interne'||d.flags().includes('recrutement-it'),403,'Recrutement externe désactivé.')
 const pub=status==='Publiée',expires=val('expires',10,pub)
 if(pub)must(old&&b.verified===true&&/^\d{4}-\d{2}-\d{2}$/.test(expires)&&Number.isFinite(Date.parse(expires))&&new Date(expires).toISOString().slice(0,10)===expires&&expires>=today(),400,'Enregistrez d’abord un brouillon. Confirmez ensuite la réalité de l’offre et sa date de clôture.')
 const fields={title,status,scope,expires,verified:Number(pub),published:pub?old.published||new Date().toISOString():null}
 for(let key of ['description','field','missions','skills','training','experience','city','contract','mode','tech','company','salary'])fields[key]=val(key,4500,pub&&!['salary','company'].includes(key))
 if(pub)must(['Présentiel','Hybride','Télétravail'].includes(fields.mode))
 if(scope==='interne')fields.company='Digitalio'
 if(old)run('UPDATE jobs SET '+Object.keys(fields).map(k=>k+'=?').join(',')+' WHERE id=?',...Object.values(fields),docId)
 else{let ref='DIG-'+random().slice(0,8).toUpperCase();result.id=insert('jobs',{...fields,ref,slug:slug(title)+'-'+ref.toLowerCase()})}
 }else if(k==='posts'){
 if(action==='publish'){
 must(user.role==='admin'&&b.verified===true,403,'Validation du contenu par le Super Admin requise.')
 const item=one('SELECT * FROM articles WHERE id=?',docId);must(item)
 const needed={'Recrutement IT':'recrutement-it','Freelance et portage':'portage-salarial'}[item.category]
 must(!needed||d.flags().includes(needed),403,'Catégorie réglementée inactive.')
 run("UPDATE articles SET status='Publié', published=CURRENT_TIMESTAMP WHERE id=?",docId)
 }else{
 const data={title:val('title',150),category:choose('category',categories),summary:val('summary',800),body:val('body',25000),status:'Brouillon'}
 if(docId)must(run('UPDATE articles SET title=?,category=?,summary=?,body=?,status=? WHERE id=?',...Object.values(data),docId).changes)
 else result.id=insert('articles',{...data,slug:slug(data.title)+'-'+random().slice(0,6)})
 }
 }else if(k==='applications'){
 const app=one('SELECT * FROM applications WHERE id=?',docId);must(app)
 run('UPDATE applications SET stage=?,owner=? WHERE id=?',choose('stage',ats),own('rh'),docId)
 if(b.note)insert('notes',{application_id:docId,author:user.id,body:val('note',2500)})
 if(b.starts){must(!isNaN(Date.parse(b.starts)));insert('interviews',{application_id:docId,starts:val('starts',40),title:val('interview',120)})}
 }else if(k==='candidates'){
 must(run('UPDATE candidates SET tags=?,availability=?,archived=?,owner=? WHERE id=?',val('tags',500,false),val('availability',100,false),Number(!!b.archived),own('rh'),docId).changes)
 }else if(k==='companies'){
 must(allowed(user,'deals'),403,'Lecture seule.')
 must(run('UPDATE companies SET owner=?,status=?,next_action=? WHERE id=?',own('sales'),choose('status',crm),val('next_action',500,false),docId).changes)
 if(b.note)insert('notes',{company_id:docId,author:user.id,body:val('note',2500)})
 }else if(k==='deals'){
 must(run('UPDATE opportunities SET stage=?,owner=?,next_action=? WHERE id=?',choose('stage',crm),own('sales'),val('next_action',500,false),docId).changes)
 }else if(['requests','partners'].includes(k)){
 must(run('UPDATE company_requests SET status=? WHERE id=?',choose('status',['Nouveau','En cours','Qualifié','Clôturé']),docId).changes)
 }else fail(403,'Modification interdite.')
 log(user.id,k+' · '+(action==='publish'?'publication':'modification'),result.id||docId)
 return result
 })
}
