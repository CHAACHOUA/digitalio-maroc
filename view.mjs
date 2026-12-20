import {retiredForms} from './catalog.mjs'
import {contactReady,recipient,subject} from './contact-config.mjs'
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
const empty=(t,p,i='case')=>`<div class="empty">${tile(i)}<h2>${t}</h2><p>${p}</p></div>`
export const base=process.env.DIGITALIO_SITE_ORIGIN==='https://e-digitalio.com'?'https://e-digitalio.com':'https://digitalio-maroc.vercel.app'
import {guides,examples,captions,company} from './editorial.mjs'
const address=[company.street,company.city,company.country].join(', ')
const allPosts=data=>[...(data.posts||[]),...[...guides].reverse().filter(a=>!(data.posts||[]).some(b=>b.slug===a.slug))]
const photo=(key,lazy=true)=>'<img class="story-image" src="/'+key+'.webp" width="1280" height="720" alt="'+esc(captions[key])+'" '+(lazy?'loading="lazy"':'fetchpriority="high"')+' decoding="async">'
const storyCards=posts=>'<div class="journal">'+map(posts,a=>link('/blog/'+esc(a.slug),'<span class="journal-cat">'+esc(a.category)+'</span><div><h3>'+esc(a.title)+'</h3><p>'+esc(a.summary)+'</p></div><b aria-hidden="true">→</b>','journal-line'))+'</div>'
const reading=(all,title='Guides pratiques')=>section('<div class="row section-head"><div><div class="eyebrow">À lire</div><h2>'+title+'</h2></div>'+link('/blog','Tous les articles','link')+'</div>'+storyCards(all.slice(0,3)),'soft')
const directEmail=link('mailto:'+recipient+'?subject='+encodeURIComponent(subject),recipient,'link')
const contactPage=(title,desc,automatic=false)=>section(`
 <div class="contact-heading">
  <div class="crumb">${link('/','Accueil')} / Contact</div>
  <h1>${esc(title)}<b>.</b></h1>
  <p>${esc(desc)}</p>
 </div>
 <form id="contact-form" method="dialog" aria-label="Contacter Digitalio" aria-describedby="contact-info" data-delivery="${automatic?'server':'mail'}" data-to="${recipient}" data-subject="${subject}">
  <p id="contact-info">${automatic?'Digitalio utilisera vos coordonnées pour répondre à votre demande.':'Ce formulaire prépare votre e-mail. Vous pourrez le relire et l’envoyer depuis votre messagerie.'} ${link('/confidentialite','Confidentialité','link')}</p>
  <div class="contact-fields">
   <label class="wide">Vous êtes
    <select required name="profile">
     <option value="" selected disabled>Choisissez votre profil</option>
     <option>Consultant</option><option>Entreprise</option><option>Partenaire</option><option>Autre</option>
    </select>
   </label>
   <label>Prénom<input required type="text" name="first" maxlength="80"></label>
   <label>Nom<input required type="text" name="last" maxlength="80"></label>
   <label>E-mail<input required type="email" name="email" maxlength="254" inputmode="email" autocapitalize="off" spellcheck="false"></label>
   <label><span>Téléphone <small>(facultatif)</small></span><input type="tel" name="phone" maxlength="26" inputmode="tel"></label>
   <label class="wide"><span>Nom de l’entreprise <small>(facultatif)</small></span><input type="text" name="company" maxlength="150"></label>
   <label class="wide">Message<textarea required name="message" rows="3" maxlength="2000" placeholder="Décrivez votre demande en quelques mots…"></textarea></label>
  </div>
  <div class="trap" aria-hidden="true"><label>Ne pas remplir<input autocomplete="off" tabindex="-1" type="text" data-trap></label></div>
  <button type="submit" class="btn" disabled>${icon('chat',19)}${automatic?'Envoyer mon message':'Ouvrir ma messagerie'}</button>
  <noscript>Vous pouvez écrire directement à ${directEmail}.</noscript>
  <div hidden id="mail-backup"><p>Si votre messagerie ne s’ouvre pas, copiez le texte ci-dessous et envoyez-le à ${directEmail} avec l’objet <strong>${subject}</strong>.</p><label>Votre e-mail prêt à copier<textarea rows="6" readonly></textarea></label></div>
  <p class="contact-status" role="status" tabindex="-1"></p>
 </form>
 <div class="contact-place">
  ${photo('marrakech',false)}
  <address>${icon('pin',22)}<div><strong>Digitalio SARL</strong><br>${esc(company.street)}<br>Marrakech, Maroc</div></address>
  <div class="contact-mail">${directEmail}</div>
 </div>`,'contact-page','contact-layout')
