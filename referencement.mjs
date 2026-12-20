import {base,esc,getRoutes} from './view.mjs'
import {roles} from './profils.mjs'
import {guides,company} from './editorial.mjs'
import {services,faq,forms} from './catalog.mjs'
import {tools,templates,toolQuestions} from './simulateurs.mjs'

const org=base+'/#organisation',site=base+'/#site'
const titles={
 '/blog/data-engineer-ou-consultant-bi':'Data engineer ou consultant BI, qui choisir ? | Digitalio',
 '/expertises':'15 profils IT au Maroc par métier et compétence | Digitalio',
 '/entreprises':'Préparer une mission IT au Maroc | Espace entreprises',
 '/a-propos':'Digitalio, entreprise de services IT à Marrakech',
 '/notre-methode':'Définir et suivre une mission de conseil IT | Digitalio',
 '/services':'Domaines de conseil et métiers IT au Maroc | Digitalio',
 '/secteurs':'Quel profil IT pour votre secteur au Maroc ? | Digitalio',
 '/contact':'Contacter Digitalio | Adresse à Marrakech, Maroc',
 '/faq':'Missions, profils et candidatures IT au Maroc | FAQ Digitalio',
 '/consultants':'Consultants IT au Maroc | Préparer sa mission et son TJM',
 '/ressources':'Fiches de mission, CV et entretiens IT | Digitalio Maroc',
 '/ressources/brief-projet':'Fiche de besoin en compétences IT à imprimer | Digitalio',
 '/ressources/fiche-mission':'Modèle de fiche de mission pour consultant IT | Digitalio',
 '/ressources/fiche-entretien':'Préparer un entretien technique IT | Fiche à imprimer',
 '/simulateurs/revenu-mission':'Calculer le revenu d’une mission IT en DH | Digitalio',
 '/simulateurs/tjm':'Calcul du TJM pour un consultant au Maroc | Digitalio',
 '/simulateurs/budget-projet':'Estimer le budget d’une mission IT en DH | Digitalio',
 '/simulateurs/rentabilite':'Calculer la rentabilité d’une automatisation | Digitalio',
 '/blog/choisir-prestataire-informatique-maroc':'Choisir un prestataire informatique au Maroc | Digitalio',
 '/blog/cv-informatique-maroc-projets':'CV informatique au Maroc, exemples de projets | Digitalio',
 '/blog/tableau-de-bord-power-bi-ventes':'Power BI, vérifier les ventes et les retours | Digitalio',
 '/plan-du-site':'Plan du site Digitalio Maroc | Profils, outils et guides'
}
const descriptions={
 '/contact':'Contactez Digitalio pour un besoin en compétences IT, une question sur une mission ou un partenariat, partout au Maroc.',
 '/ressources/brief-projet':'Imprimez la fiche de besoin IT et renseignez le métier, les tâches, les compétences, le budget et la date de démarrage de la mission.',
 '/ressources/fiche-mission':'Une trame de mission IT pour convenir du périmètre, du rythme de travail et des conditions de facturation avec votre client au Maroc.',
 '/ressources/fiche-entretien':'Préparez votre entretien informatique avec une fiche à imprimer pour décrire une mission, votre rôle et vos choix techniques.',
 '/simulateurs/revenu-mission':'Du TJM à la facturation mensuelle en dirhams, estimez votre revenu de mission après les dépenses et les retenues que vous indiquez.',
 '/simulateurs/tjm':'Quel tarif journalier proposer au Maroc ? Calculez votre TJM en dirhams selon le revenu visé, vos frais et les jours facturables.',
 '/simulateurs/budget-projet':'Comparez deux budgets de mission informatique en dirhams. Ajustez les jours de travail, le tarif moyen, les frais et la réserve pour imprévus.',
 '/simulateurs/rentabilite':'Calculez en combien de mois les heures économisées peuvent couvrir le coût initial et les frais récurrents d’une automatisation.',
 '/secteurs':'De la banque à l’hôtellerie, huit cas de travail au Maroc pour identifier le profil IT adapté aux contraintes de chaque secteur.'
}
export function indexable(path,data={}){
 if(path==='/404'||forms[path]||['/candidature-confirmation','/cgu','/confidentialite','/cookies','/protection-candidats','/mentions-legales'].includes(path))return false
 if(path==='/offres-emploi')return !!data.production&&!data.jobsUnavailable
 if(path.startsWith('/offres-emploi/'))return !!data.production&&!!data.jobs?.some(j=>j.verified&&!j.demo&&(path==='/offres-emploi'||path==='/offres-emploi/'+j.slug)&&j.expires>=new Date().toISOString().slice(0,10))
 if(path.startsWith('/blog/')&&!guides.some(g=>'/blog/'+g.slug===path))return !!data.production
 return !/^\/(admin|api|private|uploads|connexion|espace-candidat|espace-consultant|espace-entreprise)(\/|$)/.test(path)
}
export const robots=['User-agent: *','Allow: /','Disallow: /admin','Disallow: /connexion','Disallow: /espace-candidat','Disallow: /espace-consultant','Disallow: /espace-entreprise','Disallow: /api/','Disallow: /private/','Disallow: /uploads/','','Sitemap: '+base+'/sitemap.xml',''].join('\n')
export const sitemap=(data={})=>'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+Object.keys(getRoutes(data)).filter(p=>indexable(p,data)).map(p=>'  <url><loc>'+esc(base+p)+'</loc></url>').join('\n')+'\n</urlset>\n'
export function metadata(a,data){
 const p=a.path,url=base+p,role=roles.find(r=>'/profils/'+r.slug===p),service=services.find(r=>'/services/'+r[0]===p)
 const title=data.pages?.[p]?a.title:titles[p]||(role?role.name+' au Maroc | Fiche métier IT':service?service[1]+' au Maroc | Digitalio':a.title)
 const detail=role?role.mission+' '+role.skills.slice(0,3).join(', ')+'. Mission et entretien technique.':service&&a.desc.length<112?a.desc+' Consultez les fiches métiers.':a.desc
 const description=data.pages?.[p]?a.desc:descriptions[p]||detail
 const companyRef={'@id':org}
 const organization={'@type':'Organization','@id':org,name:'Digitalio',legalName:'Digitalio SARL',url:base+'/',address:{'@type':'PostalAddress',streetAddress:company.street,addressLocality:company.city,addressCountry:'MA'},areaServed:{'@type':'Country',name:'Maroc'}}
 const website={'@type':'WebSite','@id':site,name:'Digitalio Maroc',url:base+'/',inLanguage:'fr-MA',publisher:companyRef}
 const web={'@type':({'/a-propos':'AboutPage','/contact':'ContactPage','/faq':'FAQPage','/expertises':'CollectionPage','/blog':'CollectionPage','/plan-du-site':'CollectionPage'})[p]||'WebPage','@id':url+'#page',name:title,url,description,inLanguage:'fr-MA',isPartOf:{'@id':site},publisher:companyRef}
 if(p==='/faq')web.mainEntity=[...(data.faq||faq),...toolQuestions].map(([q,answer])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:answer}}))
 if(p==='/expertises')web.mainEntity={'@type':'ItemList',itemListElement:roles.map((r,i)=>({'@type':'ListItem',position:i+1,name:r.name,url:base+'/profils/'+r.slug}))}
 if(role)web.about={'@type':'DefinedTerm',name:role.name,description:role.mission}
 if(p==='/a-propos'||p==='/contact')web.about=companyRef
 const graph=[organization,website,web]
 for(const node of a.schema){
  const type=node['@type']
  if(type==='Organization'||type==='WebSite')continue
  if(type==='BreadcrumbList'){node['@id']=url+'#fil';web.breadcrumb={'@id':node['@id']}}
  if(type==='Service'){node.provider=companyRef;node.url=url;node['@id']=url+'#service';web.mainEntity={'@id':node['@id']}}
  if(type==='Article'){node.publisher=companyRef;node.author=companyRef;node.mainEntityOfPage={'@id':web['@id']};node.url=url;node.image=base+'/marrakech.webp'}
  graph.push(node)
 }
 return {title,description,graph:p==='/404'?[]:graph}
}

