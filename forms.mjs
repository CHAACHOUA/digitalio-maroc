import {fileExample} from './fixtures.mjs'
export const demoFields={
 cv:{first:['Prénom','Exemple'],last:['Nom','Démo'],email:['E-mail','candidat@example.invalid'],phone:['Téléphone','0000000000'],city:['Ville','Marrakech'],field:['Métier recherché','Développement web'],experience:['Années d’expérience','4'],skills:['Compétences principales','JavaScript, React, SQL'],availability:['Disponibilité','Un mois'],contract:['Contrat souhaité','CDI'],linkedin:['LinkedIn (facultatif)',''],message:['Message (facultatif)','Candidature fictive de démonstration']},
 besoin:{company:['Entreprise','Entreprise Démo'],sector:['Secteur','Industrie'],name:['Nom et prénom du contact','Contact fictif'],position:['Fonction','Direction IT'],email:['E-mail professionnel','contact@example.invalid'],phone:['Téléphone professionnel','0000000000'],city:['Ville','Casablanca'],web:['Site internet (facultatif)',''],need:['Nature du besoin','Conseil IT'],title:['Intitulé du projet','Tableau de bord de démonstration'],count:['Nombre de profils si pertinent',''],tech:['Technologies','Power BI'],experience:['Expérience souhaitée','Confirmé'],contract:['Type de prestation','Projet au forfait'],start:['Démarrage souhaité','À définir'],duration:['Durée estimée','Deux mois'],budget:['Budget indicatif (facultatif)',''],message:['Description détaillée','Cadrage fictif d’un projet de reporting.'],preference:['Contact préféré','E-mail']}}
export function sample(type){
 const vals=Object.fromEntries(Object.entries(demoFields[type==='cv'?'cv':'besoin']).map(([k,v])=>[k,v[1]]))
 if(type!=='cv'&&type!=='besoin'){vals.need={partenaire:'Partenariat',contact:'Contact',rdv:'Rendez-vous',poste:'Fiche de poste'}[type];vals.title=vals.need+' de démonstration'}
 return vals
}
export function formHTML(type,data){
 if(type==='poste'&&!data.flags?.includes('recrutement-it'))return '<div class="notice">Le dépôt de fiches de poste pour un recrutement externe n’est pas ouvert.</div><a class="link" href="/entreprises">Retour à l’espace entreprises</a>'
 const cv=type==='cv',vals=sample(type)
 const keys=cv||['besoin','poste'].includes(type)?Object.keys(vals):['company','name','email','phone','city','need','message','preference']
 return `<div class="notice"><strong>Démonstration avec données fictives.</strong> Les champs sont préremplis et verrouillés. Aucun envoi réel, aucune collecte de coordonnées ou de documents personnels.</div>
 <form id="example" data-kind="${type}" class="sheet"><div class="grid two">${keys.map(k=>`<label class="${k==='message'?'full':''}">${demoFields[cv?'cv':'besoin'][k][0]}<input readonly value="${vals[k]}"></label>`).join('')}
 ${cv||['besoin','poste'].includes(type)?fileExample(type):''}
 <label class="check full"><input required type="checkbox" name="ack">J’ai compris qu’il s’agit d’un test avec des données fictives.</label>
 ${cv?'<label class="check full"><input type="checkbox" name="pool">Tester l’accord facultatif de conservation en vivier</label>':''}</div>
 <p><a class="link" href="/${cv?'protection-candidats':'confidentialite'}">Traitement des données</a></p>
 <button class="btn">${data.server?'Enregistrer le test':'Vérifier le formulaire de démonstration'}</button><div role="status" tabindex="-1"></div></form>`
}