const hostDetails='<h2>Hébergement du site</h2><p>Vercel Inc. héberge les pages publiques de Digitalio. Lors de la consultation, Vercel peut traiter des informations techniques comme l’adresse IP, le type d’appareil et la page demandée pour acheminer les requêtes et protéger le service.</p><p><a class="link" href="https://vercel.com/legal/privacy-notice">Consulter la politique de confidentialité de Vercel</a></p>'
const legalInfo=section('<div class="legalgrid"><div><div class="eyebrow">Éditeur du site</div><h2>Digitalio SARL</h2><dl>'+map([['Dénomination',company.name],['Forme juridique',company.legal],['Capital social',company.capital],['Adresse',address],['Propriétaire du site',company.owner]],([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>')+'</dl></div><div>'+hostDetails+'<h2>Contenus et illustrations</h2><p>Les guides sont publiés par Digitalio. Les situations présentées sont des exemples pédagogiques. Les images générées illustrent les sujets abordés et ne représentent ni les locaux ni les membres de l’équipe.</p>'+link('/confidentialite','Protection des données','link')+'</div></div>','','legal')
const articleBody=a=>section('<article class="reader"><div class="byline"><span>'+esc(a.category)+'</span> · Digitalio · <time datetime="'+a.published+'">'+new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'}).format(new Date(a.published))+'</time></div>'+workSample(a.sample||a.image)+map(a.sections,([h,...paragraphs])=>'<h2>'+esc(h)+'</h2>'+map(paragraphs,p=>'<p>'+esc(p)+'</p>'))+'<aside class="recap"><h2>À vérifier</h2>'+list(a.check)+'</aside>'+(a.sample==='diagnostic'?'<p>'+link('/profils/analyste-bi','Consulter la fiche du consultant BI','link')+'</p>':'')+(a.reference?'<p>'+link(a.reference[1],esc(a.reference[0]),'link')+'</p>':'')+'<div class="actions">'+btn(a.next,a.cta)+link('/blog','Retour au blog','link')+'</div></article>','article')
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
const quickTools=()=>section('<div class="quick-inner"><div><div class="eyebrow">TJM et budget</div><h2>Simulateurs en dirhams</h2></div>'+map(tools,t=>link(toolLink(t),icon(t[5],23)+'<span>'+t[1]+'</span>','tool-shortcut'))+'</div>','quick')
const consultant=()=>kit('Votre activité','Quel tarif pour votre prochaine mission ?',tools.slice(0,2))+section('<div class="split">'+workSample('data')+'<div>'+head('Premier échange','Posez le périmètre avant le prix','Une mission de reporting peut aller de la mise en forme d’un écran à la reprise de plusieurs années de données. Faites préciser les sources, les corrections attendues et la personne chargée de valider les chiffres.')+list(['Définissez une première livraison observable.','Séparez les jours de production des réunions et des déplacements.','Prévoyez une démonstration et la remise de la documentation.'])+link('/ressources/fiche-mission','Préparer ma fiche de mission','link')+'</div></div>')+section(head('Modes de collaboration','Quel cadre pour vos livrables ?')+cards([['Au temps passé','La priorité peut évoluer. Fixez une enveloppe de jours, un point de suivi et une règle pour valider la charge supplémentaire.','chart'],['Au forfait','Le résultat doit être décrit à l’avance. Détaillez le contenu du lot, les tests de réception et le traitement des demandes de changement.','file'],['Par étapes','Le périmètre reste à préciser. Commencez par un diagnostic ou un prototype et décidez de la suite à partir de la démonstration.','layers']]),'soft')+section(head('Questions de consultants','Préparer une estimation')+questions(toolQuestions.slice(0,4))+link('/ressources','Voir les fiches et les guides','link'),'','narrow')
const sectorPage=()=>section('<div class="grid two">'+map(sectorCases,([name,h,p],i)=>{
 const role=roles.find(r=>r.slug===['cybersecurite','analyste-bi','erp','back-end','product-owner','cloud-devops','full-stack','architecte-si'][i])
 return '<article class="sheet"><div class="eyebrow">'+name+'</div><h2>'+h+'</h2><p>'+p+'</p><h3>Profil à envisager</h3>'+link(profileUrl(role),role.name+' →','link')+'<p>'+role.mission+'</p></article>'
})+'</div>','sectors-page')
const printSheet=slug=>{
 const [,who,sub,items]=templates.find(t=>t[0]===slug)
 return section('<article class="sheet paper"><div class="eyebrow">'+who+'</div><h2>'+sub+'</h2><p>Imprimez la fiche ou enregistrez-la au format PDF depuis le menu d’impression. Complétez ensuite chaque rubrique hors ligne.</p>'+map(items,(x,i)=>'<div class="paper-line"><strong>'+(i+1)+'. '+x+'</strong></div>')+'<div class="actions"><button class="btn" id="print">Imprimer ou enregistrer en PDF</button>'+link('/ressources','Toutes les ressources','link')+'</div></article>','soft worksheet','narrow')
}
import {roles} from './profils.mjs'
const profileUrl=r=>'/profils/'+r.slug
const jobKeywords=r=>esc([r.name,r.family,...r.skills].join(' '))
const skillPills=r=>'<div class="skills">'+map(r.skills,s=>'<span>'+esc(s)+'</span>')+'</div>'
const explore=(items=roles)=>section('<div class="row section-head"><div><div class="eyebrow">Profils IT</div><h2>Chercher par métier ou compétence</h2></div><p>Chaque fiche précise les tâches à confier et les questions à poser en entretien. Ces exemples de métiers ne signalent aucune disponibilité.</p></div><div class="role-finder"><label class="role-query">'+icon('compass',22)+'<input type="search" aria-label="Rechercher un profil IT" placeholder="Métier ou compétence, par exemple SAP" autocomplete="off"></label><div class="role-filter">'+map(['Tous',...new Set(items.map(x=>x.family))],(s,i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+s+'</button>')+'</div><p role="status" class="role-count">'+items.length+' fiches métiers</p><div class="role-grid">'+map(items,r=>'<a class="role-card" data-family="'+esc(r.family)+'" data-match="'+jobKeywords(r)+'" href="'+profileUrl(r)+'">'+icon(r.icon,21)+'<div><h3>'+esc(r.name)+'</h3><span>'+esc(r.skills.slice(0,3).join(' · '))+'</span></div><b aria-hidden="true">→</b></a>')+'</div><button hidden class="clear-search">Effacer les filtres</button></div>','finder-section')
const selectOptions=arr=>map(arr,x=>'<option>'+esc(x)+'</option>')
const brief=(initial=roles[0])=>section('<div class="brief" data-brief><div class="brief-fields"><div class="eyebrow">Pour les entreprises</div><h2>Quel profil recherchez-vous ?</h2><p>Choisissez vos critères pour préparer une fiche de mission à partager avec votre équipe.</p><label>Métier<select name="role">'+map(roles,r=>'<option '+(r===initial?'selected ':'')+'value="'+r.slug+'" data-what="'+esc(r.mission)+'" data-tools="'+esc(r.skills.join(', '))+'">'+esc(r.name)+'</option>')+'</select></label><div class="brief-grid">'+map([['Niveau attendu',['Confirmé','Junior','Senior','Expert','À définir']],['Lieu',['Agadir','Casablanca','Fès','Kénitra','Marrakech','Meknès','Oujda','Rabat','Salé','Tanger','Tétouan','À distance']],['Organisation',['Hybride','Sur site','Télétravail','À définir']],['Durée prévue',['3 mois','6 mois','12 mois','Moins d’un mois','1 mois','Plus de 12 mois','À définir']],['Démarrage',['À convenir','Sous un mois','Dans 1 à 3 mois','Dans plus de 3 mois']],['Nombre de profils',['1','2','3','4','5','Plus de 5']]],([k,options])=>k==='Lieu'?'<label>Ville ou lieu<input type="text" data-place list="villes" maxlength="80" placeholder="Ville au Maroc"><datalist id="villes">'+selectOptions(options)+'</datalist></label>':'<label>'+k+'<select>'+selectOptions(options)+'</select></label>')+'</div></div><div class="brief-result"><div class="eyebrow">Aperçu de la mission</div><div class="brief-text" aria-live="polite"><h3>'+esc(initial.name)+'</h3><p>'+esc(initial.mission)+'</p></div><div class="actions"><button type="button" class="btn" data-download>Télécharger ma fiche</button><button type="button" class="copy-brief">Copier</button></div><span class="copy-state" role="status"></span><p class="quiet">Créée dans votre navigateur. Aucune demande n’est transmise à Digitalio.</p></div></div>','brief-block')
const profilePage=r=>section('<div class="split"><div>'+head(r.family,'Quand faire appel à ce profil ?',r.context)+skillPills(r)+'<p class="quiet">Ces outils sont des exemples. La disponibilité d’un consultant reste à vérifier.</p></div><div class="sheet role-proof">'+tile(r.icon)+'<h2>À demander en entretien</h2><p>'+esc(r.question)+'</p><h3>Éléments à examiner</h3><p>'+esc(r.proof)+'</p>'+link('/ressources/fiche-entretien','Préparer un entretien →','link')+'</div></div>','role-intro')+(['analyste-bi','data-engineer'].includes(r.slug)?section(link('/blog/data-engineer-ou-consultant-bi','Data engineer ou consultant BI, qui choisir ?','link'),'fast-links'):'')+brief(r)+section(head('Métiers proches','Comparer les responsabilités')+'<div class="grid">'+map(roles.filter(a=>a.family===r.family&&a!==r).slice(0,3),a=>link(profileUrl(a),tile(a.icon)+'<h3>'+esc(a.name)+'</h3><p>'+esc(a.mission)+'</p>','card'))+'</div>')
const methodSteps=[
 ['Définir la mission','Quelle tâche la personne devra-t-elle mener en autonomie dès le premier mois ? Nommez aussi son interlocuteur et les décisions qui lui reviendront.','compass'],
 ['Distinguer les compétences','Séparez les outils indispensables des connaissances que la personne pourra acquérir. Préparez une situation pour tester chaque exigence.','file'],
 ['Évaluer sur un cas concret','Demandez comment la personne a traité une difficulté comparable. Faites préciser sa contribution, les choix écartés et les résultats observés.','chat'],
 ['Préparer l’arrivée','Identifiez la personne qui accompagne les premiers jours, les accès nécessaires et la première tâche à réaliser en binôme.','users'],
 ['Faire le point','Fixez une date pour revoir la charge, les échanges avec l’équipe et les obstacles à lever.','check'],
 ['Organiser la passation','Choisissez ce qui doit rester dans l’équipe en fin de mission, puis faites tester la documentation par un collègue.','layers']
]
const formats=()=>section(head('Organisation de la mission','De quel type de renfort avez-vous besoin ?')+cards([
 ['Expertise ponctuelle','Une décision technique attend un avis extérieur. Précisez la question à trancher et la personne qui prendra le relais.','compass'],
 ['Mission longue','Un expert suit plusieurs étapes aux côtés de vos équipes. Convenez du rythme de présence et des responsabilités sur la durée.','users'],
 ['Renfort d’équipe','Une échéance mobilise plusieurs métiers. Répartissez les priorités entre vos collaborateurs et les profils complémentaires.','layers']
])+link('/simulateurs/budget-projet','Estimer le budget de la mission →','link formats-link'),'soft')

const directLabels={
 '/':'Accueil','/expertises':'Toutes les fiches métiers','/services':'Domaines d’intervention','/secteurs':'Secteurs d’activité','/entreprises':'Espace entreprises','/candidats':'Espace candidats','/consultants':'Espace consultants','/a-propos':'Qui sommes-nous ?','/notre-methode':'Notre méthode','/simulateurs':'Tous les simulateurs','/blog':'Le blog','/ressources':'Toutes les ressources','/contact':'Contact','/faq':'Questions fréquentes','/entreprises/deposer-un-besoin':'Décrire mon besoin','/entreprises/deposer-une-offre':'Fiche de poste','/deposer-cv':'Dépôt de CV','/candidature-confirmation':'Suivi de candidature','/ressources/brief-projet':'Fiche de besoin IT','/ressources/fiche-mission':'Fiche de mission','/ressources/fiche-entretien':'Préparer un entretien',
 ...Object.fromEntries(tools.map(t=>[toolLink(t),t[1]]))
}
function menuGroups(pages,path){
 const available=Object.keys(pages).filter(p=>p!=='/404')
 const shortcuts=[
  ['Entreprises',['/entreprises','/entreprises/deposer-un-besoin','/entreprises/deposer-une-offre','/ressources/brief-projet']],
  ['Talents',['/consultants','/candidats','/offres-emploi','/candidature-spontanee','/deposer-cv','/candidature-confirmation','/ressources/fiche-mission','/ressources/fiche-entretien']],
  ['Simulateurs',available.filter(p=>p.startsWith('/simulateurs'))],
  ['Digitalio',['/','/plan-du-site','/a-propos','/notre-methode','/secteurs','/contact','/faq']],
  ['Profils IT',['/expertises',...available.filter(p=>p.startsWith('/profils/'))]],
  ['Expertises',available.filter(p=>p.startsWith('/services'))],
  ['Guides et articles',['/ressources','/blog',...available.filter(p=>p.startsWith('/blog/'))]],
  ['Informations',['/mentions-legales','/confidentialite','/protection-candidats','/cookies','/cgu']]
 ]
 const used=new Set(shortcuts.flatMap(x=>x[1]))
 shortcuts.push(['Autres pages',available.filter(p=>!used.has(p))])
 const groups=map(shortcuts,([label,urls])=>{
  const paths=urls.filter(p=>Object.hasOwn(pages,p))
  if(!paths.length)return ''
  return '<div class="dir-group"><strong>'+label+'</strong>'+map(paths,p=>{
    const role=roles.find(x=>p==='/profils/'+x.slug)
    const keywords=role?role.skills.join(' '):pages[p][0]
    return '<a href="'+esc(p)+'" data-keys="'+esc(label+' '+keywords)+'"'+(p===path?' aria-current="page"':'')+'>'+esc(directLabels[p]||pages[p][0])+'</a>'
   })+'</div>'
 })
 return groups
}
function fullMenu(pages,path){
 const groups=menuGroups(pages,path)
 return '<dialog id="directory" aria-label="Toutes les pages"><div class="dir-top"><label>'+icon('compass',22)+'<input autocomplete="off" type="search" aria-label="Rechercher une page" placeholder="Métier, outil, page…"></label><button aria-label="Fermer le menu" id="close-dir" autofocus>×</button></div><div class="dir-list">'+groups+'</div><p hidden role="status" id="no-page">Aucune page trouvée. Essayez un métier ou une technologie.</p></dialog>'
}

const missions=[
 ['Data','analyste-bi','Pourquoi les ventes diffèrent-elles entre la caisse et Power BI ?','Comparer les lignes de commande, les remises et les retours avec le responsable de magasin.'],
 ['Cloud','cloud-devops','Qui peut sécuriser la prochaine mise en production ?','Préparer un déploiement réversible et vérifier les alertes avec l’équipe d’exploitation.'],
 ['ERP','erp','Comment reprendre le stock sans interrompre les expéditions ?','Tester la reprise sur un dépôt et rapprocher les quantités avec le responsable logistique.']
]
const casebook=()=>`<div class="casebook">
 <div class="book-top"><span>Exemples de missions</span><div class="book-switch" role="group" aria-label="Choisir un exemple de mission">${map(missions,([topic],i)=>'<button type="button" aria-controls="mission-'+i+'" aria-pressed="'+(i===0)+'">'+topic+'</button>')}</div></div>
 <div aria-live="polite">${map(missions,([topic,slug,q,answer],i)=>{
  const role=roles.find(r=>r.slug===slug)
  return '<article id="mission-'+i+'" class="example-page"'+(i?' hidden':'')+'><h2>'+q+'</h2><p>'+answer+'</p>'+link(profileUrl(role),'<span><small>Profil à envisager</small>'+role.name+'</span><span aria-hidden="true">→</span>','example-link')+'</article>'
 })}</div>
</div>`
const samples={
 diagnostic:['Suivre un ticket de caisse','Vente enregistrée','20 h 45','Dernière extraction','20 h 30','Contrôle au siège','Le ticket est-il arrivé ?'],
 data:['Contrôle des ventes','Deux articles vendus','600 + 400 DH','Retour du second article','− 400 DH','Ventes nettes du mois','600 DH'],
 pilotage:['Comparer deux devis','Reprise des données','Qui corrige les doublons ?','Mise en service','Qui teste les accès ?','Après livraison','Qui traite les incidents ?'],
 cv:['Exemple de ligne de CV','Contexte','Commandes en ligne','Ma contribution','Correction des doubles saisies','Vérification','Test de deux envois successifs']
}
const workSample=key=>{
 const [heading,...pairs]=samples[key]
 return '<figure class="work-sample"><figcaption>'+heading+'</figcaption><dl>'+map([0,2,4],i=>'<div><dt>'+pairs[i]+'</dt><dd>'+pairs[i+1]+'</dd></div>')+'</dl><small>Exemple fictif</small></figure>'
}
const expertiseIndex=active=>section(head('Les équipes IT','Par domaine d’intervention')+'<div class="expert-index">'+map(active,([key,name])=>link('/services/'+key,name+' <span aria-hidden="true">→</span>'))+'</div>'+link('/secteurs','Les métiers par secteur d’activité','link formats-link'),'soft')
const specialties={'conseil-it':['chef-projet','product-owner','architecte-si'],'transformation-digitale':['erp','product-owner','chef-projet'],'data-ia':['data-engineer','analyste-bi','ia'],developpement:['full-stack','back-end','front-end','qa'],'cloud-cybersecurite':['cloud-devops','cybersecurite','systemes-reseaux'],'assistance-technique':['support','systemes-reseaux','qa']}
const collaborationModes=()=>section(head('Modes de collaboration','Choisir le cadre de votre mission','La durée, l’autonomie et les responsabilités de chacun permettent de définir le cadre adapté à votre situation.')+cards([
 ['Consultant indépendant','Vous exercez à votre compte et convenez avec votre client du périmètre, du tarif et des modalités de votre intervention.','compass'],
 ['CDI et CDD','Un contrat de travail peut répondre à un besoin durable ou limité dans le temps. Les conditions dépendent du poste et de l’employeur.','file'],
 ['Mission de conseil','Un professionnel intervient auprès d’une équipe sur un besoin défini. Le périmètre, la durée et les responsabilités sont précisés dans le contrat applicable.','users'],
 ['Portage salarial','Ce mode de collaboration peut associer une mission de conseil à un cadre salarié. Ses conditions et sa disponibilité auprès de Digitalio restent soumises à validation juridique.','layers']
 ])+link('/contact','Échanger sur mon besoin →','link formats-link'),'soft')
export function getRoutes(data={}){
 const r={...routes,...portals}
 if(!data.server)for(const p of Object.keys(retiredForms))delete r[p]
 for(const a of roles)r[profileUrl(a)]=[a.name,a.mission,a.name+' au Maroc | Profil IT · Digitalio']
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


 const ui=data.ui||{},ctaText=(k,t)=>esc(ui[k]||t)
 const header=`<header><div class="bar wrap">${logo}<nav aria-label="Navigation principale">${nav('/expertises','Profils IT')}${nav('/entreprises',ctaText('entreprises','Entreprises'))}${nav('/consultants','Consultants')}${nav('/offres-emploi','Offres d’emploi')}${nav('/simulateurs','Simulateurs')}</nav><div class="utilities">${btn('/contact',ctaText('contact','Contact'))}<button id="menu" aria-label="Menu" aria-controls="directory" aria-haspopup="dialog" aria-expanded="false">${icon('menu',21)}<span>Menu</span></button></div></div>${fullMenu(pages,path)}</header>`
 const footer=`<footer><div class="wrap"><div><div>${logo}<p>Profils IT et missions de conseil au Maroc.</p><address>${address}</address>${ui.coord?'<p>'+esc(ui.coord)+'</p>':''}</div>${map([['Digitalio','/a-propos','/notre-methode','/services','/secteurs','/expertises','/blog','/contact'],['Accès rapide','/entreprises','/consultants','/simulateurs','/candidats','/offres-emploi','/ressources','/faq'],['Informations','/plan-du-site','/mentions-legales','/confidentialite','/cookies','/cgu','/protection-candidats']],([label,...links])=>`<div><h2 class="footer-title">${label}</h2>${map(links,a=>link(a,esc(pages[a][0])))}</div>`)}</div><div class="bottom"><span>© ${new Date().getFullYear()} Digitalio Maroc</span><span>${directEmail}</span></div></div></footer>`
 const cta=section('<div class="next-step"><h2>Préparer une mission</h2>'+link('/entreprises','Décrire le profil recherché','link')+link('/simulateurs/budget-projet','Calculer le budget','link')+link('/contact','Contact','link')+'</div>','ink')
 const serv=section(`<div class="row section-head"><div><div class="eyebrow">Nos services</div><h2>Des profils pour chaque équipe IT</h2></div><p>Repérez les métiers qui correspondent à votre mission et les responsabilités à confier à chaque personne.</p></div><div class="grid">${map(active,([s,,i])=>{const [t,p]=pages['/services/'+s];return link('/services/'+s,`${tile(i)}<h3>${esc(t)}</h3><p>${esc(p)}</p><span class="link">Explorer les métiers</span>`,'card')})}</div>`)
 const jobBlock=section(`<div class="row section-head"><div><div class="eyebrow">Carrières</div><h2>Offres d’emploi récentes</h2></div>${link('/offres-emploi','Toutes les offres','link')}</div>`+jobsList(jobs.slice(0,3)),'soft')
 const commitment=section(head('Nos engagements','Pourquoi Digitalio ?')+cards(promises))
 const locations=section('<div class="split"><div>'+head('Présence au Maroc','Des missions dans tout le Maroc','Basée à Marrakech, Digitalio accompagne les entreprises partout au Maroc. Une mission peut se dérouler dans vos locaux, à distance ou en alternant les deux.')+link('/a-propos','Connaître Digitalio','link')+'</div>'+photo('marrakech')+'</div>','city')
 const crumbs=path.startsWith('/profils/')?['/expertises']:path.startsWith('/simulateurs/')?['/simulateurs']:path.startsWith('/ressources/')?['/ressources']:path.startsWith('/services/')?['/services']:path.startsWith('/entreprises/')?['/entreprises']:path.startsWith('/offres-emploi/')?['/offres-emploi']:path.startsWith('/blog/')?['/blog']:[]
 const trail=['/',...crumbs,path]
 const intro=section(`<div class="crumb">${map(trail.slice(0,-1),p=>link(p,p==='/'?'Accueil':p==='/simulateurs'?'Simulateurs':esc(pages[p][0]))+' / ')}${esc(tools.find(t=>toolLink(t)===path)?.[1]||title)}</div><h1>${esc(title)}</h1><p>${esc(desc)}</p>`,'intro')
 let body=intro,schema=[]
 if(path==='/'){
 const headline=data.pages?.['/']?esc(title):'Connectons les<br><em>talents</em> aux <em>ambitions</em><br>des entreprises<b>.</b>'
 body=section(`<div class="lead">
 <div class="eyebrow">Talents <i></i> Technologie <i></i> Performance</div>
 <h1>${headline}</h1>
 <p>${data.pages?.['/']?esc(desc):'Digitalio accompagne les entreprises marocaines dans leurs enjeux de compétences, d’expertise technologique et de transformation digitale.'}</p>
 <div class="actions">${btn('/entreprises','Je suis une entreprise','case')}${btn('/candidats','Je suis un candidat','users',true)}</div>
 <div class="mini-links">${link('/simulateurs/revenu-mission','Simuler mon revenu')}${link('/offres-emploi','Offres d’emploi')}</div>
 </div><div class="photo"><img src="${esc(data.hero||'/equipe.webp')}" width="1536" height="1024" fetchpriority="high" alt="Illustration de professionnels échangeant autour d’un projet informatique"></div>`,'opening')+explore()+collaborationModes()+quickTools()+expertiseIndex(active)+reading(posts)+(jobs.length?jobBlock:'')+locations
 schema=[{'@type':'Organization',name:'Digitalio',legalName:'Digitalio SARL',url:base,areaServed:'MA',address:{'@type':'PostalAddress',streetAddress:company.street,addressLocality:company.city,addressCountry:'MA'}},{'@type':'WebSite',url:base,name:'Digitalio Maroc',inLanguage:'fr-MA'}]
 }else if(path==='/simulateurs')body+=section('<h2 class="visually-hidden">Choisir un calcul</h2>'+toolsGrid())+section(head('Mode d’emploi','Comparer deux hypothèses')+list(['Choisissez un outil et remplacez les valeurs d’exemple.','Cliquez sur « Comparer un scénario » pour conserver la première estimation.','Ajustez une hypothèse et imprimez le résultat avec sa référence.'])+questions(toolQuestions),'soft','narrow')
 else if(path.startsWith('/simulateurs/'))body+=toolBody(tools.find(t=>t[0]===current))
 else if(path==='/consultants')body+=section('<div class="actions">'+btn('/offres-emploi','Consulter les offres','case')+btn('/ressources/fiche-mission','Ma fiche de mission','file',true)+link('/blog/'+guides[1].slug,'Préparer mon CV →','link')+'</div>','fast-links')+consultant()
 else if(path==='/services')body+=serv+formats()+cta
 else if(path==='/secteurs')body+=sectorPage()+cta
 else if(path.startsWith('/ressources/'))body+=printSheet(current)
 else if(path==='/a-propos')body+=section('<div class="split">'+photo('marrakech')+'<div>'+head('Digitalio SARL','Une société de services numériques à Marrakech','Partout au Maroc, une même demande peut recouvrir deux métiers. Pour reprendre un tableau de bord, faut-il une personne qui connaît les ventes ou un ingénieur qui sait réparer le flux de données ? Nous commençons par examiner ce que votre équipe doit pouvoir faire seule à la fin de la mission.')+'<address>'+esc(address)+'</address>'+link('/mentions-legales','Informations sur la société','link')+'</div></div>','case-study')+section(head('En pratique','Comment préparer l’arrivée d’un consultant')+cards(methodSteps.slice(0,3))+link('/notre-methode','Notre méthode de suivi','link formats-link'),'soft')+cta
 else if(path==='/notre-methode')body+=section('<h2 class="visually-hidden">Les six étapes de la mission</h2>'+cards(methodSteps))+formats()+cta
 else if(path==='/expertises')body+=explore()+(data.domains?section(cards(data.domains)):'')+expertiseIndex(active)
 else if(path.startsWith('/profils/'))body+=profilePage(roles.find(r=>r.slug===current))
 else if(path==='/entreprises/deposer-un-besoin')body+=brief()+(data.server?section(formHTML(forms[path][1],data),'','narrow'):'')+quickTools()
 else if(path==='/entreprises')body+=brief()+quickTools()+formats()+explore()+section('<div class="split">'+workSample('pilotage')+'<div>'+head('Budget et calendrier','Que faut-il comparer entre deux propositions ?')+list(['Le niveau d’autonomie et les tâches confiées.','Les jours prévus par profil et les déplacements.','Le temps réservé à la transmission des connaissances.'])+link('/blog/'+guides[0].slug,'Comparer les propositions IT →','link')+'</div></div>')
 else if(path==='/plan-du-site')body+=section('<div class="directory-map">'+menuGroups(pages,path).replaceAll('<strong>','<h2>').replaceAll('</strong>','</h2>')+'</div>')
 else if(path==='/contact')body=contactPage(title,desc,!data.server&&contactReady())
 else if(path==='/candidats'){

 body+=section('<h2 class="visually-hidden">Ressources pour les candidats</h2><div class="grid">'+map([['/offres-emploi','Explorer les offres','Consultez les postes ouverts et leurs critères de sélection.','case'],['/blog/'+guides[1].slug,'Préparer mon CV','Présentez une réalisation technique avec un exemple avant et après.','file'],['/ressources/fiche-entretien','Préparer un entretien','Imprimez les six questions à travailler avant votre rendez-vous.','chat']],([a,t,p,i])=>link(a,tile(i)+'<h3>'+t+'</h3><p>'+p+'</p>','card'))+'</div>')
 body+=jobBlock+section(head('Travail indépendant','Vous préparez une mission de conseil ?','Retrouvez les simulateurs de revenu et de tarif journalier ainsi que la fiche de préparation de mission.')+link('/consultants','Espace consultants →','link'),'','narrow')+section('<div class="split">'+workSample('cv')+'<div>'+head('Se préparer','Un CV qui montre vos réalisations')+list(['Décrivez le contexte de chaque mission.','Nommez les technologies réellement utilisées.','Distinguez votre contribution de celle de l’équipe.'])+link('/blog/'+guides[1].slug,'Consulter le guide CV','link')+'</div></div>')

 }else if(path.startsWith('/services/')){
 const item=active.find(a=>a[0]===current)
 body+=section(`<div class="split"><div>${tile(item[2])}<h2>Le rôle à préciser</h2><p class="big">${item[4]}</p><div class="actions">${btn('/entreprises/deposer-un-besoin','Préparer ma fiche de mission')}</div></div><div class="sheet"><h3>Points à clarifier</h3>${list(item[5].split('|'))}${link('/notre-methode','Découvrir notre méthode','link')}</div></div>`)+ (specialties[current]?explore(roles.filter(r=>specialties[current].includes(r.slug))):'')+section(head('Préparer la mission','Par où commencer ?')+questions((data.faq||faq).slice(0,3))+link('/simulateurs/budget-projet','Calculer un budget prévisionnel →','link'),'','narrow')+cta
 schema.push({'@type':'Service',name:title,description:desc,areaServed:'MA',provider:{'@type':'Organization',name:'Digitalio'}})
 }else if(path==='/faq')body+=section(map([...(data.faq||faq),...toolQuestions],([q,a])=>`<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`),'','narrow')+cta
 else if(path==='/ressources')body+=section(head('À imprimer','Vos fiches de préparation')+fileGrid())+kit('Estimations en dirhams','Vos outils de calcul',tools)+section(`<div class="grid two"><article class="sheet"><h2>Décrire un profil IT</h2>${list(['Décrivez une difficulté avec un exemple de terrain.','Précisez le rôle et les compétences indispensables.','Définissez un résultat observable et une échéance.','Listez les contraintes de sécurité et les dépendances.'])}${link('/entreprises','Créer ma fiche de mission →','link')}</article><article class="sheet"><h2>Relire son CV</h2>${list(['Indiquez le métier visé et votre disponibilité.','Décrivez chaque mission et le rôle que vous avez joué.','Retirez les données sensibles ou confidentielles.','Vérifiez les liens, le format et la taille du fichier.'])}${link('/candidats','Parcours candidat','link')}</article></div><button class="btn out" id="print" style="margin-top:22px">Imprimer les fiches</button>`)+reading(posts)
 else if(path==='/blog'){
 body+=section('<h2 class="visually-hidden">Articles</h2>'+storyCards(posts),'blog-index')+quickTools()
 schema.push({'@type':'Blog',name:title,url:base+path,inLanguage:'fr-MA',blogPost:posts.map(a=>({'@type':'BlogPosting',headline:a.title,url:base+'/blog/'+a.slug}))})
 }
 else if(path.startsWith('/blog/')){
 let post=posts.find(p=>p.slug===current)
 body+=post.sections?articleBody(post)+reading(posts.filter(a=>a.slug!==current),'À lire aussi'):section(map(post.body.split('\n'),l=>`<p>${esc(l)}</p>`),'','narrow prose')
 schema.push({'@type':'Article',headline:title,description:desc,articleSection:post.category,inLanguage:'fr-MA',image:base+'/'+(post.image||'equipe')+'.webp',mainEntityOfPage:base+path,datePublished:post.published,author:{'@type':'Organization',name:'Digitalio',url:base+'/a-propos'},publisher:{'@type':'Organization',name:'Digitalio'}})
 }else if(path==='/offres-emploi'){
 if(!jobs.length)body+=section(empty('Aucun poste ouvert actuellement','Vous pouvez préparer votre prochaine candidature avec nos exemples.')+'<div class="actions">'+link('/blog/'+guides[1].slug,'Rédiger mon CV informatique','link')+link('/ressources/fiche-entretien','Préparer mon entretien','link')+'</div>','','narrow')
 else body+=section(`<form id="filters" class="sheet filters"><label>Recherche par mot-clé<input type="search" name="q" placeholder="Poste, référence, compétence…"></label><div class="grid">${map(Object.entries({city:'Ville',field:'Métier',tech:'Technologie',experience:'Expérience',contract:'Contrat',mode:'Mode de travail'}),([key,t])=>`<label>${t}<select name="${key}"><option value="">Tous les choix</option>${map([...new Set(jobs.flatMap(j=>j[key].split(',').map(z=>z.trim())))],z=>`<option>${esc(z)}</option>`)}</select></label>`)}<label>Trier par date<select name="order"><option value="desc">Plus récentes</option><option value="asc">Plus anciennes</option></select></label></div><button class="btn out" type="reset">Effacer les filtres</button></form><div id="results" aria-live="polite">${jobsList(jobs.slice(0,6))}</div><div id="pager" class="actions"></div>`)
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
 else if(path==='/confidentialite'||path==='/protection-candidats')body+=section(`<h2>Vos demandes de contact</h2><p>Digitalio SARL, ${address}, utilise vos nom, prénom, adresse e-mail, profil et message, ainsi que votre téléphone et votre entreprise si vous les indiquez, pour répondre à votre demande. Ces informations sont destinées aux personnes chargées de vous répondre chez Digitalio.</p><p>${!data.server&&contactReady()?'Le formulaire transmet votre demande à Digitalio via Vercel et le fournisseur de messagerie. Le formulaire ne crée pas de compte et ne constitue pas de dossier candidat.':'La préparation du message se fait dans votre navigateur. L’envoi passe par votre messagerie lorsque vous le confirmez. Le site ne conserve pas le contenu du formulaire.'} Ne communiquez ni CV ni document confidentiel par ce canal.</p><h2>Vos droits</h2><p>Pour demander l’accès à vos données, leur rectification ou vous opposer à leur traitement, écrivez à ${directEmail} ou à l’adresse de Digitalio SARL indiquée ci-dessus.</p>${hostDetails}`,'','narrow prose')
 else body+=section(btn('/','Retour à l’accueil'))
 if(path!=='/'&&path!=='/404')schema.push({'@type':'BreadcrumbList',itemListElement:trail.map((p,i)=>({'@type':'ListItem',position:i+1,name:i?pages[p][0]:'Accueil',item:base+p}))})
 return {html:'<a class="skip-main" href="#contenu">Aller au contenu</a>'+header+'<main id="contenu" tabindex="-1">'+body+'</main>'+footer,title:meta||title+' | Digitalio Maroc',desc,schema,path}
}
