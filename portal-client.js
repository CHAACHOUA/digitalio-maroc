'use strict';
const main=document.getElementById('portal'),logout=document.getElementById('logout'),space=document.body.dataset.space;
const routes={candidate:'/espace-candidat',consultant:'/espace-consultant',company:'/espace-entreprise',staff:'/admin'};
const h=(tag,attrs={},...children)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='text')e.textContent=v??'';else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)e.setAttribute(k,v===true?'':v)}for(const child of children.flat(Infinity)){if(child!=null)e.append(child instanceof Node?child:document.createTextNode(String(child)))}return e};
const p=(s,c='')=>h('p',{class:c,text:s}),title=s=>h('h1',{text:s}),card=(heading,...content)=>h('section',{class:'portal-card'},h('h2',{text:heading}),content),btn=(s,fn,secondary=false)=>h('button',{type:'button',class:'pbtn'+(secondary?' secondary':''),onclick:fn,text:s});
const labels={new:'Nouveau',review:'À analyser',qualified:'Qualifié',interview:'Entretien',hold:'En attente',closed:'Clôturé',archived:'Archivé',meeting:'Rendez-vous',proposal:'Proposition',won:'Gagné',lost:'Perdu',pending:'Analyse en attente',clean:'Validé',rejected:'Refusé'};
let message=h('p',{class:'portal-status',role:'status',hidden:true});
function show(msg,error=false){message.hidden=false;message.className='portal-status'+(error?' error':'');message.textContent=msg}
function reset(heading){message=h('p',{class:'portal-status',role:'status',hidden:true});main.replaceChildren(title(heading),message)}
async function call(action,payload={}){
 const response=await fetch('/api/portal',{method:'POST',headers:{'Content-Type':'application/json','X-Digitalio':'portal'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({action,payload})});
 const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok){const e=new Error(data.error||'Service momentanément indisponible.');e.status=response.status;throw e}return data;
}
function form(fields,submit,handler){const f=h('form',{},fields,h('button',{type:'submit',class:'pbtn',text:submit}));f.addEventListener('submit',async e=>{e.preventDefault();const button=f.querySelector('button[type=submit]');button.disabled=true;const values=Object.fromEntries(new FormData(f));try{await handler(values,f)}catch(err){show(err.message,true)}finally{button.disabled=false}});return f}
const input=(label,name,value='',type='text',required=false,max=150)=>h('label',{},label,h('input',{name,type,value,required,maxlength:max,...(type==='email'?{autocomplete:'email'}:type==='password'?{autocomplete:'current-password'}:{})}));
const area=(label,name,value='',required=false,max=3000)=>h('label',{},label,h('textarea',{name,required,maxlength:max},value));
function select(label,name,values,value=''){const s=h('select',{name,required:values[0][0]!==''},values.map(([k,t])=>h('option',{value:k},t)));s.value=value||values[0][0];return h('label',{},label,s)}
function navigation(panels){
 const nav=h('nav',{class:'portal-side','aria-label':'Votre espace'}),body=h('div',{class:'portal-content'});
 let current;
 for(const [name,view] of panels){const b=h('button',{type:'button','aria-pressed':false,text:name,onclick:()=>{if(current)current.setAttribute('aria-pressed','false');current=b;b.setAttribute('aria-pressed','true');body.replaceChildren(view());}});nav.append(b);}
 nav.firstElementChild.click();
 return h('div',{class:'portal-shell'},nav,body);
}
const fmtDate=value=>value?new Date(value.length===10?value+'T12:00:00':value).toLocaleDateString('fr-MA'):'';
const metric=(label,value)=>h('div',{class:'portal-metric'},h('strong',{text:value}),p(label,'portal-muted'));
const metrics=(...m)=>h('div',{class:'portal-metrics'},m);
const meta=xs=>p(xs.filter(x=>x!==null&&x!==undefined&&x!=='').join(' · '),'portal-muted');
function filterPanel(rows,searchFields,statuses,render,empty,extra=[]){
 const search=h('input',{type:'search',placeholder:'Rechercher…','aria-label':'Rechercher',maxlength:150}),status=select('Statut','filter',[['','Tous'],...statuses.map(x=>[x,labels[x]||x])]);
 const filters=extra.map(([label,key,values])=>[key,select(label,key,[['','Tous'],...values.map(x=>[x,x])])]);
 const count=p('','portal-muted'),results=h('div',{class:'portal-list'}),normalize=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function refresh(){
  const q=normalize(search.value).trim().split(/\s+/).filter(Boolean);
  const hits=rows.filter(x=>q.every(word=>normalize(searchFields.map(k=>x[k]).flat().join(' ')).includes(word))&&(!status.querySelector('select').value||x.status===status.querySelector('select').value)&&filters.every(([k,e])=>!e.querySelector('select').value||x[k]===e.querySelector('select').value));
  count.textContent=hits.length+' résultat(s) sur '+rows.length+' affichés';results.replaceChildren(...(hits.length?hits.map(render):[p(empty,'portal-muted')]));
 }
 search.addEventListener('input',refresh);status.addEventListener('change',refresh);for(const [,e] of filters)e.addEventListener('change',refresh);
 refresh();return h('div',{},h('div',{class:'portal-filters'},h('label',{},'Recherche',search),status,filters.map(([,e])=>e)),count,results);
}
const audiences=[['candidate','candidat','Candidat','Présenter votre parcours et suivre vos candidatures.'],['consultant','consultant','Consultant','Présenter vos compétences et vos disponibilités.'],['company','entreprise','Entreprise','Décrire vos besoins IT et suivre vos demandes.']];
let preferred=audiences.find(x=>x[1]===new URL(location.href).searchParams.get('espace'))?.[0]||'';
try{if(preferred)sessionStorage.setItem('digitalio-space',preferred);else preferred=sessionStorage.getItem('digitalio-space')||''}catch{}
function remember(kind){preferred=kind;try{sessionStorage.setItem('digitalio-space',kind)}catch{}}
async function login(){
 reset('Votre espace Digitalio');logout.hidden=true;
 const emailForm=form([input('Adresse e-mail','email','','email',true,254)],'Recevoir un lien de connexion',async v=>{await call('start',v);show('Consultez votre messagerie et ouvrez le lien reçu dans ce navigateur. Si aucun e-mail n’arrive, vérifiez vos indésirables.');});
 const passwordForm=form([input('Adresse e-mail','email','','email',true,254),input('Mot de passe','password','','password',true,256)],'Se connecter',async v=>{await call('password',v);await start()});
 const options=h('div',{class:'portal-audiences','aria-label':'Choisir votre espace'});
 const panel=card('Connexion par e-mail',p('Utilisez votre adresse e-mail. Vous pourrez choisir votre espace après vérification de votre adresse.'),emailForm,h('details',{},h('summary',{},'J’ai déjà un mot de passe'),passwordForm),p('Les collaborateurs Digitalio utilisent leur adresse autorisée.','portal-muted'));
 main.append(options,h('div',{class:'portal-login'},panel));
 try{
  const {data}=await call('availability');
  for(const [kind,,label,description] of audiences){
   const open=kind==='company'?data.company:data.candidate;
   const control=h('button',{type:'button',class:'portal-audience','aria-pressed':preferred===kind,onclick:()=>{remember(kind);for(const b of options.children)b.setAttribute('aria-pressed',String(b===control));panel.querySelector('input').focus();panel.querySelector('h2').textContent='Connexion · '+label}},h('strong',{text:label}),p(description),h('small',{text:open?'Inscription ouverte':'Connexion aux comptes existants'}));
   options.append(control);if(preferred===kind)panel.querySelector('h2').textContent='Connexion · '+label;
  }
 }catch{/* Existing accounts can still sign in. */}
}
async function onboard(a){
 reset('Créer votre espace');logout.hidden=false;
 if(!a.collection_enabled){main.append(card('Ouverture des comptes',p('La création de comptes n’est pas encore ouverte. Vous pouvez nous transmettre votre besoin depuis la page Contact.'),h('a',{class:'pbtn',href:'/contact'},'Nous contacter')));return}
 const kinds=[];if(a.candidate_registration)kinds.push(['candidate','Candidat'],['consultant','Consultant']);if(a.company_registration)kinds.push(['company','Entreprise']);
 if(!kinds.length){main.append(card('Accès sur invitation',p('Votre compte n’a pas encore accès à un espace. Contactez Digitalio.')));return}
 const choice=select('Type d’espace','kind',kinds,kinds.some(x=>x[0]===preferred)?preferred:kinds[0][0]),company=input('Nom de l’entreprise','company',''),companyField=company.querySelector('input');
 const profession=input('Métier ou spécialité IT (facultatif)','profession'),position=input('Fonction (facultatif)','position');
 const pool=h('label',{class:'check'},h('input',{type:'checkbox',name:'pool',value:'true'}),h('span',{},'Je souhaite être recontacté pour de futures opportunités. Ce choix est facultatif et modifiable.'));
 const update=()=>{const kind=choice.querySelector('select').value,isCompany=kind==='company';company.hidden=!isCompany;companyField.required=isCompany;position.hidden=!isCompany;profession.hidden=isCompany;pool.hidden=isCompany;remember(kind)};
 choice.addEventListener('change',update);update();
 main.append(h('div',{class:'portal-login'},card('Vos coordonnées',p(a.email,'portal-muted'),form([choice,input('Prénom','first_name','','text',true,80),input('Nom','last_name','','text',true,80),input('Téléphone (facultatif)','phone','','tel',false,30),input('Ville (facultatif)','city','','text',false,100),company,position,profession,h('label',{class:'check'},h('input',{type:'checkbox',name:'consent',value:'true',required:true}),h('span',{},'J’ai lu la ',h('a',{href:'/confidentialite',target:'_blank',rel:'noopener'},'politique de confidentialité'),' et je demande la création de mon espace.')),pool],'Créer mon espace',async v=>{const {kind,first_name,last_name,phone,city,consent}=v;await call('register',{kind,first_name,last_name,phone,city,consent:consent==='true',...(kind==='company'?{company:v.company,position:v.position}:{profession:v.profession,pool:v.pool==='true'})});await start()}))));
}
async function mfa(){
 reset('Vérification en deux étapes');logout.hidden=false;
 const factors=(await call('mfa_info')).data;let factor=factors.find(f=>f.status==='verified');
 const confirm=(id)=>form([h('label',{},'Code à 6 chiffres',h('input',{name:'code',required:true,inputmode:'numeric',autocomplete:'one-time-code',pattern:'[0-9]{6}',maxlength:6}))],'Vérifier',async v=>{await call('mfa_verify',{factor:id,code:v.code});await start()});
 const panel=card('Sécuriser votre accès',p('L’accès aux données de recrutement et aux demandes clients exige une authentification multifacteur.'));
 if(factor)panel.append(confirm(factor.id));else panel.append(btn('Configurer mon application d’authentification',async e=>{const control=e.currentTarget;control.disabled=true;try{const d=(await call('mfa_enroll')).data;panel.replaceChildren(h('h2',{text:'Ajouter Digitalio à votre authentificateur'}),p('Ajoutez un compte TOTP dans Google Authenticator, Microsoft Authenticator ou une application compatible et saisissez cette clé manuellement.'),h('p',{class:'portal-secret',text:d.secret}),p('Ne partagez pas cette clé. Saisissez ensuite le code actuel.'),confirm(d.id))}catch(err){show(err.message,true);control.disabled=false}}));
 main.append(h('div',{class:'portal-login'},panel));
}
function list(items,render,empty){return h('div',{class:'portal-list'},items.length?items.map(render):p(empty,'portal-muted'))}
async function notifications(){const rows=(await call('notifications')).data;return card('Notifications',list(rows,n=>h('article',{class:'portal-item'},p(n.message),p(new Date(n.created_at).toLocaleString('fr-MA'),'portal-muted'),!n.read?btn('Marquer comme lue',async e=>{const control=e.currentTarget;try{await call('read_notification',{id:n.id});control.remove()}catch(err){show(err.message,true)}},true):h('span',{class:'portal-pill'},'Lue')),'Aucune notification.'))}
function statusForm(id,value,options,action,record){return form([select('Statut','status',options.map(x=>[x,labels[x]||x]),value)],'Enregistrer',async(v,f)=>{await call(action,{id,status:v.status});if(record)record.status=v.status;const pill=f.closest('.portal-item')?.querySelector('.portal-item-head .portal-pill');if(pill)pill.textContent=labels[v.status]||v.status;show('Statut enregistré.')})}
async function candidate(a){
 reset(a.kind==='consultant'?'Espace consultant':'Espace candidat');logout.hidden=false;
 const d=(await call('candidate_home')).data,c=d.profile||{};
 const fields=[input('Métier recherché','profession',c.profession||''),input('Ville','city',c.city||'','text',false,100),input('Téléphone','phone',c.phone||'','tel',false,30),input('Disponibilité','availability',c.availability||'','text',false,120),select('Contrat souhaité','contract_preference',[['','À préciser'],...['CDI','CDD','Indépendant','Portage salarial','Mission IT','Stage'].map(x=>[x,x])],c.contract_preference||''),input('Années d’expérience','experience_years',c.experience_years??'','number',false,4),input('Profil LinkedIn (facultatif)','linkedin_url',c.linkedin_url||'','url',false,500),input('Compétences techniques (séparées par des virgules)','skills',(d.skills||[]).join(', '),'text',false,2400),area('Votre recherche et vos expériences','search_summary',c.search_summary||'')];
 const years=fields.find(x=>x.querySelector('[name="experience_years"]'))?.querySelector('input');if(years){years.min='0';years.max='60';years.step='0.5';}
 const profile=card('Mon profil',p((c.first_name||'')+' '+(c.last_name||'')+' · '+a.email),form(fields,'Enregistrer mon profil',async v=>{await call('candidate_save',{...v,skills:v.skills.split(',').map(x=>x.trim()).filter(Boolean)});show('Votre profil a été enregistré.')})); 
 const docs=card('Mes CV',list(d.documents,x=>h('article',{class:'portal-item'},h('h3',{text:x.original_name}),p(labels[x.scan_status]||x.scan_status)),'Aucun CV déposé.'),p('Le dépôt de fichiers sera ouvert après activation du contrôle antivirus. Vous pouvez déjà renseigner vos compétences et votre recherche.','portal-muted'));
 if(a.cv_enabled){docs.lastChild.remove();const cvform=h('form',{},h('label',{},'CV PDF ou DOCX (3 Mo maximum)',h('input',{type:'file',name:'cv',accept:'.pdf,.docx',required:true})),h('button',{type:'submit',class:'pbtn',text:'Déposer mon CV'}));cvform.addEventListener('submit',async e=>{e.preventDefault();const button=cvform.querySelector('button');button.disabled=true;try{const file=cvform.querySelector('input').files[0];if(!file||file.size>3145728)throw Error('CV de 3 Mo maximum.');const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));const r=await fetch('/api/cv',{method:'POST',headers:{'Content-Type':'application/json','X-Digitalio':'portal'},body:JSON.stringify({name:file.name,data:btoa(binary)})});const result=await r.json();if(!r.ok||!result.ok)throw Error(result.error||'Dépôt impossible.');await candidate(a);show('CV reçu, en attente du contrôle de sécurité.')}catch(err){show(err.message,true)}finally{button.disabled=false}});docs.append(cvform)}
 const applications=card('Mes candidatures',list(d.applications,x=>h('article',{class:'portal-item'},h('h3',{text:x.title||'Candidature spontanée'}),p(labels[x.status]||x.status)),'Aucune candidature à ce jour.'),h('a',{class:'pbtn secondary',href:'/offres-emploi'},'Consulter les offres'));
 const notices=await notifications(), overview=card('Votre espace',metrics(metric('Candidatures',d.applications.length),metric('CV déposés',d.documents.length),metric('Compétences',(d.skills||[]).length)),meta([c.profession,c.city,c.contract_preference]),h('div',{class:'portal-actions'},h('a',{class:'pbtn',href:'/offres-emploi'},'Voir les offres'),h('a',{class:'pbtn secondary',href:'/contact?type=candidat'},'Contacter Digitalio')));
 const preferences=card('Mes préférences',p('Choisissez si Digitalio peut vous recontacter pour de futures opportunités.'),form([h('label',{class:'check'},h('input',{type:'checkbox',name:'pool',value:'true',checked:d.pool===true}),h('span',{},'Je souhaite être recontacté pour de futures opportunités.'))],'Enregistrer mon choix',async v=>{await call('candidate_preferences',{pool:v.pool==='true'});show('Votre préférence a été enregistrée.')}),h('a',{href:'/confidentialite'},'Politique de confidentialité'));
 const shell=navigation([['Vue d’ensemble',()=>overview],['Mon profil',()=>profile],['Mes CV',()=>docs],['Mes candidatures',()=>applications],['Notifications',()=>notices],['Confidentialité',()=>preferences]]);
 overview.append(btn('Compléter mon profil',()=>shell.querySelector('.portal-side').children[1].click()));
 main.append(p('Bonjour '+(c.first_name||'')+'.'),shell);
}
async function company(a){
 reset('Espace entreprise');logout.hidden=false;const d=(await call('company_home')).data,c=d.company,contact=d.contact||{};
 const overview=card('Votre activité',metrics(metric('Demandes enregistrées',d.requests.length),metric('En cours',d.requests.filter(x=>!['closed','won','lost'].includes(x.status)).length)),meta([c.name,c.city,c.sector]),h('a',{class:'pbtn secondary',href:'/contact?type=entreprise'},'Contacter Digitalio'));
 const details=card('Mon entreprise',p(a.email,'portal-muted'),d.owner?form([input('Raison sociale','name',c.name,'text',true),input('Secteur','sector',c.sector||''),input('Ville','city',c.city||'','text',false,100),input('Site web','website',c.website||'','url',false,500),input('Fonction','position',contact.position||''),input('Téléphone professionnel','phone',contact.phone||'','tel',false,30)],'Enregistrer les coordonnées',async v=>{await call('company_save',v);show('Coordonnées enregistrées.')}):meta([c.name,c.sector,c.city,c.website]));
 const count=input('Nombre de profils (facultatif)','headcount','','number');count.querySelector('input').min='1';count.querySelector('input').max='500';count.querySelector('input').step='1';
 const need=card('Transmettre un besoin',p('Indiquez le profil IT, les compétences et le calendrier. Nous reviendrons vers vous pour convenir des modalités.'),form([input('Intitulé du poste ou de la mission','title','','text',true),input('Technologies et compétences','skills','','text',false,1000),input('Ville','city','','text',false,100),select('Mode de travail','work_mode',[['','À préciser'],['Présentiel','Présentiel'],['Hybride','Hybride'],['Télétravail','Télétravail']]),count,input('Démarrage souhaité','target_start','','date'),area('Description du besoin','details','',true,5000)],'Envoyer mon besoin',async v=>{await call('company_request',v);await company(a);show('Votre demande a bien été enregistrée.');}));
 const requests=card('Mes demandes',list(d.requests,x=>h('article',{class:'portal-item'},h('h3',{text:x.title}),meta([x.ref,fmtDate(x.created_at)]),meta([x.city,x.work_mode,x.headcount?x.headcount+' profil(s)':'',x.skills,x.target_start?'Démarrage '+fmtDate(x.target_start):'']),p(x.details),h('span',{class:'portal-pill'},labels[x.status]||x.status)),'Aucune demande enregistrée.'));
 const notices=await notifications();
 const shell=navigation([['Vue d’ensemble',()=>overview],['Transmettre un besoin',()=>need],['Mes demandes',()=>requests],['Mon entreprise',()=>details],['Notifications',()=>notices]]);
 overview.append(btn('Transmettre un besoin',()=>shell.querySelector('.portal-side').children[1].click()));
 main.append(p(c.name,'portal-muted'),shell);
}
async function admin(a){
 reset('Administration Digitalio');logout.hidden=false;const d=(await call('admin_home')).data,roles=a.roles||[],superadmin=roles.includes('super_admin'),rh=superadmin||roles.includes('rh'),commercial=superadmin||roles.includes('commercial');
 const panels=[];
 if(superadmin)panels.push(['Ouverture des comptes',()=>card('Inscriptions publiques',p('Ouvrez ou suspendez les nouvelles inscriptions sans affecter les comptes existants. Cette action ne permet ni le dépôt de CV ni les activités réglementées.'),...[
  ['candidate_registration','Candidats et consultants',d.flags.real_collection&&d.flags.candidate_accounts],
  ['company_registration','Entreprises',d.flags.real_collection&&d.flags.company_accounts]
 ].map(([key,label,ready])=>{
  const status=p('','portal-muted'),control=btn('',async()=>{control.disabled=true;try{const enabled=!d.flags[key];await call('registration_setting',{key,enabled});d.flags[key]=enabled;update();show('État des inscriptions enregistré.')}catch(err){show(err.message,true);update()}},true);
  const update=()=>{status.textContent=d.flags[key]?'Inscriptions ouvertes':ready?'Inscriptions suspendues':'Préconditions non activées';control.textContent=d.flags[key]?'Suspendre les inscriptions':'Ouvrir les inscriptions';control.disabled=!ready&&!d.flags[key]};update();
  return h('article',{class:'portal-item'},h('h3',{text:label}),status,control);
 } ))]);
 panels.unshift(['Tableau de bord',()=>card('Activité',metrics(...Object.entries(d.counts).filter(([,v])=>v!==null).map(([k,v])=>metric({candidates:'Candidats et consultants',requests:'Besoins entreprises',jobs:'Offres actives'}[k],v))),p('Retrouvez les dossiers et les demandes dans les sections de gestion.','portal-muted'))]);
 if(rh)panels.push(['Candidats',()=>card('Candidats et consultants',p('100 dossiers récents maximum.','portal-muted'),filterPanel(d.candidates,['first_name','last_name','email','phone','profession','city','skills','search_summary'],['new','review','qualified','interview','hold','closed','archived'],x=>h('article',{class:'portal-item'},h('div',{class:'portal-item-head'},h('h3',{text:x.first_name+' '+x.last_name}),h('span',{class:'portal-pill'},labels[x.status]||x.status)),meta([x.email,x.phone,x.city,x.profession,x.contract_preference,x.experience_years!=null?x.experience_years+' an(s)':'',x.availability]),h('div',{class:'portal-skills'},(x.skills||[]).map(k=>h('span',{class:'portal-pill'},k))),p(x.search_summary||''),statusForm(x.id,x.status,['new','review','qualified','interview','hold','closed','archived'],'candidate_status',x)),'Aucun profil correspondant.',[['Ville','city',[...new Set(d.candidates.map(x=>x.city).filter(Boolean))].sort()],['Contrat','contract_preference',[...new Set(d.candidates.map(x=>x.contract_preference).filter(Boolean))].sort()]]))]);
 if(commercial)panels.push(['Besoins clients',()=>card('Demandes des entreprises',p('100 demandes récentes maximum.','portal-muted'),filterPanel(d.requests,['title','company','ref','details','skills','city','contact_name','contact_email'],['new','review','qualified','meeting','proposal','won','lost','closed'],x=>h('article',{class:'portal-item'},h('div',{class:'portal-item-head'},h('h3',{text:x.title}),h('span',{class:'portal-pill'},labels[x.status]||x.status)),meta([x.company,x.ref,fmtDate(x.created_at)]),meta([x.contact_name,x.contact_email,x.contact_phone]),meta([x.city,x.work_mode,x.headcount?x.headcount+' profil(s)':'',x.skills,x.target_start?'Démarrage '+fmtDate(x.target_start):'']),p(x.details),statusForm(x.id,x.status,['new','review','qualified','meeting','proposal','won','lost','closed'],'request_status',x)),'Aucune demande correspondante.',[['Ville','city',[...new Set(d.requests.map(x=>x.city).filter(Boolean))].sort()]]))]);
 if(superadmin)panels.push(['Utilisateurs',()=>h('div',{class:'portal-grid wide'},card('Autoriser un collaborateur',p('Après autorisation, le collaborateur se connecte avec cette adresse et configure son authentificateur.'),form([input('E-mail','email','','email',true,254),select('Rôle','role',[['rh','RH'],['commercial','Commercial'],['editor','Éditeur']])],'Autoriser',async v=>{await call('invite_staff',v);await admin(a);show('Adresse autorisée. Le collaborateur peut demander son lien de connexion.')})),card('Autorisations',list(d.invites,x=>h('article',{class:'portal-item'},p(x.email+' · '+x.role_name),p(x.revoked?'Révoquée':x.accepted?'Acceptée':'En attente'),!x.revoked&&!x.accepted&&x.role_name!=='super_admin'?btn('Révoquer',async()=>{try{await call('revoke_invite',{email:x.email});await admin(a)}catch(err){show(err.message,true)}},true):null),'Aucune autorisation.')),card('Comptes',list(d.users,x=>h('article',{class:'portal-item'},p(x.email+' · '+x.portal_kind),p(x.disabled?'Désactivé':'Actif'),!x.disabled&&x.email!==a.email?btn('Désactiver',async()=>{if(!confirm('Désactiver cet accès ?'))return;try{await call('disable_user',{id:x.id});await admin(a)}catch(err){show(err.message,true)}},true):null),'Aucun compte.')),card('État des services',...Object.entries(d.flags).map(([k,v])=>p(k+' : '+(v?'Ouvert':'Fermé')))) )]);
 if(superadmin)panels.push(['Journal d’activité',()=>card('Dernières actions',list(d.activity||[],x=>h('article',{class:'portal-item'},h('h3',{text:({registered:'Compte créé',profile_updated:'Profil candidat modifié',company_updated:'Entreprise modifiée',request_created:'Demande créée',status_updated:'Statut modifié',account_disabled:'Accès désactivé',invitation_created:'Autorisation créée',invitation_accepted:'Autorisation acceptée'}[x.action]||x.action)}),meta([x.actor,x.entity_type,fmtDate(x.created_at)])),'Aucune action enregistrée.'))]);
 const notif=await notifications();panels.push(['Notifications',()=>notif]);
 main.append(p('Connecté : '+a.email),navigation(panels));
}
async function start(){
 try{
  const url=new URL(location.href),code=url.searchParams.get('code');
  if(code&&space==='login'){history.replaceState(null,'','/connexion');try{await call('exchange',{code})}catch{await login();show('Le lien de connexion a expiré ou a été ouvert dans un autre navigateur. Demandez un nouveau lien.',true);return}}
  const a=(await call('access')).data;
  if(!a.kind)return onboard(a);
  if(a.kind==='staff'&&a.mfa)return mfa();
  if(!routes[a.kind])return login();
  if((a.kind==='staff'&&!a.admin_enabled)||(a.kind==='company'&&!a.company_enabled)||(['candidate','consultant'].includes(a.kind)&&!a.candidate_enabled)){reset('Accès temporairement fermé');main.append(card('Votre compte',p('Cet espace est momentanément fermé.'),h('a',{class:'pbtn',href:'/contact'},'Nous contacter')));return}
  if(space==='login'){location.replace(routes[a.kind]);return}
  if(space==='admin'&&a.kind==='staff')return admin(a);
  if(space==='company'&&a.kind==='company')return company(a);
  if(space===a.kind&&['candidate','consultant'].includes(space))return candidate(a);
  location.replace('/connexion')
 }catch(err){if(err.status===401){if(space!=='login')return location.replace('/connexion');login()}else{reset('Accès à votre espace');show(err.message,true);main.append(btn('Réessayer',()=>location.assign('/connexion'),true),h('a',{href:'/contact',class:'pbtn secondary'},'Nous contacter'))}}
}
logout.addEventListener('click',async()=>{try{await call('logout');location.replace('/connexion')}catch(err){show(err.message,true)}});
start();