// Références publiques issues du catalogue éditorial, sans données issues des formulaires.
export function references(full=false){
 const pages=getRoutes()
 const line=p=>'- ['+pages[p][0]+']('+base+p+'): '+pages[p][1]
 const parts=['# Digitalio Maroc','> Digitalio SARL, société de services numériques basée à Marrakech, accompagne les entreprises dans la définition de profils et de missions IT dans tout le Maroc.','Les fiches décrivent des métiers types. Elles ne constituent ni un vivier de candidats disponibles ni des offres d’emploi. Les simulations en dirhams reposent sur les hypothèses saisies. Contact professionnel : contact@digitalio.fr. Le site ne recueille aucun CV.']
 const group=(title,paths)=>parts.push('## '+title,paths.filter(p=>pages[p]&&indexable(p)).map(line).join('\n'))
 group('Digitalio',['/','/a-propos','/contact','/notre-methode','/faq'])
 group('Entreprises et professionnels',['/entreprises','/consultants','/candidats','/expertises','/secteurs','/services'])
 group('Calculs de mission',tools.map(t=>'/simulateurs/'+t[0]))
 group('Guides',guides.map(g=>'/blog/'+g.slug))
 group('Fiches de travail',templates.map(t=>'/ressources/'+t[0]))
 group('Métiers IT',roles.map(r=>'/profils/'+r.slug))
 group('Domaines',services.filter(s=>!s[6]).map(s=>'/services/'+s[0]))
 if(!full)parts.push('## Optional','- [Dossier en texte intégral]('+base+'/llms-full.txt): Fiches métiers, guides, simulateurs et questions fréquentes.\n- [Plan du site]('+base+'/plan-du-site)')
 else{
  parts.push('## Coordonnées','Digitalio SARL, '+company.street+', '+company.city+', Maroc.')
  for(const r of roles)parts.push('## '+r.name,base+'/profils/'+r.slug,r.mission,r.context,r.skills.join(', '),'En entretien — '+r.question,r.proof)
  for(const t of tools)parts.push('## '+t[2],base+'/simulateurs/'+t[0],t[8],t[9],t[10])
  for(const g of guides)parts.push('## '+g.title,base+'/blog/'+g.slug,g.summary,...g.sections.map(([h,...paras])=>'### '+h+'\n\n'+paras.join('\n\n')),g.check.map(s=>'- '+s).join('\n'))
  for(const [q,answer] of [...faq,...toolQuestions])parts.push('## '+q,answer)
 }
 return parts.join('\n\n')+'\n'
}

