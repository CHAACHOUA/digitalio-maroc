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
function login(){
 reset('Votre espace Digitalio');logout.hidden=true;
 const emailForm=form([input('Adresse e-mail','email','','email',true,254)],'Recevoir un lien de connexion',async v=>{await call('start',v);show('Consultez votre messagerie et ouvrez le lien reçu dans ce navigateur. Si aucun e-mail n’arrive, vérifiez vos indésirables.');});
 const passwordForm=form([input('Adresse e-mail','email','','email',true,254),input('Mot de passe','password','','password',true,256)],'Se connecter',async v=>{await call('password',v);await start()});
 main.append(h('div',{class:'portal-login'},card('Connexion par e-mail',p('Candidats, consultants et entreprises : utilisez votre adresse personnelle ou professionnelle pour ouvrir votre espace.'),emailForm,h('details',{},h('summary',{},'J’ai déjà un mot de passe'),passwordForm),p('Les collaborateurs Digitalio utilisent leur adresse autorisée.','portal-muted'))));
}
async function onboard(a){
 reset('Créer votre espace');logout.hidden=false;
 if(!a.collection_enabled){main.append(card('Ouverture des comptes',p('La création de comptes n’est pas encore ouverte. Vous pouvez nous transmettre votre besoin depuis la page Contact.'),h('a',{class:'pbtn',href:'/contact'},'Nous contacter')));return}
 const kinds=[];if(a.candidate_enabled)kinds.push(['candidate','Candidat'],['consultant','Consultant']);if(a.company_enabled)kinds.push(['company','Entreprise']);
 if(!kinds.length){main.append(card('Accès sur invitation',p('Votre compte n’a pas encore accès à un espace. Contactez Digitalio.')));return}
 const choice=select('Type d’espace','kind',kinds),company=input('Nom de l’entreprise','company',''),companyField=company.querySelector('input');company.hidden=kinds[0][0]!=='company';companyField.required=!company.hidden;
 choice.querySelector('select').addEventListener('change',e=>{company.hidden=e.target.value!=='company';companyField.required=!company.hidden});
 main.append(h('div',{class:'portal-login'},card('Vos coordonnées',p(a.email,'portal-muted'),form([choice,input('Prénom','first_name','','text',true,80),input('Nom','last_name','','text',true,80),company,h('label',{class:'check'},h('input',{type:'checkbox',name:'consent',value:'true',required:true}),h('span',{},'J’ai lu la ',h('a',{href:'/confidentialite',target:'_blank',rel:'noopener'},'politique de confidentialité'),' et je demande la création de mon espace.'))],'Créer mon espace',async v=>{await call('register',v);await start()}))));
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
function statusForm(id,value,options,action){return form([select('Statut','status',options.map(x=>[x,labels[x]||x]),value)],'Enregistrer',async v=>{await call(action,{id,status:v.status});show('Statut enregistré.')})}
async function candidate(a){
 reset(a.kind==='consultant'?'Espace consultant':'Espace candidat');logout.hidden=false;
 const d=(await call('candidate_home')).data,c=d.profile||{};
 const fields=[input('Métier recherché','profession',c.profession||''),input('Ville','city',c.city||'','text',false,100),input('Téléphone','phone',c.phone||'','tel',false,30),input('Disponibilité','availability',c.availability||'','text',false,120),select('Contrat souhaité','contract_preference',[['','À préciser'],...['CDI','CDD','Indépendant','Portage salarial','Mission IT','Stage'].map(x=>[x,x])],c.contract_preference||''),area('Compétences, expérience et recherche','search_summary',c.search_summary||'')];
 const profile=card('Mon profil',p((c.first_name||'')+' '+(c.last_name||'')+' · '+a.email),form(fields,'Enregistrer mon profil',async v=>{await call('candidate_save',v);show('Votre profil a été enregistré.')})); 
 const docs=card('Mes CV',list(d.documents,x=>h('article',{class:'portal-item'},h('h3',{text:x.original_name}),p(labels[x.scan_status]||x.scan_status)),'Aucun CV déposé.'),p('Le dépôt de fichiers sera ouvert après activation du contrôle antivirus. Vous pouvez déjà renseigner vos compétences et votre recherche.','portal-muted'));
 if(a.cv_enabled){docs.lastChild.remove();const cvform=h('form',{},h('label',{},'CV PDF ou DOCX (3 Mo maximum)',h('input',{type:'file',name:'cv',accept:'.pdf,.docx',required:true})),h('button',{type:'submit',class:'pbtn',text:'Déposer mon CV'}));cvform.addEventListener('submit',async e=>{e.preventDefault();const button=cvform.querySelector('button');button.disabled=true;try{const file=cvform.querySelector('input').files[0];if(!file||file.size>3145728)throw Error('CV de 3 Mo maximum.');const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));const r=await fetch('/api/cv',{method:'POST',headers:{'Content-Type':'application/json','X-Digitalio':'portal'},body:JSON.stringify({name:file.name,data:btoa(binary)})});const result=await r.json();if(!r.ok||!result.ok)throw Error(result.error||'Dépôt impossible.');await candidate(a);show('CV reçu, en attente du contrôle de sécurité.')}catch(err){show(err.message,true)}finally{button.disabled=false}});docs.append(cvform)}
 const applications=card('Mes candidatures',list(d.applications,x=>h('article',{class:'portal-item'},h('h3',{text:x.title||'Candidature spontanée'}),p(labels[x.status]||x.status)),'Aucune candidature à ce jour.'),h('a',{class:'pbtn secondary',href:'/offres-emploi'},'Consulter les offres'));
 main.append(p('Bonjour '+(c.first_name||'')+'. Retrouvez votre profil, vos démarches et vos notifications.'),h('div',{class:'portal-grid'},profile,docs,applications,await notifications()));
}
async function company(a){
 reset('Espace entreprise');logout.hidden=false;const d=(await call('company_home')).data;
 main.append(p(d.company.name,'portal-muted'),h('div',{class:'portal-grid'},card('Transmettre un besoin',p('Précisez le métier, les compétences, les modalités et le calendrier souhaités. Cette demande ne constitue pas un engagement.'),form([input('Intitulé','title','','text',true),area('Description du besoin','details','',true,5000)],'Envoyer mon besoin',async v=>{await call('company_request',v);await company(a);show('Votre demande a bien été enregistrée.')})),card('Mes demandes',list(d.requests,x=>h('article',{class:'portal-item'},h('h3',{text:x.title}),p(x.ref,'portal-muted'),p(x.details),h('span',{class:'portal-pill'},labels[x.status]||x.status)),'Aucune demande enregistrée.')),await notifications()));
}
async function admin(a){
 reset('Administration Digitalio');logout.hidden=false;const d=(await call('admin_home')).data,roles=a.roles||[],superadmin=roles.includes('super_admin'),rh=superadmin||roles.includes('rh'),commercial=superadmin||roles.includes('commercial');
 const tabs=h('div',{class:'portal-tabs',role:'group','aria-label':'Sections de gestion'}),body=h('div',{class:'portal-grid'});const panels=[];
 panels.push(['Tableau de bord',()=>h('div',{class:'portal-grid wide'},Object.entries(d.counts).filter(([,v])=>v!==null).map(([k,v])=>card({candidates:'Candidats et consultants',requests:'Besoins entreprises',jobs:'Offres actives'}[k],h('div',{class:'portal-number',text:v}))))]);
 if(rh)panels.push(['Candidats',()=>card('Candidats et consultants',list(d.candidates,x=>h('article',{class:'portal-item'},h('h3',{text:x.first_name+' '+x.last_name}),p([x.email,x.phone,x.city,x.profession,x.contract_preference].filter(Boolean).join(' · ')),p(x.search_summary||''),statusForm(x.id,x.status,['new','review','qualified','interview','hold','closed','archived'],'candidate_status')),'Aucun profil enregistré.'))]);
 if(commercial)panels.push(['Besoins clients',()=>card('Pipeline commercial',list(d.requests,x=>h('article',{class:'portal-item'},h('h3',{text:x.title}),p(x.company+' · '+x.ref,'portal-muted'),p(x.details),statusForm(x.id,x.status,['new','review','qualified','meeting','proposal','won','lost','closed'],'request_status')),'Aucune demande enregistrée.'))]);
 if(superadmin)panels.push(['Utilisateurs',()=>h('div',{class:'portal-grid wide'},card('Autoriser un collaborateur',p('Après autorisation, le collaborateur se connecte avec cette adresse et configure son authentificateur.'),form([input('E-mail','email','','email',true,254),select('Rôle','role',[['rh','RH'],['commercial','Commercial'],['editor','Éditeur']])],'Autoriser',async v=>{await call('invite_staff',v);await admin(a);show('Adresse autorisée. Le collaborateur peut demander son lien de connexion.')})),card('Autorisations',list(d.invites,x=>h('article',{class:'portal-item'},p(x.email+' · '+x.role_name),p(x.revoked?'Révoquée':x.accepted?'Acceptée':'En attente'),!x.revoked&&!x.accepted&&x.role_name!=='super_admin'?btn('Révoquer',async()=>{try{await call('revoke_invite',{email:x.email});await admin(a)}catch(err){show(err.message,true)}},true):null),'Aucune autorisation.')),card('Comptes',list(d.users,x=>h('article',{class:'portal-item'},p(x.email+' · '+x.portal_kind),p(x.disabled?'Désactivé':'Actif'),!x.disabled&&x.email!==a.email?btn('Désactiver',async()=>{if(!confirm('Désactiver cet accès ?'))return;try{await call('disable_user',{id:x.id});await admin(a)}catch(err){show(err.message,true)}},true):null),'Aucun compte.')),card('État des services',...Object.entries(d.flags).map(([k,v])=>p(k+' : '+(v?'Ouvert':'Fermé')))) )]);
 const notif=await notifications();panels.push(['Notifications',()=>notif]);
 for(const [index,[name,view]] of panels.entries()){const b=h('button',{type:'button','aria-pressed':index===0,text:name,onclick:()=>{for(const t of tabs.children)t.setAttribute('aria-pressed',String(t===b));body.replaceChildren(view())}});tabs.append(b)}
 body.append(panels[0][1]());main.append(p('Connecté : '+a.email),tabs,body);
}
async function start(){
 try{
  const url=new URL(location.href),code=url.searchParams.get('code');
  if(code&&space==='login'){history.replaceState(null,'','/connexion');await call('exchange',{code})}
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



