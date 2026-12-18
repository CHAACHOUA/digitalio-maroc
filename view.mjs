import {formHTML} from './forms.mjs'
import {routes,forms,domains,promises,sectors,tracks,faq,services,categories} from './catalog.mjs'
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
case:'M3 7h18v14H3z M9 7V3h6v4 M3 12q9 5 18 0 M12 13v3',
users:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 3a4 4 0 0 1 0 8m1 3q5 1 5 7',
pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.5 7.5l-3 6-6 3 3-6z',
layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
chart:'M3 3v18h18M8 16v-5m5 5V6m5 10V9',
code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
shield:'M12 2q4 3 9 4v5q0 7-9 11Q3 18 3 11V6q5-1 9-4M8 12l3 3 5-6',
cloud:'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 14 2 4 4 0 0 1 0 8Z',
tools:'M21 7a6 6 0 0 1-8 7l-7 7a2.8 2.8 0 0 1-4-4l7-7a6 6 0 0 1 8-7l-4 4 4 4Z',
file:'M5 2h10l4 4v16H5z M14 2v5h5 M9 12h6m-6 4h6',
eye:'M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',
chat:'M21 11a9 9 0 0 1-13 8l-6 2 2-6A9 9 0 1 1 21 11zM8 11h.1m3.9 0h.1m3.9 0h.1',
menu:'M3 5h18M3 12h18M3 19h18',down:'M6 9l6 6 6-6'}
const icon=(key,s=21)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
const logo=`<a href="/" class="brand" aria-label="Digitalio accueil"><svg viewBox="0 0 28 26" width="28" aria-hidden="true">${['#bae6fd','#38bdf8','#0ea5e9','#0369a1'].map((c,i)=>`<rect fill="${c}" x="${[0,7.7,15.3,23][i]}" y="${15-5*i}" width="5" height="${11+5*i}" rx="1.3"/>`).join('')}</svg><span>DIGITAL<b>IO</b></span></a>`
const map=(l,f)=>l.map(f).join(''),link=(a,t,c='')=>`<a class="${c}" href="${a}">${t}</a>`
const btn=(a,t,i='',out=false)=>link(a,(i?icon(i):'')+t,'btn'+(out?' out':''))
const tile=i=>`<span class="tile">${icon(i,27)}</span>`
const list=l=>`<ul class="steps">${map(l,t=>`<li>${icon('check',19)}${esc(t)}</li>`)}</ul>`
const section=(s,c='',x='')=>`<section class="${c}"><div class="wrap ${x}">${s}</div></section>`
const head=(k,h,p='')=>`<div class="section-head"><div class="eyebrow">${k}</div><h2>${h}</h2>${p?`<p>${p}</p>`:''}</div>`
const cards=l=>`<div class="grid">${map(l,([t,p,i])=>`<article class="card">${tile(i)}<h3>${esc(t)}</h3><p>${esc(p)}</p></article>`)}</div>`
const empty=(t,p,i='case')=>`<div class="empty">${tile(i)}<h3>${t}</h3><p>${p}</p></div>`
export const base='https://digitalio-maroc.vercel.app'
import {guides,examples,captions,company} from './editorial.mjs'
const address=[company.street,company.city,company.country].join(', ')
const allPosts=data=>[...(data.posts||[]),...guides.filter(a=>!(data.posts||[]).some(b=>b.slug===a.slug))]
const photo=(key,lazy=true)=>'<img class="story-image" src="/'+key+'.webp" width="1280" height="720" alt="'+esc(captions[key])+'" '+(lazy?'loading="lazy"':'fetchpriority="high"')+' decoding="async">'
const storyCards=posts=>'<div class="grid stories">'+map(posts,a=>link('/blog/'+esc(a.slug),(a.image?photo(a.image):'')+'<div class="story-copy"><div class="eyebrow">'+esc(a.category)+'</div><h3>'+esc(a.title)+'</h3><p>'+esc(a.summary)+'</p><span class="link">Lire le guide →</span></div>','card story'))+'</div>'
const reading=(all,title='Conseils et guides pratiques')=>section('<div class="row section-head"><div><div class="eyebrow">Le blog de Digitalio</div><h2>'+title+'</h2></div>'+link('/blog','Tous les articles','link')+'</div>'+storyCards(all.slice(0,3)),'soft')
const locationInfo=section('<div class="split"><div>'+head('Digitalio au Maroc','Notre adresse à Marrakech')+'<address>Digitalio SARL<br>'+company.street+'<br>Marrakech, Maroc</address><p>Nous intervenons en priorité à Marrakech et à Casablanca. Cette adresse est celle de la société. Les modalités de rencontre sont à convenir avant tout déplacement.</p>'+link('/mentions-legales','Mentions légales','link')+'</div>'+photo('marrakech')+'</div>','city')
const hostDetails='<h2>Hébergement du site</h2><p>Vercel Inc. héberge les pages publiques de Digitalio. Lors de la consultation, Vercel peut traiter des informations techniques comme l’adresse IP, le type d’appareil et la page demandée pour acheminer les requêtes et protéger le service.</p><p><a class="link" href="https://vercel.com/legal/privacy-notice">Consulter la politique de confidentialité de Vercel</a></p>'
const legalInfo=section('<div class="legalgrid"><div><div class="eyebrow">Éditeur du site</div><h2>Digitalio SARL</h2><dl>'+map([['Dénomination',company.name],['Forme juridique',company.legal],['Capital social',company.capital],['Adresse',address],['Propriétaire du site',company.owner]],([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>')+'</dl></div><div>'+hostDetails+'<h2>Contenus et illustrations</h2><p>Les guides sont publiés par Digitalio. Les situations présentées sont des exemples pédagogiques. Les images générées illustrent les sujets abordés et ne représentent ni les locaux ni les membres de l’équipe.</p>'+link('/confidentialite','Protection des données','link')+'</div></div>','','legal')
const articleBody=a=>section('<article class="reader"><div class="byline"><span>'+esc(a.category)+'</span> · Digitalio · <time datetime="'+a.published+'">18 décembre 2026</time></div>'+photo(a.image,false)+map(a.sections,([h,...paragraphs])=>'<h2>'+esc(h)+'</h2>'+map(paragraphs,p=>'<p>'+esc(p)+'</p>'))+'<aside class="recap"><h2>À vérifier</h2>'+list(a.check)+'</aside>'+(a.reference?'<p>'+link(a.reference[1],esc(a.reference[0]),'link')+'</p>':'')+'<div class="actions">'+btn(a.next,a.cta)+link('/blog','Retour au blog','link')+'</div></article>','article')
const example=key=>{
 if(!examples[key])return ''
 const [h,p,q,index]=examples[key],guide=guides[index]
 return section('<div class="split"><div>'+head('Exemple de projet',esc(h),esc(p))+'<p>'+esc(q)+'</p>'+link('/blog/'+guide.slug,esc(guide.title),'link')+'</div>'+photo(guide.image)+'</div>','soft case-study')
}

export const jobCard=j=>link('/offres-emploi/'+esc(j.slug),`<small>${esc(j.published.slice(0,10))} · ${esc(j.mode)}</small><h3>${esc(j.title)}</h3><p>${esc(j.city)} · ${esc(j.contract)} · ${esc(j.experience)}</p><p>${esc(j.tech)}</p><span class="link">Voir l’offre et postuler</span>`,'card')
export const jobsList=jobs=>jobs.length?`<div class="grid">${map(jobs,jobCard)}</div>`:empty('Aucune offre ouverte pour le moment','Consultez cette page prochainement pour découvrir les postes disponibles.')
import {tools,compute,portals,toolQuestions,sectorCases,templates} from './simulateurs.mjs'
const toolLink=t=>'/simulateurs/'+t[0]
const questions=qs=>map(qs,([q,a])=>'<details class="faq"><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>')
const toolsGrid=(items=tools)=>'<div class="grid two">'+map(items,t=>link(toolLink(t),tile(t[5])+'<span class="overline">'+t[4]+'</span><h3>'+t[2]+'</h3><p>'+t[3]+'</p><span class="link">Faire une simulation →</span>','card'))+'</div>'
const fileGrid=()=>'<div class="grid">'+map(templates,([slug,who,sub])=>link('/ressources/'+slug,tile('file')+'<span class="overline">'+who+'</span><h3>'+portals['/ressources/'+slug][0]+'</h3><p>'+sub+'</p><span class="link">Ouvrir la fiche →</span>','card'))+'</div>'
const pathCards=()=>section(head('Votre parcours','Que souhaitez-vous faire ?')+'<div class="grid">'+map([
 ['/entreprises','pilotage','Entreprises','Chiffrer un projet IT','Comparez les coûts, organisez une première livraison et choisissez une méthode de travail.'],
 ['/consultants','data','Consultants','Préparer une mission','Testez un tarif journalier et vérifiez ce que vous devrez livrer, à qui et dans quel délai.'],
 ['/candidats','cv','Candidats','Préparer une candidature','Découvrez les métiers, travaillez votre CV et préparez un exemple de projet pour votre entretien.']
],([url,img,who,h,p])=>link(url,photo(img)+'<div class="story-copy"><div class="eyebrow">'+who+'</div><h3>'+h+'</h3><p>'+p+'</p><span class="link">Espace '+who.toLowerCase()+' →</span></div>','card story'))+'</div>','audiences')
const fields=t=>map(t[6],([label,unit,initial,min,max,step,range],i)=>{
 const inc=unit==='jours'||unit==='h'?1:unit==='%'?0.5:0.01
 return '<div class="amount-field" data-field><label><span>'+label+'</span><span class="amount"><input type="number" inputmode="'+(inc===1?'numeric':'decimal')+'" required min="'+min+'" max="'+max+'" step="'+inc+'" value="'+initial+'" aria-label="'+label+'" data-label="'+label+'" data-unit="'+unit+'"><small>'+unit+'</small></span></label>'+(range?'<input type="range" min="'+(min)+'" max="'+range+'" step="'+1+'" value="'+initial+'" data-limit="'+range+'" aria-label="Ajuster '+label.toLowerCase()+'">':'')+'</div>'
})
const toolBody=t=>{
 const [total,parts]=compute(t[0],t[6].map(x=>x[2]))
 return section('<div class="toolnav">'+map(tools,x=>link(toolLink(x),x[1],t===x?'selected':''))+'</div><div class="calculator" data-calc="'+t[0]+'"><div class="assumptions"><div class="eyebrow">01 • Vos hypothèses</div><h2>Paramètres du calcul</h2>'+fields(t)+'<div data-warning role="alert"></div><button data-clear>Réinitialiser les paramètres</button></div><div class="result"><div class="eyebrow">02 • Votre simulation</div><div class="result-label">'+t[7]+'</div><output aria-live="polite" data-total>'+total+'</output><dl>'+map(parts,([label,amount])=>'<div><dt>'+label+'</dt><dd data-part>'+amount+'</dd></div>')+'</dl><div data-compare hidden></div><p>'+t[9]+'</p><div class="actions"><button class="btn" data-save>Comparer un scénario</button><button data-print>Imprimer</button></div></div></div><p class="privacy-note">Calcul local et indicatif. Aucune valeur saisie n’est envoyée à Digitalio. La référence reste dans cette page jusqu’à sa réinitialisation.</p>','sim-page')+
 section('<div class="split"><div>'+head('Méthode','Comment lire le résultat ?',t[8])+link(t[11],t[12],'link')+'</div><div class="sheet">'+tile('chart')+'<h3>Exemple en dirhams</h3><p>'+t[10]+'</p></div></div>','soft')+
 section(head('Questions fréquentes','Avant de comparer')+questions(t[4]==='Consultants'?toolQuestions.slice(0,4):toolQuestions.slice(2,5)),'','narrow')
}
const kit=(label,heading,items)=>section(head(label,heading)+toolsGrid(items),'soft')
const quickTools=()=>section('<div class="quick-inner"><div><div class="eyebrow">Outils gratuits</div><h2>Faites vos calculs en dirhams</h2></div>'+map(tools,t=>link(toolLink(t),icon(t[5],23)+'<span>'+t[1]+'</span><b>↗</b>','tool-shortcut'))+'</div>','quick')
const consultant=()=>kit('Votre activité','Quel tarif pour votre prochaine mission ?',tools.slice(0,2))+section('<div class="split">'+photo('data')+'<div>'+head('Premier échange','Posez le périmètre avant le prix','Une mission de reporting peut aller de la mise en forme d’un écran à la reprise de plusieurs années de données. Faites préciser les sources, les corrections attendues et la personne chargée de valider les chiffres.')+list(['Définissez une première livraison observable.','Séparez les jours de production des réunions et des déplacements.','Prévoyez une démonstration et la remise de la documentation.'])+link('/ressources/fiche-mission','Préparer ma fiche de mission','link')+'</div></div>')+section(head('Modes de collaboration','Quel cadre pour vos livrables ?')+cards([['Au temps passé','La priorité peut évoluer. Fixez une enveloppe de jours, un point de suivi et une règle pour valider la charge supplémentaire.','chart'],['Au forfait','Le résultat doit être décrit à l’avance. Détaillez le contenu du lot, les tests de réception et le traitement des demandes de changement.','file'],['Par étapes','Le périmètre reste à préciser. Commencez par un diagnostic ou un prototype et décidez de la suite à partir de la démonstration.','layers']]),'soft')+section(head('Questions de consultants','Préparer une estimation')+questions(toolQuestions.slice(0,4))+link('/ressources','Voir les fiches et les guides','link'),'','narrow')
const sectorPage=()=>section('<div class="grid two">'+map(sectorCases,([name,h,p,test,key])=>'<article class="sheet"><div class="eyebrow">'+name+'</div><h2>'+h+'</h2><p>'+p+'</p><h3>Test de réception</h3><p>'+test+'</p>'+link('/services/'+key,services.find(s=>s[0]===key)[1]+' →','link')+'</article>')+'</div>','sectors-page')
const printSheet=slug=>{
 const [,who,sub,items]=templates.find(t=>t[0]===slug)
 return section('<article class="sheet paper"><div class="eyebrow">'+who+'</div><h2>'+sub+'</h2><p>Imprimez la fiche ou enregistrez-la au format PDF depuis le menu d’impression. Complétez ensuite chaque rubrique hors ligne.</p>'+map(items,(x,i)=>'<div class="paper-line"><strong>'+(i+1)+'. '+x+'</strong></div>')+'<div class="actions"><button class="btn" id="print">Imprimer ou enregistrer en PDF</button>'+link('/ressources','Toutes les ressources','link')+'</div></article>','soft worksheet','narrow')
}
export function getRoutes(data={}){
 const r={...routes,...portals}
 for(const [key,title,,desc,,,locked] of services)if(!locked||data.flags?.includes(key))r['/services/'+key]=[title,desc]
 for(const j of data.jobs||[])r['/offres-emploi/'+j.slug]=[j.title,j.description]
 for(const j of allPosts(data))r['/blog/'+j.slug]=[j.title,j.summary]
 for(const [p,v] of Object.entries(data.pages||{}))if(r[p])r[p]=[v.title,v.description,v.meta||v.title+' | Digitalio Maroc']
 return r
}
export function render(path,data={}){
 const pages=getRoutes(data), jobs=data.jobs||[], posts=allPosts(data)
 if(!Object.hasOwn(pages,path))path='/404'
 const [title,desc,meta]=pages[path], current=path.split('/').pop()
 const active=services.filter(([s])=>pages['/services/'+s])
 const nav=(a,t)=>`<a href="${a}"${a===path?' aria-current="page"':''}>${t}</a>`
 const menu=(t,s)=>`<details><summary>${t}${icon('down',15)}</summary><div class="drop">${s}</div></details>`
 const serviceLinks=map(active,([key])=>nav('/services/'+key,esc(pages['/services/'+key][0])))
 const ui=data.ui||{},ctaText=(k,t)=>esc(ui[k]||t)
 const header=`<header><div class="bar wrap">${logo}<nav id="nav" aria-label="Navigation principale">${nav("/","Accueil")}${menu(ctaText("services","Services"),nav("/services","Vue d’ensemble")+serviceLinks+nav("/expertises","Expertises")+nav("/secteurs","Secteurs"))}${nav("/entreprises",ctaText("entreprises","Entreprises"))}${nav("/consultants","Consultants")}${nav("/candidats",ctaText("candidats","Candidats"))}${menu("Simulateurs",nav("/simulateurs","Tous les simulateurs")+map(tools,t=>nav(toolLink(t),t[1])))}${menu("Ressources",nav("/ressources","Guides et fiches")+nav("/blog","Blog")+nav("/faq","Questions fréquentes")+nav("/a-propos","À propos de Digitalio")+nav("/notre-methode","Notre méthode"))}</nav>${btn('/contact',ctaText('contact','Contact'),'chat')}<button id="menu" aria-label="Menu" aria-controls="nav" aria-expanded="false">${icon('menu',27)}</button></div></header>`
 const footer=`<footer><div class="wrap"><div><div>${logo}<p>Conseil IT, talents et transformation digitale au Maroc.</p><address>${address}</address>${ui.coord?'<p>'+esc(ui.coord)+'</p>':''}</div>${map([['Digitalio','/a-propos','/notre-methode','/services','/secteurs','/expertises','/blog','/contact'],['Accès rapide','/entreprises','/consultants','/simulateurs','/candidats','/offres-emploi','/ressources','/faq'],['Informations','/mentions-legales','/confidentialite','/cookies','/cgu','/protection-candidats']],([label,...links])=>`<div><h3>${label}</h3>${map(links,a=>link(a,esc(pages[a][0])))}</div>`)}</div><div class="bottom"><span>© ${new Date().getFullYear()} Digitalio Maroc</span><span>Version de démonstration · Collecte réelle désactivée</span></div></div></footer>`
 const cta=section(`<h2>Construisons ensemble votre prochain projet.</h2><div class="actions">${btn('/entreprises/deposer-un-besoin','Transmettre mon besoin','case')}${btn('/deposer-cv','Déposer mon CV','file',true)}${btn('/contact','Échanger avec Digitalio','chat',true)}</div>`,'ink')
 const serv=section(`<div class="row section-head"><div><div class="eyebrow">Nos services</div><h2>Des solutions IT pour vos projets</h2></div><p>Nous partons de vos enjeux métiers pour identifier les compétences nécessaires et vous accompagner jusqu’à la mise en œuvre.</p></div><div class="grid">${map(active,([s,,i])=>{const [t,p]=pages['/services/'+s];return link('/services/'+s,`${tile(i)}<h3>${esc(t)}</h3><p>${esc(p)}</p><span class="link">Découvrir le service</span>`,'card')})}</div>`)
 const jobBlock=section(`<div class="row section-head"><div><div class="eyebrow">Carrières</div><h2>Offres d’emploi récentes</h2></div>${link('/offres-emploi','Toutes les offres','link')}</div>`+jobsList(jobs.slice(0,3)),'soft')
 const commitment=section(head('Nos engagements','Pourquoi Digitalio ?')+cards(promises))
 const locations=section('<div class="split"><div>'+head('Présence au Maroc','De Marrakech à Casablanca','Digitalio est basée à Marrakech. Nous accompagnons en priorité les projets à Marrakech et Casablanca, avec des ateliers et des points de suivi adaptés à l’organisation de chaque équipe.')+link('/a-propos','Connaître Digitalio','link')+'</div>'+photo('marrakech')+'</div>','city')
 const crumbs=path.startsWith('/simulateurs/')?['/simulateurs']:path.startsWith('/ressources/')?['/ressources']:path.startsWith('/services/')?['/services']:path.startsWith('/entreprises/')?['/entreprises']:path.startsWith('/offres-emploi/')?['/offres-emploi']:path.startsWith('/blog/')?['/blog']:[]
 const trail=['/',...crumbs,path]
 const intro=section(`<div class="crumb">${map(trail.slice(0,-1),p=>link(p,p==='/'?'Accueil':p==='/simulateurs'?'Simulateurs':esc(pages[p][0]))+' / ')}${esc(tools.find(t=>toolLink(t)===path)?.[1]||title)}</div><h1>${esc(title)}</h1><p>${esc(desc)}</p>`,'intro')
 let body=intro,schema=[]
 if(path==='/'){
 const headline=data.pages?.['/']?esc(title):'Connectons les<br><em>talents</em> aux <em>ambitions</em><br>des entreprises<b>.</b>'
 body=section(`<div><div class="eyebrow">Talents <i></i> Technologie <i></i> Performance</div><h1>${headline}</h1><p>${data.pages?.['/']?esc(desc):'Digitalio accompagne les entreprises marocaines dans leurs enjeux de compétences, d’expertise technologique et de transformation digitale.'}</p><div class="actions">${btn('/entreprises',ctaText('company','Je suis une entreprise'),'case')}${btn('/candidats',ctaText('candidate','Je suis un candidat'),'users',true)}</div><div class="hero-extra">${link('/simulateurs',icon('chart',19)+'Faire une simulation','link')}${link('/expertises',icon('compass',19)+ctaText('domains','Découvrir nos expertises'),'link')}</div></div><div class="photo"><img src="${esc(data.hero||'/equipe.webp')}" width="1536" height="1024" fetchpriority="high" alt="Deux professionnels échangent autour d’un projet informatique"><span class="location">${icon('pin')} Casablanca · Marrakech</span></div>`,'hero')+quickTools()+pathCards()+serv+reading(posts)+section(head('Technologies et métiers','Nos domaines d’expertise','Nos spécialités cibles, sous réserve de disponibilité des compétences pour chaque projet.')+cards(data.domains||domains))+jobBlock+commitment+section(`<h2>Nos secteurs d’intervention</h2><div class="pills">${map(sectors,z=>`<span class="pill">${z}</span>`)}</div>`+link('/secteurs','Explorer les cas par secteur →','link'),'soft')+locations+cta
 schema=[{'@type':'Organization',name:'Digitalio',legalName:'Digitalio SARL',url:base,areaServed:'MA',address:{'@type':'PostalAddress',streetAddress:company.street,addressLocality:company.city,addressCountry:'MA'}},{'@type':'WebSite',url:base,name:'Digitalio Maroc',inLanguage:'fr-MA'}]
 }else if(path==='/simulateurs')body+=section(toolsGrid())+section(head('Mode d’emploi','Comparer deux hypothèses')+list(['Choisissez un outil et remplacez les valeurs d’exemple.','Cliquez sur « Comparer un scénario » pour conserver la première estimation.','Ajustez une hypothèse et imprimez le résultat avec sa référence.'])+questions(toolQuestions),'soft','narrow')
 else if(path.startsWith('/simulateurs/'))body+=toolBody(tools.find(t=>t[0]===current))
 else if(path==='/consultants')body+=consultant()
 else if(path==='/services')body+=serv+kit('Planification','Évaluer votre projet',tools.slice(2))+cta
 else if(path==='/secteurs')body+=sectorPage()+cta
 else if(path.startsWith('/ressources/'))body+=printSheet(current)
 else if(path==='/a-propos')body+=section(head('Notre approche','Les métiers au cœur de chaque décision','Nous réunissons les personnes qui utilisent l’outil et celles qui le développent. Ensemble, elles identifient les blocages, testent les solutions et choisissent ce qui mérite d’être déployé.')+btn('/notre-methode','Notre méthode'),'','narrow')+section('<div class="split">'+photo('marrakech')+'<div>'+head('Ancrage local','Une entreprise de services numériques à Marrakech','Digitalio travaille sur les liens entre les outils de gestion, les équipes et les données. À Marrakech comme à Casablanca, une mission commence par une question concrète. Où une commande se perd-elle ? Quel rapport demande encore une reprise manuelle ?')+'<p>Le propriétaire du site, '+company.owner+', présente ici les domaines d’intervention de Digitalio et des guides pratiques à destination des entreprises et des professionnels de l’informatique.</p>'+link('/mentions-legales','Informations sur la société','link')+'</div></div>','soft case-study')+commitment+cta
 else if(path==='/notre-methode')body+=section(cards([['Cadrage','Nous réunissons les parties prenantes pour définir le problème, le périmètre et les critères de réussite.','compass'],['Conception','Nous traduisons les besoins en parcours, en architecture et en priorités de réalisation.','layers'],['Prototype','Un premier scénario est testé sur des données de démonstration avant les développements complets.','code'],['Réalisation','Chaque lot est présenté aux utilisateurs et ajusté à partir de leurs retours.','tools'],['Recette','Nous vérifions les parcours, les accès et les cas d’erreur avec vos équipes.','shield'],['Transmission','Documentation, formation et bilan vous permettent de reprendre la main.','users']]))+cta
 else if(path==='/expertises')body+=section(cards(data.domains||domains))+serv+cta
 else if(path==='/entreprises'||path==='/contact'||path==='/candidats'){
 let cand=path==='/candidats'
 let opts=cand?['/offres-emploi','/candidature-spontanee','/deposer-cv']:path==='/contact'?['/contact/message','/entreprises/rendez-vous','/candidats']:['/entreprises/deposer-un-besoin','/entreprises/rendez-vous','/entreprises/partenariat',...(data.flags?.includes('recrutement-it')?['/entreprises/deposer-une-offre']:[])]
 if(path==='/entreprises')body+=kit('Avant le premier échange','Quel investissement pour votre projet ?',tools.slice(2))
 if(cand)body+=section('<div class="grid">'+map([['/offres-emploi','Explorer les offres','Consultez les postes ouverts et leurs critères de sélection.','case'],['/blog/'+guides[1].slug,'Préparer mon CV','Présentez une réalisation technique avec un exemple avant et après.','file'],['/ressources/fiche-entretien','Préparer un entretien','Imprimez les six questions à travailler avant votre rendez-vous.','chat']],([a,t,p,i])=>link(a,tile(i)+'<h3>'+t+'</h3><p>'+p+'</p><span class="link">Découvrir →</span>','card'))+'</div>')
 if(!cand)body+=section(`<div class="grid">${map(opts,(p,i)=>link(p,tile(['case','chat','file','users'][i])+`<h3>${esc(pages[p][0])}</h3><p>${esc(pages[p][1])}</p><span class="link">${forms[p]?'Découvrir le formulaire':'Découvrir'}</span>`,'card'))}</div>`)
 if(cand)body+=jobBlock+section(head('Travail indépendant','Vous préparez une mission de conseil ?','Retrouvez les simulateurs de revenu et de tarif journalier ainsi que la fiche de préparation de mission.')+link('/consultants','Espace consultants →','link'),'','narrow')+section('<div class="split">'+photo('cv')+'<div>'+head('Se préparer','Un CV qui montre vos réalisations')+list(['Décrivez le contexte de chaque mission.','Nommez les technologies réellement utilisées.','Distinguez votre contribution de celle de l’équipe.'])+link('/blog/'+guides[1].slug,'Consulter le guide CV','link')+'</div></div>')
 else if(path==='/entreprises')body+=section('<div class="split">'+photo('pilotage')+'<div>'+head('Collaboration','Comment avancer ensemble ?')+list(tracks[0])+link('/blog/'+guides[0].slug,'Comparer les propositions IT','link')+'</div></div>','soft')+serv
 else body+=locationInfo+section(head('Avant de nous contacter','Questions fréquentes')+questions((data.faq||faq).slice(0,3)),'','narrow')
 }else if(path.startsWith('/services/')){
 const item=active.find(a=>a[0]===current)
 body+=section(`<div class="split"><div>${tile(item[2])}<h2>Votre objectif</h2><p class="big">${item[4]}</p><div class="actions">${btn('/entreprises/deposer-un-besoin','Transmettre mon besoin')}</div></div><div class="sheet"><h3>Notre intervention</h3>${list(item[5].split('|'))}${link('/notre-methode','Découvrir notre méthode','link')}</div></div>`)+example(current)+section(head('Préparer votre projet','Par où commencer ?')+questions((data.faq||faq).slice(0,3))+link('/simulateurs/budget-projet','Calculer un budget prévisionnel →','link'),'','narrow')+cta
 schema.push({'@type':'Service',name:title,description:desc,areaServed:'MA',provider:{'@type':'Organization',name:'Digitalio'}})
 }else if(path==='/faq')body+=section(map([...(data.faq||faq),...toolQuestions],([q,a])=>`<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`),'','narrow')+cta
 else if(path==='/ressources')body+=section(head('À imprimer','Vos fiches de préparation')+fileGrid())+kit('Estimations en dirhams','Vos outils de calcul',tools)+section(`<div class="grid two"><article class="sheet"><h2>Cadrer un projet IT</h2>${list(['Décrivez une difficulté avec un exemple de terrain.','Identifiez les utilisateurs et leurs outils.','Définissez un résultat observable et une échéance.','Listez les contraintes de sécurité et les dépendances.'])}${link('/entreprises','Parcours entreprise','link')}</article><article class="sheet"><h2>Relire son CV</h2>${list(['Indiquez le métier visé et votre disponibilité.','Décrivez chaque mission et le rôle que vous avez joué.','Retirez les données sensibles ou confidentielles.','Vérifiez les liens, le format et la taille du fichier.'])}${link('/candidats','Parcours candidat','link')}</article></div><button class="btn out" id="print" style="margin-top:22px">Imprimer les fiches</button>`)+reading(posts)
 else if(path==='/blog'){
 body+=section(storyCards(posts),'blog-index')+quickTools()
 schema.push({'@type':'Blog',name:title,url:base+path,inLanguage:'fr-MA',blogPost:posts.map(a=>({'@type':'BlogPosting',headline:a.title,url:base+'/blog/'+a.slug}))})
 }
 else if(path.startsWith('/blog/')){
 let post=posts.find(p=>p.slug===current)
 body+=post.sections?articleBody(post)+reading(posts.filter(a=>a.slug!==current),'À lire aussi'):section(map(post.body.split('\n'),l=>`<p>${esc(l)}</p>`),'','narrow prose')
 schema.push({'@type':'Article',headline:title,description:desc,articleSection:post.category,inLanguage:'fr-MA',image:base+'/'+(post.image||'equipe')+'.webp',mainEntityOfPage:base+path,datePublished:post.published,author:{'@type':'Organization',name:'Digitalio',url:base+'/a-propos'},publisher:{'@type':'Organization',name:'Digitalio'}})
 }else if(path==='/offres-emploi'){
 body+=section(`<form id="filters" class="sheet filters"><label>Recherche par mot-clé<input type="search" name="q" placeholder="Poste, référence, compétence…"></label><div class="grid">${map(Object.entries({city:'Ville',field:'Métier',tech:'Technologie',experience:'Expérience',contract:'Contrat',mode:'Mode de travail'}),([key,t])=>`<label>${t}<select name="${key}"><option value="">Tous les choix</option>${map([...new Set(jobs.flatMap(j=>j[key].split(',').map(z=>z.trim())))],z=>`<option>${esc(z)}</option>`)}</select></label>`)}<label>Trier par date<select name="order"><option value="desc">Plus récentes</option><option value="asc">Plus anciennes</option></select></label></div><button class="btn out" type="reset">Effacer les filtres</button></form><div id="results" aria-live="polite">${jobsList(jobs.slice(0,6))}</div><div id="pager" class="actions"></div>`)
 }else if(path.startsWith('/offres-emploi/')){
 let j=jobs.find(j=>j.slug===current)
 body+=section(`<h2>${esc(j.city)} · ${esc(j.contract)}</h2>${list(['Référence '+j.ref,j.company||'Digitalio',j.mode,j.experience,j.tech,j.salary||'Salaire non communiqué','Publication '+j.published.slice(0,10),'Clôture '+j.expires])}${map([['Missions',j.missions],['Compétences',j.skills],['Formation',j.training]],([k,v])=>`<h3>${k}</h3><p>${esc(v)}</p>`)}<div class="actions">${btn('/deposer-cv?offre='+esc(current),'Postuler')}<button class="btn out" id="share">Partager</button></div>`,'','narrow prose')
 if(data.production&&j.verified&&!j.demo)schema.push({'@type':'JobPosting',title,description:[desc,j.missions,j.skills].join(' '),datePosted:j.published,validThrough:j.expires,hiringOrganization:{'@type':'Organization',name:j.company||'Digitalio'},jobLocation:{'@type':'Place',address:{'@type':'PostalAddress',addressCountry:'MA',addressLocality:j.city}}})
 }else if(path==='/candidature-confirmation'){
 const ok=!!data.receipt
 body=section(`<div class="eyebrow">Espace candidats · Démonstration</div><h1>${ok?'Candidature de test enregistrée':'Suivi de candidature'}</h1><p>${ok?'Votre référence de démonstration est <strong>'+esc(data.receipt)+'</strong>. Le dossier fictif est disponible dans le tableau de bord RH. Aucune candidature réelle et aucun e-mail n’ont été envoyés.':'Aucune confirmation récente dans ce navigateur. Une référence apparaît ici pendant dix minutes après un dépôt de test réussi.'}</p><div class="actions">${btn('/candidats','Espace candidats','users')}${btn('/offres-emploi','Consulter les offres','case',true)}</div>`,'intro')
 }else if(forms[path])body+=section(formHTML(forms[path][1],data),'','narrow')
 else if(path==='/mentions-legales')body+=legalInfo
 else if(path==='/cookies')body+=section(hostDetails,'','narrow prose')
 else if(path==='/confidentialite'||path==='/protection-candidats')body+=section(`${hostDetails}<h2>Vos données et vos droits</h2><p>Digitalio prévoit de traiter les informations utiles à votre demande pour y répondre et en suivre l’avancement. Vous pourrez demander l’accès à vos données, leur rectification et exercer votre droit d’opposition dans les conditions applicables.</p><p>Pour toute question, vous pouvez écrire à Digitalio SARL, ${address}. Avant l’ouverture des dépôts, Digitalio précisera les durées de conservation, les destinataires, les modalités d’exercice des droits et les formalités applicables auprès de la CNDP.</p>`,'','narrow prose')
 else body+=section(btn('/','Retour à l’accueil'))
 if(path!=='/'&&path!=='/404')schema.push({'@type':'BreadcrumbList',itemListElement:trail.map((p,i)=>({'@type':'ListItem',position:i+1,name:i?pages[p][0]:'Accueil',item:base+p}))})
 return {html:header+'<main>'+body+'</main>'+footer,title:meta||title+' | Digitalio Maroc',desc,schema,path}
}
