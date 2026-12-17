export const mailboxes=['contact','rh','recrutement','commercial','partenaires'].map(n=>n+'@e-digitalio.com')
// Texte brut uniquement. Le transport reste volontairement absent en démonstration.
export const templates={
 confirmation_cv:['Votre candidature chez Digitalio · {ref}','Bonjour {prenom},\n\nVotre candidature a été enregistrée sous la référence {ref}. Notre équipe RH examinera votre dossier. Conservez ce numéro pour tout échange concernant votre candidature.\n\nVos droits et nos règles de conservation : {politique}\nDigitalio Maroc'],
 confirmation_besoin:['Votre demande Digitalio · {ref}','Bonjour {prenom},\n\nNous avons reçu votre demande {ref}. Un membre de l’équipe commerciale examinera son périmètre et reviendra vers vous selon le mode de contact choisi.\n\nDigitalio Maroc'],
 alerte_rh:['Candidature à examiner · {ref}','Un dossier est disponible dans les candidatures à analyser. Connectez-vous à votre espace RH pour consulter la référence {ref}.\n{admin}'],
 alerte_commercial:['Nouvelle demande · {ref}','Une demande a été ajoutée au pipeline commercial. Consultez le besoin {ref} et attribuez la prochaine action.\n{admin}'],
 entretien:['Entretien Digitalio · {ref}','Bonjour {prenom},\n\nNous vous proposons un entretien le {date} à {heure}, heure du Maroc, pour échanger sur votre candidature {ref}. Merci de confirmer votre disponibilité ou de proposer un autre créneau.\n\nL’équipe RH'],
 invitation:['Votre accès à Digitalio Maroc','Une invitation personnelle vous a été attribuée. Ouvrez ce lien dans l’heure pour choisir votre mot de passe et configurer le second facteur.\n{lien}\nNe transférez pas ce message. Si vous ne connaissez pas l’expéditeur, ne suivez pas le lien.'],
 reinitialisation:['Réinitialisation de votre accès Digitalio','Une réinitialisation de votre compte a été engagée. Ce lien individuel expire dans une heure.\n{lien}\nSi vous n’êtes pas à l’origine de la demande, contactez votre administrateur par votre canal habituel.']
}
export function renderMail(type,fields){
 if(!Object.hasOwn(templates,type))throw Error('Modèle inconnu')
 return templates[type].map(s=>s.replace(/\{(\w+)\}/g,(_,k)=>{
 if(!Object.hasOwn(fields,k)||typeof fields[k]!=='string'||/[\r\n]/.test(fields[k]))throw Error('Champ absent ou invalide : '+k)
 return fields[k]
 }))
}
