const $=q=>document.querySelector(q),root=$('#console')
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const map=(l,f)=>l.map(f).join('')
async function api(url,body){
 const res=await fetch('/api/'+url,body?{method:'POST',headers:{'Content-Type':'application/json','X-Digitalio':'1'},body:JSON.stringify(body)}:{})
 const v=await res.json()
 if(!res.ok){if(res.status===401&&me)location.replace('/admin/login');throw Error(v.error)}
 return v
}
const input=(k,t,v='',type='text',required=false)=>`<label class="${type==='area'?'full':''}">${t}${type==='area'?`<textarea name="${k}" ${required?'required':''}>${e(v)}</textarea>`:`<input type="${type}" name="${k}" value="${e(v)}" ${required?'required':''}>`}</label>`
const check=(k,t,v=false)=>`<label class="check full"><input name="${k}" type="checkbox" ${v?'checked':''}>${t}</label>`
const opts=(k,t,items,val)=>`<label>${t}<select name="${k}">${map(items,o=>{const [key,label]=Array.isArray(o)?o:[o,o];return `<option value="${e(key)}" ${key===val?'selected':''}>${e(label)}</option>`})}</select></label>`
const contents=form=>{const obj=Object.fromEntries(new FormData(form));for(const c of form.querySelectorAll('[type=checkbox]'))obj[c.name]=c.checked;return obj}
async function auth(){
 const token=location.hash.slice(1)
 root.innerHTML=`<form class="sheet auth"><a class="brand" href="/">DIGITALIO</a><h1>${token?'Activer mon compte':'Connexion sécurisée'}</h1><p>Démonstration · Administration</p><div id="activation"></div>${token?'':input('email','Adresse e-mail','','email',true)}${input('password',token?'Mot de passe · 14 caractères minimum':'Mot de passe','','password',true)}${input('code','Code temporaire à 6 chiffres','','text',true)}<button class="btn">${token?'Activer':'Se connecter'}</button><div role="status"></div></form>`
 const msg=$('[role=status]')
 if(token){
 history.replaceState(null,'','/admin/login')
 try{const x=await api('enrol',{token});$('#activation').innerHTML='Ajoutez cette clé à votre application TOTP, puis saisissez le code généré.<code>'+e(x.secret)+'</code>'}catch(err){msg.textContent=err.message;$('.btn').disabled=true}
 }
 $('form').onsubmit=async ev=>{ev.preventDefault();try{await api(token?'enrol':'login',{...contents(ev.target),token});if(token){await auth();$('[role=status]').textContent='Compte activé. Connectez-vous avec le prochain code.'}else location.replace('/admin')}catch(err){msg.textContent=err.message}}
}
const titles={home:'Tableau de bord',candidates:'Candidats',applications:'Candidatures',jobs:'Offres d’emploi',companies:'Entreprises',requests:'Besoins clients',deals:'Pipeline commercial',partners:'Partenaires',content:'Contenus du site',posts:'Articles SEO',users:'Utilisateurs et droits',settings:'Paramètres',logs:'Journal d’activité'}
const cols={candidates:['last','first','field','city','experience','availability'],applications:['ref','last','field','source','stage'],jobs:['ref','title','city','expires','status'],companies:['name','sector','city','status'],requests:['ref','title','kind','status'],partners:['ref','title','status'],deals:['title','next_action','stage'],content:['id','state'],posts:['title','category','status'],users:['email','role','active','cv'],settings:['id','enabled','validated'],logs:['created_at','actor','action','target']}
const labels={created_at:'Date',actor:'Acteur',action:'Action',target:'Objet',ref:'Référence',last:'Nom',first:'Prénom',field:'Métier',city:'Ville',experience:'Expérience',availability:'Disponibilité',stage:'Étape',title:'Intitulé',name:'Entreprise',sector:'Secteur',status:'Statut',expires:'Clôture',kind:'Nature',next_action:'Prochaine action',state:'État',category:'Catégorie',role:'Rôle',active:'Activé',cv:'Accès CV',enabled:'Actif',validated:'Validation externe',source:'Origine',id:'Rubrique',email:'E-mail',phone:'Téléphone',skills:'Compétences',contract:'Contrat',history:'Historique',notes:'Notes',tags:'Tags',message:'Message',scope:'Périmètre',interviews:'Entretiens',details:'Détail',contacts:'Contacts',deals:'Opportunités',tech:'Technologies',training:'Formation',description:'Description',missions:'Missions',salary:'Salaire autorisé',company:'Entreprise si autorisée',body:'Texte',position:'Fonction',preference:'Contact préféré',need:'Besoin',duration:'Durée',start:'Début',budget:'Budget',starts:'Date'}
let k,rows,owners,images,board=false
function message(t){$('#msg').textContent=t}
function details(r,keys){
 const flat=x=>Array.isArray(x)?map(x,v=>'<div>'+flat(v)+'</div>'):x&&typeof x==='object'?Object.entries(x).filter(([,v])=>v).map(([z,v])=>e(labels[z]||z)+' · '+flat(v)).join('<br>'):e(x)
 return '<div class="detail">'+map(keys.filter(x=>r[x]),x=>'<div><strong>'+e(labels[x]||x)+'</strong> '+flat(x==='details'?JSON.parse(r[x]):r[x])+'</div>')+'</div>'
}
function faqRow(question='',answer=''){
 return '<fieldset class="full faq-item">'+input('question','Question',question,'text',true)+input('answer','Réponse',answer,'area',true)+'<button class="link remove-faq" type="button">Retirer cette question</button></fieldset>'
}
function openRow(r={}){
 const id=r.id||'',admin=me.role==='admin',save='<button class="btn" value="save">Enregistrer</button>',pub='<button class="btn" value="publish">Publier la version enregistrée</button>'
 const owner=()=>opts('owner','Responsable',[['','Non attribué'],...owners.map(x=>[x.id,x.email])],r.owner)
 const note=input('note','Ajouter une note ou un échange','','area')
 let top='',fields='',actions=save
 if(k==='users'){
 if(r.role==='admin'){top='Compte principal protégé.';actions=''}
 else{
 fields=(id?'':input('email','Adresse e-mail','','email',true))+opts('role','Rôle',Object.entries(config.roles).filter(([a])=>a!=='admin'),r.role)
 if(id)fields+=check('cv','Autoriser les téléchargements de CV pour ce RH',r.cv)+check('export_ok','Autoriser l’export des candidats pour ce RH',r.export_ok)
 actions=id?'<button value="update" class="btn">Mettre à jour</button><button value="reset" class="btn out">Réinitialiser les accès</button><button value="revoke" class="btn out">Révoquer</button>':'<button value="invite" class="btn">Créer un lien d’invitation</button>'
 }
 }else if(k==='settings'){
 top=r.validated?'Validation serveur configurée.':'Verrouillé. Validation juridique et configuration serveur requises.'
 if(!r.validated)actions='';else fields=check('enabled','Activer le service',r.enabled)
 }else if(k==='content'){
 const draft=JSON.parse(r.draft)
 if(id==='interface')fields=map(Object.keys(draft),z=>z==='photo'?opts('photo','Image d’accueil',images,draft.photo):input(z,({services:'Menu services',expertises:'Menu expertises',entreprises:'Menu entreprises',candidats:'Menu candidats',contact:'Bouton contact',company:'Bouton entreprises',candidate:'Bouton candidats',domains:'Lien expertises',coord:'Coordonnées publiques vérifiées'})[z],draft[z]))
 else if(id==='specialites')fields=map(draft,([a,b],i)=>input('topic'+i,'Domaine '+(i+1),a)+input('text'+i,'Description',b))
 else fields=id==='faq'?map(draft,([q,a])=>faqRow(q,a))+'<button class="btn out full" type="button" id="add-faq">Ajouter une question</button>':input('title','Titre de la page',draft.title,'text',true)+input('meta','Titre SEO',draft.meta)+input('description','Introduction et description',draft.description,'area',true)
 actions='<button value="save" class="btn">Sauvegarder le brouillon</button>'+(admin?pub:'')
 }else if(k==='posts'){
 fields=input('title','Titre',r.title,'text',true)+opts('category','Catégorie',config.categories,r.category)+input('summary','Chapeau',r.summary,'area',true)+input('body','Corps de l’article',r.body,'area',true)
 actions='<button value="save" class="btn">Enregistrer en brouillon</button>'+(admin&&id?pub:'')
 if(admin&&id)fields+=check('verified','J’ai vérifié le brouillon enregistré, ses sources et sa conformité.')
 }else if(k==='jobs'){
 fields=map(['title','field','city','experience','contract','tech','training','company','salary','description','missions','skills'],x=>input(x,labels[x],r[x],['description','missions','skills'].includes(x)?'area':'text',x==='title'))+opts('scope','Périmètre',['interne','tiers'],r.scope)+opts('mode','Mode de travail',['Présentiel','Hybride','Télétravail'],r.mode)+input('expires','Expiration',r.expires,'date')+opts('status','Statut',config.jobStates,r.status)+check('verified','Je confirme la réalité du poste et l’autorisation de publier tous les éléments renseignés.')
 }else if(k==='applications'){
 top=details(r,['ref','first','last','field','skills','city','experience','source','scope','title','message','notes','interviews'])
 fields=opts('stage','Étape',config.ats,r.stage)+owner()+note+input('starts','Entretien (heure du Maroc)','','datetime-local')+input('interview','Objet de l’entretien')
 }else if(k==='candidates'){
 top=details(r,['first','last','field','city','skills','email','phone','contract','experience','history'])
 fields=owner()+input('tags','Tags',r.tags)+input('availability','Disponibilité',r.availability)+check('archived','Archiver le profil',r.archived)
 }else if(k==='companies'){
 top=details(r,['name','sector','city','contacts','history','deals','notes'])
 if(me.role==='rh')actions=''
 else fields=opts('status','Statut',config.crm,r.status)+owner()+input('next_action','Prochaine action',r.next_action)+note
 }else if(k==='requests'||k==='partners'){
 top=details(r,['ref','details']);fields=opts('status','Qualification',['Nouveau','En cours','Qualifié','Clôturé'],r.status)
 }else if(k==='deals')fields=opts('stage','Étape',config.crm,r.stage)+owner()+input('next_action','Prochaine action',r.next_action)
 if(r.document&&(k!=='applications'||admin||me.cv))top+='<button type="button" class="btn out" id="download">Télécharger le document fictif</button>'
 const dialog=$('dialog')
 dialog.innerHTML=`<div class="row"><h2>${e(r.email||r.ref||r.title||(k==='content'||k==='settings'?id:titles[k]))}</h2><button class="link" id="close">Fermer</button></div>${top}<form><div class="grid two">${fields}</div><div class="actions">${actions}</div><div class="notification" role="status"></div></form>`
 $('#close').onclick=()=>dialog.close()
 const error=dialog.querySelector('[role=status]')
 dialog.onclick=event=>{
 if(event.target.id==='add-faq'){
 event.target.insertAdjacentHTML('beforebegin',faqRow())
 event.target.previousElementSibling.querySelector('input').focus()
 }else if(event.target.matches('.remove-faq')){
 if(dialog.querySelectorAll('.faq-item').length===1)error.textContent='Conservez au moins une question.'
 else event.target.closest('.faq-item').remove()
 }
 }
 if($('#download'))$('#download').onclick=async()=>{try{const link=await api('ticket',{id:r.document,kind:k==='applications'?'cv':'company'});location.assign(link.url)}catch(ex){error.textContent=ex.message}}
 dialog.querySelector('form').onsubmit=async ev=>{
 ev.preventDefault()
 const action=ev.submitter?.value||'save'
 if(['reset','revoke'].includes(action)&&!confirm('Les sessions et invitations seront révoquées. Continuer ?'))return
 try{
 const values=id==='faq'?{body:JSON.stringify([...dialog.querySelectorAll('.faq-item')].map(q=>[q.querySelector('input').value.trim(),q.querySelector('textarea').value.trim()]))}:contents(ev.target)
 const out=await api('manage',{module:k,id,action,...values})
 dialog.close();await load()
 message(out.invite?'Lien à usage unique valable une heure. Aucun e-mail envoyé. Copiez ce lien dans un canal privé.\n'+location.origin+out.invite:'Modification enregistrée.')
 }catch(ex){error.textContent=ex.message}
 }
 dialog.showModal()
}
function draw(){
 const view=$('#results'),s=$('#search').value.toLowerCase(),stage=$('#stage')?.value
 const matches=rows.map((r,i)=>({...r,i})).filter(r=>s.split(/\s+/).every(t=>JSON.stringify(Object.values(r)).toLowerCase().includes(t))&&(!stage||r.stage===stage))
 const cell=(r,x)=>x==='state'?r.published===r.draft?'Publié':r.published?'Modification en attente':'Brouillon':x==='role'?config.roles[r[x]]:['cv','active','enabled','validated'].includes(x)?r[x]?'Oui':'Non':r[x]??'—'
 if(!matches.length)view.innerHTML='<div class="empty">Aucun élément à afficher.</div>'
 else if(board)view.innerHTML='<div class="board">'+map(k==='applications'?config.ats:config.crm,z=>`<div class="lane"><h3>${e(z)}</h3>${map(matches.filter(r=>r.stage===z),r=>`<button data-index="${r.i}">${e(r.ref||r.title)}<br>${e(r.field||r.next_action)}</button>`)}</div>`)+'</div>'
 else view.innerHTML=`<div class="scroller"><table><thead><tr>${map(cols[k],x=>'<th>'+labels[x]+'</th>')}<th></th></tr></thead><tbody>${map(matches,r=>`<tr>${map(cols[k],x=>'<td>'+e(cell(r,x))+'</td>')}<td>${k==='logs'?'':`<button class="link" data-index="${r.i}">Ouvrir</button>`}</td></tr>`)}</tbody></table></div>`
 view.querySelectorAll('[data-index]').forEach(x=>x.onclick=()=>openRow(rows[x.dataset.index]))
}
async function load(){
 let key=location.hash.substring(1)||'home';if(!config.modules.includes(key))key='home'
 k=key;board=false
 root.innerHTML=`<div id="panel"><aside><strong>DIGITALIO</strong>${map(config.modules,x=>`<a href="#${x}" ${k===x?'aria-current="page"':''}>${titles[x]}</a>`)}<a href="/">Site public</a><button id="logout">Déconnexion</button></aside><div class="work"><div class="row"><b>${e(config.roles[me.role])} · ${e(me.email)}</b><span>Démonstration · Données fictives uniquement</span></div><h1>${titles[k]}</h1><div id="msg" class="notification" role="status"></div><div id="tools" class="toolbar"></div><div id="results"></div></div></div><dialog></dialog>`
 $('#logout').onclick=async()=>{await api('logout',{});location.replace('/admin/login')}
 try{
 const data=await api('list/'+k);if(k!==key)return
 rows=data.rows;owners=data.owners;images=data.images
 if(k==='home'){
 $('#results').innerHTML=`<div class="grid">${map(Object.entries(rows.stats),([title,n])=>`<div class="card"><strong>${e(title)}</strong><span class="num">${n}</span></div>`)}</div><div class="grid two">${map(Object.entries(rows.groups),([t,l])=>`<div class="sheet"><h3>Candidatures · ${t}</h3>${l.length?map(l,o=>`<p>${e(o.label)} · <b>${o.n}</b></p>`):'<p>Aucune candidature.</p>'}</div>`)}</div>`
 return
 }
 $('#tools').innerHTML='<input id="search" type="search" aria-label="Recherche" placeholder="Rechercher, filtrer…">'+(['jobs','users','posts'].includes(k)?'<button id="add" class="btn">Ajouter</button>':'')+(['applications','deals'].includes(k)?opts('stage','Étape',[['','Toutes'],...(k==='applications'?config.ats:config.crm)],'').replace('<select','<select id="stage"')+'<button class="btn out" id="kanban">Kanban</button>':'')+(k==='candidates'&&(me.role==='admin'||me.export_ok)?'<a class="btn out" href="/api/export">Exporter le CSV</a>':'')
 $('#search').oninput=draw
 if($('#add'))$('#add').onclick=()=>openRow({})
 if($('#stage'))$('#stage').onchange=draw
 if($('#kanban'))$('#kanban').onclick=()=>{board=!board;$('#kanban').textContent=board?'Tableau':'Kanban';draw()}
 draw()
 }catch(err){message(err.message)}
}
if(me){load();addEventListener('hashchange',load)}else auth()
