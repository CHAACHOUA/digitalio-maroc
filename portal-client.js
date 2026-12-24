'use strict';
const main=document.getElementById('portal'),logout=document.getElementById('logout'),space=document.body.dataset.space;
const routes={candidate:'/espace-candidat',consultant:'/espace-candidat',company:'/espace-entreprise',staff:'/admin'};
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
function form(fields,submit,handler){const f=h('form',{},fields,h('button',{type:'submit',class:'pbtn',text:submit}));f.addEventListener('submit',async e=>{e.preventDefault();const button=f.querySelector('button[type=submit]');f.querySelector('.form-error')?.remove();button.disabled=true;const values=Object.fromEntries(new FormData(f));try{await handler(values,f)}catch(err){show(err.message,true);f.append(h('p',{class:'portal-status error form-error',role:'alert',text:err.message}))}finally{button.disabled=false}});return f}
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
function filterPanel(rows,searchFields,statuses,render,empty,extra=[],statusLabels=labels){
 const search=h('input',{type:'search',placeholder:'Rechercher…','aria-label':'Rechercher',maxlength:150}),status=select('Statut','filter',[['','Tous'],...statuses.map(x=>[x,statusLabels[x]||x])]);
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
const loginPaths={candidate:'/connexion?espace=candidat',company:'/connexion?espace=entreprise',staff:'/connexion?espace=admin'};
const chosen=new URL(location.href).searchParams.get('espace');
let preferred=chosen==='entreprise'?'company':chosen==='admin'?'staff':chosen==='candidat'||chosen==='consultant'?'candidate':'';
try{if(preferred)sessionStorage.setItem('digitalio-space',preferred);else preferred=sessionStorage.getItem('digitalio-space')||''}catch{}
if(!loginPaths[preferred])preferred='candidate';
function remember(kind){preferred=kind;try{sessionStorage.setItem('digitalio-space',kind)}catch{}}
const pwField=(label,name)=>h('label',{},label,h('input',{name,type:'password',required:true,minlength:12,maxlength:72,autocomplete:'new-password'}));
const pwValid=(v)=>{if(v.password!==v.confirmation)throw Error('Les mots de passe ne correspondent pas.');if(Array.from(v.password).length<12||new TextEncoder().encode(v.password).length>72)throw Error('Choisissez un mot de passe de 12 caractères minimum et de 72 octets maximum.')};
const loginLink=(kind,text)=>h('a',{href:loginPaths[kind]},text);
function switchLinks(){return h('div',{class:'portal-login-links'},preferred==='candidate'?loginLink('company','Connexion entreprise'):loginLink('candidate','Connexion candidat'))}
function login(){
 const label=preferred==='company'?'entreprise':preferred==='staff'?'administration':'candidat';
 reset(preferred==='staff'?'Connexion administration':'Connexion '+label);logout.hidden=true;
 const passwordForm=form([input('Adresse e-mail','email','','email',true,254),input('Mot de passe','password','','password',true,256)],'Se connecter',async v=>{await call('password',v);await start()});
 const panel=h('section',{class:'portal-card','aria-label':'Connexion'},passwordForm,h('div',{class:'portal-login-links'},btn('Mot de passe oublié ?',()=>recover(),true)));
 if(preferred==='staff'){
  panel.append(form([input('Adresse e-mail','email','','email',true,254)],'Recevoir un lien de connexion',async v=>{await call('start',{...v,kind:'staff'});show('Consultez votre messagerie et ouvrez le lien reçu dans ce navigateur.');}));
 }else{
  panel.append(h('div',{class:'portal-register-link'},p('Vous n’avez pas de compte ?'),btn('Créer un compte',()=>signup(),true)));
 }
 main.append(h('div',{class:'portal-login'},panel,switchLinks()));
}
function signup(){
 if(preferred==='staff')return login();
 reset(preferred==='company'?'Créer un compte entreprise':'Créer un compte candidat');logout.hidden=true;
 const f=form([input('Adresse e-mail','email','','email',true,254),pwField('Mot de passe','password'),pwField('Confirmer le mot de passe','confirmation'),p('12 caractères minimum.','portal-muted')],'Créer mon compte',async(v,f)=>{
  pwValid(v);await call('signup',{kind:preferred,email:v.email,password:v.password});f.reset();
  reset('Confirmez votre adresse e-mail');
  main.append(h('div',{class:'portal-login'},card('Vérifiez votre messagerie',p('Ouvrez le lien de confirmation reçu dans ce navigateur. Une fois votre adresse confirmée, vous pourrez compléter votre profil.'),loginLink(preferred,'Retour à la connexion'))));
 });
 main.append(h('div',{class:'portal-login'},card('Vos identifiants',f,loginLink(preferred,'J’ai déjà un compte')),switchLinks()));
}
function recover(){
 reset('Mot de passe oublié');logout.hidden=true;
 const f=form([input('Adresse e-mail','email','','email',true,254)],'Envoyer le lien',async(v,f)=>{await call('recover',{email:v.email,kind:preferred});f.reset();show('Si un compte est associé à cette adresse, vous recevrez un lien de réinitialisation. Ouvrez-le dans ce navigateur.');});
 main.append(h('div',{class:'portal-login'},card('Réinitialiser mon mot de passe',f,loginLink(preferred,'Retour à la connexion'))));
}
function resetPassword(){
 reset('Nouveau mot de passe');logout.hidden=true;
 main.append(h('div',{class:'portal-login'},card('Choisir un nouveau mot de passe',form([pwField('Nouveau mot de passe','password'),pwField('Confirmer le mot de passe','confirmation'),p('12 caractères minimum.','portal-muted')],'Enregistrer mon mot de passe',async v=>{pwValid(v);await call('reset_password',{password:v.password});login();show('Votre mot de passe a été enregistré. Connectez-vous.');}))));
}
async function onboard(a){
 reset('Créer votre espace');logout.hidden=false;
 if(!a.collection_enabled){main.append(card('Ouverture des comptes',p('La création de comptes n’est pas encore ouverte. Vous pouvez nous transmettre votre besoin depuis la page Contact.'),h('a',{class:'pbtn',href:'/contact'},'Nous contacter')));return}
 const kinds=[];if(a.candidate_registration)kinds.push(['candidate','Candidat / Consultant']);if(a.company_registration)kinds.push(['company','Entreprise']);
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
const stages=['new','review','shortlisted','interview','technical','qualified','hold','closed','rejected','archived'];
Object.assign(labels,{shortlisted:'Présélection',technical:'Entretien technique',rejected:'Non retenue',draft:'Brouillon',published:'Publiée',suspended:'Suspendue',filled:'Pourvue',expired:'Expirée'});
const jobLabels={draft:'Brouillon',pending:'À valider',published:'Publiée',suspended:'Suspendue',filled:'Pourvue',expired:'Expirée',archived:'Archivée'};
let offerIntent='';
try{const offer=new URL(location.href).searchParams.get('offre');if(offer&&/^[a-z0-9-]{1,120}$/.test(offer))sessionStorage.setItem('digitalio-offer',offer);offerIntent=sessionStorage.getItem('digitalio-offer')||''}catch{}
function clearOffer(){offerIntent='';try{sessionStorage.removeItem('digitalio-offer')}catch{}}
function jobFields(j={}){
 const choices=(xs)=>xs.map(x=>[x,x]);
 const date=input('Dernier jour de publication','expires',j.expires||new Date(Date.now()+30*86400000).toISOString().slice(0,10),'date',true);
 date.querySelector('input').min=new Date().toISOString().slice(0,10);
 return [input('Intitulé du poste','title',j.title||'','text',true),
 input('Domaine IT','field',j.field||'','text',true,100),
 input('Ville','city',j.city||'','text',true,100),
 select('Contrat','contract',choices(['CDI','CDD','Stage','Indépendant','Mission IT','Portage salarial']),j.contract),
 select('Mode de travail','mode',choices(['Présentiel','Hybride','Télétravail']),j.mode),
 input('Expérience','experience',j.experience||'','text',true),
 input('Technologies','tech',j.tech||'','text',false,500),
 area('Description du poste','description',j.description||'',true,4000),
 area('Missions','missions',j.missions||'',true,4000),
 area('Compétences requises','skills',j.skills||'',true,3000),
 area('Formation (facultatif)','training',j.training||'',false,1000),
 input('Rémunération publiable (facultatif)','salary',j.salary||''),date];
}
function jobManagement(initial){
 let rows=initial.jobs;
 const body=h('div',{}),refresh=async()=>{Object.assign(initial,(await call('ats_home')).data);rows=initial.jobs;draw()};
 function draw(){
  const create=h('details',{class:'portal-details'},h('summary',{},'Créer une offre interne'),form(jobFields(),'Enregistrer le brouillon',async v=>{await call('job_save',v);await refresh();show('Brouillon enregistré.')} ));
  body.replaceChildren(create,filterPanel(rows,['title','ref','city','field','tech','contract','company'],Object.keys(jobLabels),j=>{
   const edit=h('details',{class:'portal-details'},h('summary',{},'Modifier l’offre'),form(jobFields(j),'Enregistrer en brouillon',async v=>{await call('job_save',{...v,id:j.id});await refresh();show('Offre enregistrée en brouillon. Une nouvelle validation est nécessaire.')} ));
   const options=Object.entries(jobLabels).filter(([k])=>k!=='expired');
   return h('article',{class:'portal-item'},h('div',{class:'portal-item-head'},h('h3',{text:j.title}),h('span',{class:'portal-pill'},jobLabels[j.status]||j.status)),meta([j.ref,j.company,j.city,j.contract,j.mode,j.applications+' candidature(s)','Échéance '+fmtDate(j.expires)]),p(j.description),edit,form([select('Statut de publication','status',options,j.status==='expired'?'draft':j.status)],'Appliquer',async v=>{
    if(v.status==='published'&&!confirm('Confirmez-vous que cette offre réelle est validée et autorisée à la publication ?'))return;
    await call('job_status',{id:j.id,status:v.status,confirmed:v.status==='published'});await refresh();show('Statut de l’offre enregistré.');
   }),j.status==='published'?h('a',{href:'/offres-emploi/'+j.slug,target:'_blank',rel:'noopener'},'Voir l’offre publique'):null);
  },'Aucune offre enregistrée.',[],jobLabels));
 }
 draw();return card('Offres d’emploi',body);
}
function notesPanel(id){
 const body=h('div',{}),details=h('details',{class:'portal-details'},h('summary',{},'Notes RH'),body);
 const display=rows=>body.replaceChildren(list(rows,n=>h('article',{class:'portal-item'},p(n.body),meta([n.author,fmtDate(n.created_at)])),'Aucune note.'),form([area('Ajouter une note interne','body','',true)],'Enregistrer la note',async(v)=>{const r=await call('candidate_note',{id,body:v.body});display(r.data);show('Note enregistrée.');}));
 details.addEventListener('toggle',async()=>{if(!details.open||body.childNodes.length)return;try{display((await call('candidate_notes',{id})).data)}catch(err){show(err.message,true)}});
 return details;
}
function applicationManagement(initial){
 let rows=initial.applications,kanban=false;
 const body=h('div',{}),search=h('input',{type:'search',placeholder:'Nom, métier, technologie…','aria-label':'Rechercher une candidature'}),filters=select('Offre','job',[['','Toutes'],...Array.from(new Set(rows.map(x=>x.title))).sort().map(x=>[x,x])]),city=select('Ville','city',[['','Toutes'],...Array.from(new Set(rows.map(x=>x.city).filter(Boolean))).sort().map(x=>[x,x])]),stage=select('Statut','stage',[['','Tous'],...stages.map(x=>[x,labels[x]])]),count=p('','portal-muted');
 const mode=btn('Vue Kanban',()=>{kanban=!kanban;mode.textContent=kanban?'Vue liste':'Vue Kanban';draw()},true);
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const change=async(id,status)=>{const item=rows.find(x=>x.id===id);if(!item||!stages.includes(status)||item.status===status)return;await call('application_status',{id,status});item.status=status;draw();show('Statut de candidature enregistré.')};
 function item(x,compact=false){
  const a=h('article',{class:'portal-item'+(compact?' kanban-card':'')},h('div',{class:'portal-item-head'},h('h3',{text:x.first_name+' '+x.last_name}),h('span',{class:'portal-pill'},labels[x.status]||x.status)),p(x.title),meta([x.profession,x.city,x.contract_preference,fmtDate(x.created_at)]),compact?null:meta([x.email,x.phone,x.availability]),compact?null:h('div',{class:'portal-skills'},(x.skills||[]).map(k=>h('span',{class:'portal-pill'},k))),compact?null:p(x.message||''),compact?null:meta([x.cv_name,x.cv_status?labels[x.cv_status]||x.cv_status:'']),form([select('Déplacer vers','status',stages.map(s=>[s,labels[s]]),x.status)],'Enregistrer',async v=>change(x.id,v.status)),compact?null:notesPanel(x.candidate_id));
  if(compact){a.draggable=true;a.addEventListener('dragstart',e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',x.id);a.classList.add('dragging')});a.addEventListener('dragend',()=>a.classList.remove('dragging'))}
  return a;
 }
 function draw(){
  const q=norm(search.value).trim().split(/\s+/).filter(Boolean);
  const hits=rows.filter(x=>q.every(w=>norm([x.first_name,x.last_name,x.email,x.profession,x.title,x.skills].flat().join(' ')).includes(w))&&(!filters.querySelector('select').value||x.title===filters.querySelector('select').value)&&(!city.querySelector('select').value||x.city===city.querySelector('select').value)&&(!stage.querySelector('select').value||x.status===stage.querySelector('select').value));
  count.textContent=hits.length+' candidature(s) affichée(s)';
  if(!kanban){body.replaceChildren(list(hits,x=>item(x),'Aucune candidature correspondante.'));return}
  body.replaceChildren(h('div',{class:'kanban-board',tabindex:'0','aria-label':'Kanban des candidatures'},stages.map(s=>{
   const matching=hits.filter(x=>x.status===s),col=h('section',{class:'kanban-column'},h('h3',{},labels[s]+' · '+matching.length),matching.map(x=>item(x,true)));
   col.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';col.classList.add('drop-target')});
   col.addEventListener('dragleave',e=>{if(!col.contains(e.relatedTarget))col.classList.remove('drop-target')});
   col.addEventListener('drop',async e=>{e.preventDefault();col.classList.remove('drop-target');try{await change(e.dataTransfer.getData('text/plain'),s)}catch(err){show(err.message,true)}});
   return col;
  })));
 }
 search.addEventListener('input',draw);for(const el of [filters,city,stage])el.addEventListener('change',draw);draw();
 return card('Candidatures',h('div',{class:'portal-actions'},mode),h('div',{class:'portal-filters'},h('label',{},'Recherche',search),filters,city,stage),count,body);
}
function cvLibrary(ats){
 const rows=ats.documents.map(x=>({...x,status:x.scan_status}));
 return card('CVthèque',filterPanel(rows,['first_name','last_name','profession','city','original_name'],['pending','clean','rejected'],x=>h('article',{class:'portal-item'},h('div',{class:'portal-item-head'},h('h3',{text:x.first_name+' '+x.last_name}),h('span',{class:'portal-pill'},labels[x.scan_status]||x.scan_status)),meta([x.original_name,x.profession,x.city,Math.round((x.byte_size||0)/1024)+' Ko',fmtDate(x.created_at)])),'Aucun CV disponible.'));
}
const dossierDomains=['Data et intelligence artificielle','Développement logiciel','Infrastructure et cybersécurité','Gestion de projet et produit','Marketing et communication','Design et création','Autre'];
const dossierAvailability=['Immédiate','Sous 1 mois','Sous 2 mois','À convenir'];
const dossierStatuses={draft:'Enregistré en privé',pending:'En attente de relecture',published:'Validé',withdrawn:'Retiré du catalogue'};
const dossierRef=ref=>'DM-'+ref.slice(0,8).toUpperCase();
const dossierSelect=(label,name,options,value)=>select(label,name,[['','Sélectionner'],...options.map(x=>[x,x])],value);
function dossierFields(data={}){
 const years=input('Années d’expérience','experience',data.experience||'','number',true,2);
 Object.assign(years.querySelector('input'),{min:'0',max:'60',step:'1'});
 const domain=dossierSelect('Domaine','domain',dossierDomains,data.domain);
 const availability=dossierSelect('Délai de disponibilité','availability',dossierAvailability,data.availability);
 domain.querySelector('select').required=true;
 availability.querySelector('select').required=true;
 return [
  h('div',{class:'dossier-form-grid'},input('Intitulé du profil','title',data.title||'','text',true,100),domain,years,availability),
  area('Synthèse professionnelle','summary',data.summary||'',true,700),
  area('Compétences clés (une par ligne)','skills',data.skills||'',true,600),
  area('Outils et technologies','tools',data.tools||'',false,500),
  area('Missions représentatives','missions',data.missions||'',true,1600),
  area('Formation et certifications','education',data.education||'',false,600),
  area('Langues et niveaux','languages',data.languages||'',false,300)
 ];
}
const dossierCheckbox=(label,name,checked=false,required=false)=>h('label',{class:'check'},
 h('input',{type:'checkbox',name,value:'true',checked,required}),h('span',{text:label}));
function dossierDocument(ref,data,back){
 const paragraphs=[
  ['Synthèse professionnelle',data.summary],['Compétences clés',data.skills],
  ['Outils et technologies',data.tools],['Missions représentatives',data.missions],
  ['Formation et certifications',data.education],['Langues',data.languages]
 ];
 return h('div',{},
  h('div',{class:'portal-actions dossier-toolbar'},btn('Retour',back,true),btn('Imprimer / Enregistrer en PDF',()=>window.print(),true)),
  h('article',{class:'portal-card dossier-document'},
   h('header',{class:'dossier-cover'},p('Digitalio Maroc · Dossier de compétences · '+dossierRef(ref)),h('h2',{text:data.title}),p(data.domain)),
   h('dl',{class:'dossier-facts'},
    h('div',{},h('dt',{text:'Expérience'}),h('dd',{text:data.experience+(Number(data.experience)===1?' an':' ans')})),
    h('div',{},h('dt',{text:'Délai de disponibilité'}),h('dd',{text:data.availability}))),
   paragraphs.filter(([,value])=>value).map(([label,value])=>h('section',{class:'dossier-section'},
    h('h3',{text:label}),label==='Compétences clés'?
     h('ul',{},value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>h('li',{text:x}))):p(value)))));
}
function dossierLoad(panel,task){
 panel.replaceChildren(h('p',{class:'portal-muted',role:'status',text:'Chargement du dossier…'}));
 return task().catch(err=>{
  panel.replaceChildren(h('p',{class:'portal-status error',role:'alert',text:err.message}),btn('Réessayer',()=>dossierLoad(panel,task),true));
 });
}
function candidateDossier(a,profile,openCv){
 const panel=h('div');
 const load=()=>dossierLoad(panel,async()=>{
  const {data:d}=await call('dossier_candidate_home');
  const initial={
   title:profile.profession||'',
   experience:Number.isInteger(Number(profile.experience_years))&&profile.experience_years!=null?String(Number(profile.experience_years)):'',
  };
  const editor=a.collection_enabled?form([
   ...dossierFields(d?.submission||initial),
   dossierCheckbox('Je suis disponible et j’autorise Digitalio à présenter mon dossier anonymisé aux entreprises validées après relecture.','sharing_allowed',d?.sharing_allowed)
  ],'Enregistrer mon dossier',async v=>{
   const {sharing_allowed,...content}=v;
   await call('dossier_candidate_save',{revision:d?.revision??0,sharing_allowed:sharing_allowed==='true',content});
   await load();
   show(sharing_allowed?'Dossier transmis aux RH pour relecture.':'Dossier enregistré dans votre espace privé.');
  }):p('La modification du dossier est momentanément indisponible.','portal-muted');
  const actions=h('div',{class:'portal-actions'},btn('Mes CV',openCv,true));
  if(d){
   actions.prepend(btn('Voir mon dossier',()=>panel.replaceChildren(dossierDocument(d.ref,d.published_content||d.submission,load)),true));
   if(d.sharing_allowed)actions.append(btn('Retirer du catalogue',async e=>{
    const control=e.currentTarget;
    control.disabled=true;
    try{await call('dossier_candidate_withdraw',{revision:d.revision});await load();show('Le partage du dossier a été désactivé.')}
    catch(err){show(err.message,true)}finally{control.disabled=false}
   },true));
  }
  panel.replaceChildren(card('Mon dossier de compétences',
   p('Décrivez vos compétences et vos missions. Utilisez des secteurs d’activité à la place des noms de clients ou d’employeurs. Évitez les noms, coordonnées et liens personnels.','portal-muted'),
   d?h('span',{class:'portal-pill',text:dossierStatuses[d.status]}):null,actions,editor));
 });
 load();
 return panel;
}
const dossierPageSize=30;
function dossierPager(rows,offset,navigate){
 if(!offset&&rows.length<=dossierPageSize)return null;
 return h('div',{class:'portal-actions'},
  offset?btn('Précédent',()=>navigate(Math.max(0,offset-dossierPageSize)),true):null,
  rows.length>dossierPageSize?btn('Suivant',()=>navigate(offset+dossierPageSize),true):null);
}
function companyDossiers(approved,collection){
 if(!approved)return card('Dossiers de compétences',p('Digitalio doit valider votre compte pour ouvrir le catalogue.','portal-muted'));
 if(!collection)return card('Dossiers de compétences',p('Le catalogue est momentanément indisponible.','portal-muted'));
 const panel=h('div');
 const load=(query='',offset=0)=>dossierLoad(panel,async()=>{
  const {data:rows}=await call('dossier_catalogue',{query,offset});
  const search=form([input('Rechercher par métier ou compétence','query',query,'search',false,100)],'Rechercher',async v=>{await load(v.query.trim())});
  const open=ref=>dossierLoad(panel,async()=>{
   const {data:d}=await call('dossier_company_view',{ref});
   panel.replaceChildren(dossierDocument(d.ref,d.content,()=>load(query,offset)));
  });
  panel.replaceChildren(card('Dossiers de compétences',
   p('Consultez les dossiers anonymisés des profils disponibles.','portal-muted'),
   search,list(rows.slice(0,dossierPageSize),x=>h('article',{class:'portal-item'},
    h('div',{class:'portal-item-head'},h('h3',{text:x.title}),h('span',{class:'portal-pill',text:dossierRef(x.ref)})),
    meta([x.domain,x.availability]),btn('Consulter le dossier',()=>open(x.ref),true)),
    query?'Aucun dossier ne correspond à cette recherche.':'Aucun dossier disponible pour le moment.'),
   dossierPager(rows,offset,next=>load(query,next))));
 });
 load();
 return panel;
}
function adminDossiers(){
 const panel=h('div');
 const load=(offset=0)=>dossierLoad(panel,async()=>{
  const {data:rows}=await call('dossier_admin_list',{offset});
  const open=ref=>dossierLoad(panel,async()=>{
   const {data:d}=await call('dossier_admin_view',{ref});
   const editable=d.published_content||d.submission;
   const editor=d.sharing_allowed?form([
    ...dossierFields(editable),
    dossierCheckbox('J’ai vérifié que le dossier ne permet pas d’identifier la personne.','reviewed',false,true)
   ],'Valider et publier le dossier',async v=>{
    const {reviewed,...content}=v;
    await call('dossier_admin_publish',{ref,revision:d.revision,reviewed:reviewed==='true',content});
    await open(ref);show('Le dossier a été validé.');
   }):p('Le candidat n’a pas autorisé le partage de ce dossier.','portal-muted');
   const actions=h('div',{class:'portal-actions'},
    btn('Retour aux dossiers',()=>load(offset),true),
    btn('Aperçu du dossier',()=>panel.replaceChildren(dossierDocument(ref,editable,()=>open(ref))),true));
   if(d.status==='published')actions.append(btn('Retirer du catalogue',async e=>{
    const control=e.currentTarget;
    control.disabled=true;
    try{await call('dossier_admin_withdraw',{ref,revision:d.revision});await open(ref);show('Le dossier a été retiré du catalogue.')}
    catch(err){show(err.message,true)}finally{control.disabled=false}
   },true));
   panel.replaceChildren(card('Relire le dossier de compétences',
    meta([dossierRef(ref),d.candidate_name,dossierStatuses[d.status]]),
    p('Retirez les noms de personnes, de clients et d’employeurs, les coordonnées, les liens et tout autre détail identifiant.','portal-muted'),
    actions,editor));
  });
  panel.replaceChildren(card('Dossiers de compétences',
   list(rows.slice(0,dossierPageSize),x=>h('article',{class:'portal-item'},
    h('div',{class:'portal-item-head'},h('h3',{text:x.title}),h('span',{class:'portal-pill',text:dossierStatuses[x.status]})),
    meta([dossierRef(x.ref),x.first_name+' '+x.last_name]),btn('Relire le dossier',()=>open(x.ref),true)),
   'Aucun dossier de compétences reçu.'),dossierPager(rows,offset,load)));
 });
 load();
 return panel;
}
async function candidate(a,openApplications=false){
 reset('Espace candidat');logout.hidden=false;
 const d=(await call('candidate_home')).data,c=d.profile||{};
 const fields=[input('Métier recherché','profession',c.profession||''),input('Ville','city',c.city||'','text',false,100),input('Téléphone','phone',c.phone||'','tel',false,30),input('Disponibilité','availability',c.availability||'','text',false,120),select('Contrat souhaité','contract_preference',[['','À préciser'],...['CDI','CDD','Indépendant','Portage salarial','Mission IT','Stage'].map(x=>[x,x])],c.contract_preference||''),input('Années d’expérience','experience_years',c.experience_years??'','number',false,4),input('Profil LinkedIn (facultatif)','linkedin_url',c.linkedin_url||'','url',false,500),input('Compétences techniques (séparées par des virgules)','skills',(d.skills||[]).join(', '),'text',false,2400),area('Votre recherche et vos expériences','search_summary',c.search_summary||'')];
 const years=fields.find(x=>x.querySelector('[name="experience_years"]'))?.querySelector('input');if(years){years.min='0';years.max='60';years.step='0.5';}
 const profile=card('Mon profil',p((c.first_name||'')+' '+(c.last_name||'')+' · '+a.email),form(fields,'Enregistrer mon profil',async v=>{await call('candidate_save',{...v,skills:v.skills.split(',').map(x=>x.trim()).filter(Boolean)});show('Votre profil a été enregistré.')})); 
 const docs=card('Mes CV',list(d.documents,x=>h('article',{class:'portal-item'},h('h3',{text:x.original_name}),p(labels[x.scan_status]||x.scan_status)),'Aucun CV déposé.'),p('Le dépôt de CV est momentanément indisponible.','portal-muted'));
 if(a.cv_enabled&&a.collection_enabled){docs.lastChild.remove();const cvform=h('form',{},h('label',{},'CV PDF ou DOCX (3 Mo maximum)',h('input',{type:'file',name:'cv',accept:'.pdf,.docx',required:true})),h('button',{type:'submit',class:'pbtn',text:'Déposer mon CV'}));cvform.addEventListener('submit',async e=>{e.preventDefault();const button=cvform.querySelector('button');button.disabled=true;try{const file=cvform.querySelector('input').files[0];if(!file||file.size>3145728)throw Error('CV de 3 Mo maximum.');const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));const r=await fetch('/api/cv',{method:'POST',headers:{'Content-Type':'application/json','X-Digitalio':'portal'},body:JSON.stringify({name:file.name,data:btoa(binary)})});const result=await r.json();if(!r.ok||!result.ok)throw Error(result.error||'Dépôt impossible.');await candidate(a);show('CV reçu, en attente du contrôle de sécurité.')}catch(err){show(err.message,true)}finally{button.disabled=false}});docs.append(cvform)}
 const applications=card('Mes candidatures',list(d.applications,x=>h('article',{class:'portal-item'},h('h3',{text:x.title||'Candidature spontanée'}),p(labels[x.status]||x.status)),'Aucune candidature à ce jour.'),h('a',{class:'pbtn secondary',href:'/offres-emploi'},'Consulter les offres'));
 const jobs=(await call('candidate_jobs')).data;
 const selected=offerIntent==='spontanee'?'':offerIntent;
 const matching=jobs.some(j=>j.slug===selected);
 const offerChoice=select('Offre ou candidature spontanée','slug',[['','Candidature spontanée'],...jobs.map(j=>[j.slug,j.title+' — '+j.city])],matching?selected:'');
 const cvChoices=(d.documents||[]).filter(x=>x.scan_status==='clean');
 const applyForm=form([offerChoice,area('Message (facultatif)','message','',false,2000),...(cvChoices.length?[select('Joindre un CV validé (facultatif)','document_id',[['','Sans CV'],...cvChoices.map(x=>[x.id,x.original_name])])]:[]),h('label',{class:'check'},h('input',{type:'checkbox',name:'consent',value:'true',required:true}),h('span',{},'Je confirme ma candidature et la transmission de mon profil à Digitalio.'))],'Envoyer ma candidature',async v=>{
  const result=await call('job_apply',{...v,consent:v.consent==='true'});clearOffer();await candidate(a,true);show(result.data.created?'Votre candidature a bien été envoyée.':'Cette candidature est déjà enregistrée.');
 });
 if(selected&&!matching){offerChoice.querySelector('select').value='';applyForm.querySelector('button').disabled=true;offerChoice.addEventListener('change',()=>{applyForm.querySelector('button').disabled=false});const confirmOther=h('input',{type:'checkbox'});confirmOther.addEventListener('change',()=>{applyForm.querySelector('button').disabled=!confirmOther.checked});applyForm.prepend(h('label',{class:'check'},confirmOther,'Cette offre n’est plus disponible. Je souhaite déposer une autre candidature.'));}
 applications.prepend(h('div',{class:'portal-apply'},h('h2',{text:'Déposer une candidature'}),applyForm));
 const notices=await notifications(), overview=card('Votre espace',metrics(metric('Candidatures',d.applications.length),metric('CV déposés',d.documents.length),metric('Compétences',(d.skills||[]).length)),meta([c.profession,c.city,c.contract_preference]),h('div',{class:'portal-actions'},h('a',{class:'pbtn',href:'/offres-emploi'},'Voir les offres'),h('a',{class:'pbtn secondary',href:'/contact?type=candidat'},'Contacter Digitalio')));
 const preferences=card('Mes préférences',p('Choisissez si Digitalio peut vous recontacter pour de futures opportunités.'),form([h('label',{class:'check'},h('input',{type:'checkbox',name:'pool',value:'true',checked:d.pool===true}),h('span',{},'Je souhaite être recontacté pour de futures opportunités.'))],'Enregistrer mon choix',async v=>{await call('candidate_preferences',{pool:v.pool==='true'});show('Votre préférence a été enregistrée.')}),h('a',{href:'/confidentialite'},'Politique de confidentialité'));
 const shell=navigation([['Vue d’ensemble',()=>overview],['Mon profil',()=>profile],['Mes CV',()=>docs],['Mes candidatures',()=>applications],['Dossier de compétences',()=>candidateDossier(a,c,()=>shell.querySelector('.portal-side').children[2].click())],['Notifications',()=>notices],['Confidentialité',()=>preferences]]);
 overview.append(btn('Compléter mon profil',()=>shell.querySelector('.portal-side').children[1].click()));
 main.append(p('Bonjour '+(c.first_name||'')+'.'),shell);if(offerIntent||openApplications)shell.querySelector('.portal-side').children[3].click();
}
async function company(a){
 reset('Espace entreprise');logout.hidden=false;const d=(await call('company_home')).data,c=d.company,contact=d.contact||{};
 const reviewLabel={pending:'En attente de validation',approved:'Entreprise validée',suspended:'Validation suspendue'}[c.approval_status]||'En attente de validation';
 const reviewNotice=h('div',{class:'portal-review '+(d.approved?'approved':'')},h('strong',{text:reviewLabel}),!d.approved?p('Votre compte est accessible. La consultation des profils et la publication d’offres nécessitent la validation de Digitalio.'):null);
 const overview=card('Votre activité',reviewNotice,metrics(metric('Demandes enregistrées',d.requests.length),metric('En cours',d.requests.filter(x=>!['closed','won','lost'].includes(x.status)).length)),meta([c.name,c.city,c.sector]),h('a',{class:'pbtn secondary',href:'/contact?type=entreprise'},'Contacter Digitalio'));
 const details=card('Mon entreprise',p(a.email,'portal-muted'),d.owner?form([input('Raison sociale','name',c.name,'text',true),input('Secteur','sector',c.sector||''),input('Ville','city',c.city||'','text',false,100),input('Site web','website',c.website||'','url',false,500),input('Fonction','position',contact.position||''),input('Téléphone professionnel','phone',contact.phone||'','tel',false,30)],'Enregistrer les coordonnées',async v=>{await call('company_save',v);show('Coordonnées enregistrées.')}):meta([c.name,c.sector,c.city,c.website]));
 const count=input('Nombre de profils (facultatif)','headcount','','number');count.querySelector('input').min='1';count.querySelector('input').max='500';count.querySelector('input').step='1';
 const need=card('Transmettre un besoin',p('Indiquez le profil IT, les compétences et le calendrier. Nous reviendrons vers vous pour convenir des modalités.'),form([input('Intitulé du poste ou de la mission','title','','text',true),input('Technologies et compétences','skills','','text',false,1000),input('Ville','city','','text',false,100),select('Mode de travail','work_mode',[['','À préciser'],['Présentiel','Présentiel'],['Hybride','Hybride'],['Télétravail','Télétravail']]),count,input('Démarrage souhaité','target_start','','date'),area('Description du besoin','details','',true,5000)],'Envoyer mon besoin',async v=>{await call('company_request',v);await company(a);show('Votre demande a bien été enregistrée.');}));
 const requests=card('Mes demandes',list(d.requests,x=>h('article',{class:'portal-item'},h('h3',{text:x.title}),meta([x.ref,fmtDate(x.created_at)]),meta([x.city,x.work_mode,x.headcount?x.headcount+' profil(s)':'',x.skills,x.target_start?'Démarrage '+fmtDate(x.target_start):'']),p(x.details),h('span',{class:'portal-pill'},labels[x.status]||x.status)),'Aucune demande enregistrée.'));
 const jobs=(await call('company_jobs')).data;
 const proposals=card('Mes offres',jobs.can_propose?form(jobFields(),'Soumettre à Digitalio',async v=>{await call('company_propose',v);await company(a);show('Proposition enregistrée, en attente de validation.')}):p('La publication d’offres n’est pas encore ouverte sur votre compte.','portal-muted'),list(jobs.jobs,j=>h('article',{class:'portal-item'},h('h3',{text:j.title}),meta([j.ref,jobLabels[j.status]||j.status,fmtDate(j.created_at)])),'Aucune offre soumise.'));
 const notices=await notifications();
 const shell=navigation([['Vue d’ensemble',()=>overview],['Transmettre un besoin',()=>need],['Mes demandes',()=>requests],['Dossiers de compétences',()=>companyDossiers(d.approved,a.collection_enabled)],['Mes offres',()=>proposals],['Mon entreprise',()=>details],['Notifications',()=>notices]]);
 overview.append(btn('Transmettre un besoin',()=>shell.querySelector('.portal-side').children[1].click()));
 main.append(p(c.name,'portal-muted'),shell);
}
async function admin(a){
 reset('Administration Digitalio');logout.hidden=false;const d=(await call('admin_home')).data,roles=a.roles||[],superadmin=roles.includes('super_admin'),rh=superadmin||roles.includes('rh'),commercial=superadmin||roles.includes('commercial');
 const ats=rh?(await call('ats_home')).data:null;
 const panels=[];
 if(superadmin)panels.push(['Ouverture des comptes',()=>card('Inscriptions publiques',p('Ouvrez ou suspendez les nouvelles inscriptions sans affecter les comptes existants. Cette action ne permet ni le dépôt de CV ni les activités réglementées.'),...[
  ['candidate_registration','Candidats et consultants',d.flags.real_collection&&d.flags.candidate_accounts],
  ['company_registration','Entreprises',d.flags.real_collection&&d.flags.company_accounts]
 ].map(([key,label,ready])=>{
  const status=p('','portal-muted'),control=btn('',async()=>{control.disabled=true;try{const enabled=!d.flags[key];await call('registration_setting',{key,enabled});d.flags[key]=enabled;update();show('État des inscriptions enregistré.')}catch(err){show(err.message,true);update()}},true);
  const update=()=>{status.textContent=d.flags[key]?'Inscriptions ouvertes':ready?'Inscriptions suspendues':'Préconditions non activées';control.textContent=d.flags[key]?'Suspendre les inscriptions':'Ouvrir les inscriptions';control.disabled=!ready&&!d.flags[key]};update();
  return h('article',{class:'portal-item'},h('h3',{text:label}),status,control);
 } ))]);
 panels.unshift(['Tableau de bord',()=>card('Activité',metrics(...Object.entries(d.counts).filter(([,v])=>v!==null).map(([k,v])=>metric({candidates:'Candidats et consultants',requests:'Besoins entreprises',jobs:'Offres actives'}[k],v)),...(ats?[metric('Candidatures',ats.counts.applications),metric('À traiter',ats.counts.new_applications),metric('CV reçus',ats.counts.documents)]:[])),p('Retrouvez les dossiers et les demandes dans les sections de gestion.','portal-muted'))]);
 if(rh)panels.push(['Candidats',()=>card('Candidats et consultants',p('100 dossiers récents maximum.','portal-muted'),filterPanel(d.candidates,['first_name','last_name','email','phone','profession','city','skills','search_summary'],['new','review','qualified','interview','hold','closed','archived'],x=>h('article',{class:'portal-item'},h('div',{class:'portal-item-head'},h('h3',{text:x.first_name+' '+x.last_name}),h('span',{class:'portal-pill'},labels[x.status]||x.status)),meta([x.email,x.phone,x.city,x.profession,x.contract_preference,x.experience_years!=null?x.experience_years+' an(s)':'',x.availability]),h('div',{class:'portal-skills'},(x.skills||[]).map(k=>h('span',{class:'portal-pill'},k))),p(x.search_summary||''),statusForm(x.id,x.status,['new','review','qualified','interview','hold','closed','archived'],'candidate_status',x)),'Aucun profil correspondant.',[['Ville','city',[...new Set(d.candidates.map(x=>x.city).filter(Boolean))].sort()],['Contrat','contract_preference',[...new Set(d.candidates.map(x=>x.contract_preference).filter(Boolean))].sort()]]))]);
 if(rh)panels.push(['Offres d’emploi',()=>jobManagement(ats)],['Candidatures',()=>applicationManagement(ats)],['Dossiers de compétences',adminDossiers],['CVthèque',()=>cvLibrary(ats)]);
 if(commercial)panels.push(['Besoins clients',()=>card('Demandes des entreprises',p('100 demandes récentes maximum.','portal-muted'),filterPanel(d.requests,['title','company','ref','details','skills','city','contact_name','contact_email'],['new','review','qualified','meeting','proposal','won','lost','closed'],x=>h('article',{class:'portal-item'},h('div',{class:'portal-item-head'},h('h3',{text:x.title}),h('span',{class:'portal-pill'},labels[x.status]||x.status)),meta([x.company,x.ref,fmtDate(x.created_at)]),meta([x.contact_name,x.contact_email,x.contact_phone]),meta([x.city,x.work_mode,x.headcount?x.headcount+' profil(s)':'',x.skills,x.target_start?'Démarrage '+fmtDate(x.target_start):'']),p(x.details),statusForm(x.id,x.status,['new','review','qualified','meeting','proposal','won','lost','closed'],'request_status',x)),'Aucune demande correspondante.',[['Ville','city',[...new Set(d.requests.map(x=>x.city).filter(Boolean))].sort()]]))]);
 if(superadmin)panels.push(['Utilisateurs',()=>h('div',{class:'portal-grid wide'},card('Autoriser un collaborateur',p('Après autorisation, le collaborateur se connecte avec cette adresse et configure son authentificateur.'),form([input('E-mail','email','','email',true,254),select('Rôle','role',[['rh','RH'],['commercial','Commercial'],['editor','Éditeur']])],'Autoriser',async v=>{await call('invite_staff',v);await admin(a);show('Adresse autorisée. Le collaborateur peut demander son lien de connexion.')})),card('Autorisations',list(d.invites,x=>h('article',{class:'portal-item'},p(x.email+' · '+x.role_name),p(x.revoked?'Révoquée':x.accepted?'Acceptée':'En attente'),!x.revoked&&!x.accepted&&x.role_name!=='super_admin'?btn('Révoquer',async()=>{try{await call('revoke_invite',{email:x.email});await admin(a)}catch(err){show(err.message,true)}},true):null),'Aucune autorisation.')),card('Comptes',list(d.users,x=>h('article',{class:'portal-item'},p(x.email+' · '+x.portal_kind),p(x.disabled?'Désactivé':'Actif'),!x.disabled&&x.email!==a.email?btn('Désactiver',async()=>{if(!confirm('Désactiver cet accès ?'))return;try{await call('disable_user',{id:x.id});await admin(a)}catch(err){show(err.message,true)}},true):null),'Aucun compte.')),card('État des services',...Object.entries(d.flags).map(([k,v])=>p(k+' : '+(v?'Ouvert':'Fermé')))) )]);
 if(superadmin)panels.push(['Entreprises',()=>card('Validation des entreprises',list(d.companies||[],x=>{
  const status=h('span',{class:'portal-pill',text:({pending:'En attente',approved:'Validée',suspended:'Suspendue'}[x.approval_status]||x.approval_status)});
  const choice=select('Statut de validation','status',[['pending','En attente'],['approved','Validée'],['suspended','Suspendue']],x.approval_status);
  return h('article',{class:'portal-item'},h('div',{class:'portal-item-head'},h('h3',{text:x.name}),status),meta([x.city,x.sector,x.website]),meta([x.contact?.name,x.contact?.position,x.contact?.email,x.contact?.phone]),form([choice],'Enregistrer la validation',async v=>{if(v.status===x.approval_status)return;await call('company_review',{id:x.id,status:v.status});x.approval_status=v.status;status.textContent={pending:'En attente',approved:'Validée',suspended:'Suspendue'}[v.status];show('Validation enregistrée.');}),'');
 },'Aucune entreprise inscrite.'))]);
 if(superadmin)panels.push(['Journal d’activité',()=>card('Dernières actions',list(d.activity||[],x=>h('article',{class:'portal-item'},h('h3',{text:({registered:'Compte créé',profile_updated:'Profil candidat modifié',company_updated:'Entreprise modifiée',request_created:'Demande créée',status_updated:'Statut modifié',account_disabled:'Accès désactivé',invitation_created:'Autorisation créée',invitation_accepted:'Autorisation acceptée',company_approved:'Entreprise validée',company_pending:'Entreprise remise en attente',company_suspended:'Validation entreprise suspendue'}[x.action]||x.action)}),meta([x.actor,x.entity_type,fmtDate(x.created_at)])),'Aucune action enregistrée.'))]);
 const notif=await notifications();panels.push(['Notifications',()=>notif]);
 main.append(p('Connecté : '+a.email),navigation(panels));
}
async function start(){
 try{
  const url=new URL(location.href),code=url.searchParams.get('code');
  if(code&&space==='login'){history.replaceState(null,'','/connexion');try{const result=await call('exchange',{code});if(loginPaths[result.kind])remember(result.kind);if(result.recovery)return resetPassword()}catch{login();show('Le lien a expiré ou a été ouvert dans un autre navigateur. Demandez un nouveau lien.',true);return}}
  if(space==='login'){try{await call('recovery_status');return resetPassword()}catch{}}
  const a=(await call('access')).data;
  if(!a.kind){if(a.password_set===false){reset('Définir votre mot de passe');logout.hidden=false;main.append(h('div',{class:'portal-login'},card('Créer vos identifiants',p('Définissez un mot de passe pour accéder à votre compte.'),btn('Définir mon mot de passe',async()=>{try{await call('logout');recover()}catch(err){show(err.message,true)}}))));return}return onboard(a)}
  if(a.kind==='staff'&&a.mfa)return mfa();
  if(!routes[a.kind])return login();
  if((a.kind==='staff'&&!a.admin_enabled)||(a.kind==='company'&&!a.company_enabled)||(['candidate','consultant'].includes(a.kind)&&!a.candidate_enabled)){reset('Accès temporairement fermé');main.append(card('Votre compte',p('Cet espace est momentanément fermé.'),h('a',{class:'pbtn',href:'/contact'},'Nous contacter')));return}
  if(space==='login'){location.replace(routes[a.kind]);return}
  if(space==='admin'&&a.kind==='staff')return admin(a);
  if(space==='company'&&a.kind==='company')return company(a);
  if(space==='candidate'&&['candidate','consultant'].includes(a.kind))return candidate(a);
  location.replace('/connexion')
 }catch(err){if(err.status===401){if(space!=='login')return location.replace(loginPaths[space==='admin'?'staff':space==='company'?'company':'candidate']);login()}else{reset('Accès à votre espace');show(err.message,true);main.append(btn('Réessayer',()=>location.assign('/connexion'),true),h('a',{href:'/contact',class:'pbtn secondary'},'Nous contacter'))}}
}
logout.addEventListener('click',async()=>{try{await call('logout');location.replace('/connexion')}catch(err){show(err.message,true)}});
start();



