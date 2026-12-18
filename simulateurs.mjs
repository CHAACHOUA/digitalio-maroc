// Les deux rendus utilisent exactement les mêmes formules et hypothèses.
export const tools=[
 [
  "revenu-mission",
  "Revenu de mission",
  "Du TJM au revenu de mission",
  "Estimez votre facturation mensuelle et ce qu’il reste après les frais et retenues que vous indiquez.",
  "Consultants",
  "chart",
  [
   [
    "Taux journalier moyen HT",
    "DH",
    2200,
    1,
    100000,
    100,
    5000
   ],
   [
    "Jours facturés ce mois",
    "jours",
    18,
    1,
    31,
    1,
    31
   ],
   [
    "Frais de gestion éventuels",
    "%",
    0,
    0,
    100,
    0.5
   ],
   [
    "Dépenses à votre charge",
    "DH",
    1200,
    0,
    1000000,
    1
   ],
   [
    "Cotisations et impôts estimés",
    "DH",
    0,
    0,
    1000000,
    1
   ]
  ],
  "Solde mensuel estimé",
  "Multipliez le tarif hors taxes par les jours facturés. Retirez les frais de gestion calculés sur ce montant, puis les dépenses et les retenues saisies.",
  "Les retenues sont à zéro par défaut. Utilisez les montants de votre propre décompte. Ce solde ne constitue ni une fiche de paie ni un calcul fiscal.",
  "Avec 18 jours à 2 200 DH, la facture atteint 39 600 DH HT. Après 1 200 DH de dépenses, il reste 38 400 DH avant toute autre retenue. Un jour de moins réduit la facture de 2 200 DH.",
  "/consultants",
  "Préparer ma mission"
 ],
 [
  "tjm",
  "TJM cible",
  "Quel TJM demander pour une mission au Maroc ?",
  "Partez de votre objectif mensuel et de vos jours réellement facturables pour obtenir un tarif journalier de référence.",
  "Consultants",
  "compass",
  [
   [
    "Objectif mensuel après frais",
    "DH",
    24000,
    1,
    1000000,
    1000,
    80000
   ],
   [
    "Jours facturables par mois",
    "jours",
    16,
    1,
    31,
    1,
    31
   ],
   [
    "Frais fixes mensuels",
    "DH",
    1600,
    0,
    1000000,
    1
   ],
   [
    "Retenues mensuelles prévues",
    "DH",
    0,
    0,
    1000000,
    1
   ],
   [
    "Frais proportionnels à la facture",
    "%",
    0,
    0,
    99,
    0.5
   ]
  ],
  "TJM cible hors taxes",
  "Additionnez votre objectif, les frais fixes et vos retenues. Divisez par la fraction de facturation conservée puis par le nombre de jours facturés. Le tarif est arrondi au dirham supérieur.",
  "Prévoyez du temps pour les devis, la formation et les congés. Le montant proposé dépend de vos hypothèses et ne représente pas un tarif de marché.",
  "Un objectif de 24 000 DH et 1 600 DH de frais sur 16 jours donnent 1 600 DH par jour, sans autre retenue. Sur 12 jours, il faut arrondir le tarif à 2 134 DH.",
  "/simulateurs/revenu-mission",
  "Tester le revenu de mission"
 ],
 [
  "budget-projet",
  "Budget projet",
  "Quel budget prévoir pour un projet IT ?",
  "Estimez le coût d’une prestation informatique en dirhams à partir de la charge, du tarif et des dépenses ponctuelles.",
  "Entreprises",
  "case",
  [
   [
    "Charge totale de l’équipe",
    "jours",
    40,
    1,
    5000,
    1,
    200
   ],
   [
    "Tarif moyen par jour HT",
    "DH",
    2400,
    1,
    100000,
    100,
    6000
   ],
   [
    "Coûts fixes hors taxes",
    "DH",
    8000,
    0,
    10000000,
    1
   ],
   [
    "Marge pour imprévus",
    "%",
    10,
    0,
    100,
    1
   ]
  ],
  "Budget prévisionnel HT",
  "Multipliez les jours de travail cumulés par le tarif moyen. Ajoutez les dépenses ponctuelles, puis appliquez la marge pour imprévus sur le sous-total.",
  "Deux personnes mobilisées dix jours représentent vingt jours de charge. Ne multipliez pas une deuxième fois le total par l’effectif. Cette estimation ne vaut pas devis.",
  "Une intégration de 40 jours à 2 400 DH représente 96 000 DH. Avec 8 000 DH de coûts fixes et une réserve de 10 %, l’enveloppe est de 114 400 DH HT.",
  "/entreprises",
  "Cadrer mon projet"
 ],
 [
  "rentabilite",
  "Rentabilité",
  "Quand votre automatisation devient-elle rentable ?",
  "Comparez le coût de mise en place, le temps libéré chaque mois et les frais récurrents sur une période de douze mois.",
  "Entreprises",
  "layers",
  [
   [
    "Investissement de départ",
    "DH",
    60000,
    1,
    100000000,
    5000,
    250000
   ],
   [
    "Heures libérées par mois",
    "h",
    80,
    0,
    100000,
    5,
    300
   ],
   [
    "Valeur d’une heure de travail",
    "DH",
    150,
    0,
    100000,
    1
   ],
   [
    "Coûts récurrents mensuels",
    "DH",
    2000,
    0,
    10000000,
    1
   ]
  ],
  "Délai de retour estimé",
  "Multipliez les heures libérées par leur valeur, puis retirez les frais mensuels. Divisez le coût initial par le gain mensuel positif pour estimer le délai de retour.",
  "Le temps libéré ne devient une économie que s’il peut être réutilisé. Le calcul suppose des gains constants dès le premier mois et ignore les effets de financement et de fiscalité.",
  "Avec 80 heures à 150 DH et 2 000 DH de frais par mois, le gain valorisé est de 10 000 DH par mois. Il faut six mois pour compenser les 60 000 DH investis.",
  "/services/transformation-digitale",
  "Étudier une automatisation"
 ]
]
export const toolRoutes=Object.fromEntries(tools.map(([slug,,title,desc])=>['/simulateurs/'+slug,[title,desc]]))
export function compute(kind,values){
 const [a,b,c,d,e]=values
 const money=n=>new Intl.NumberFormat('fr-FR',{maximumFractionDigits:2}).format(n)+' DH'
 const line=(t,n)=>[t,money(n)]
 if(kind==='revenu-mission'){
  const bill=a*b,fees=bill*c/100
  return [money(bill-fees-d-e),[line('Facturation HT',bill),line('Frais de gestion',fees),line('Dépenses',d),line('Retenues saisies',e)]]
 }
 if(kind==='tjm'){
  const total=(a+c+d)/(1-e/100),rate=Math.ceil((a+c+d)*100/((100-e)*b))
  return [money(rate)+'/jour',[line('Facturation nécessaire',total),line('Facturation au TJM arrondi',rate*b),line('Solde après frais et retenues',rate*b*(100-e)/100-c-d)]]
 }
 if(kind==='budget-projet'){
  const work=a*b,extra=(work+c)*d/100
  return [money(work+c+extra),[line('Prestation',work),line('Coûts fixes',c),line('Réserve',extra)]]
 }
 if(kind==='rentabilite'){
  const gain=b*c-d,net=gain*12-a
  return [gain<=0?'Non atteint':(a/gain<0.1?'Moins de 0,1':new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(a/gain))+' mois',[line('Temps valorisé par mois',b*c),line('Gain mensuel après frais',gain),line('Solde à douze mois',net),['Retour sur investissement à un an',new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(net*100/a)+' %']]]
 }
 throw new Error('Outil inconnu')
}
export function attachCalculators(compute){
 for(const box of document.querySelectorAll('[data-calc]')){
  const nums=Array.from(box.querySelectorAll('input[type=number]'))
  const find=s=>box.querySelector(s)
  const result=find('[data-total]'),rows=Array.from(box.querySelectorAll('[data-part]'))
  const warn=find('[data-warning]'),save=find('[data-save]'),compare=find('[data-compare]')
  const read=()=>nums.map(n=>n.valueAsNumber)
  const refresh=()=>{
   for(const n of nums){
    n.setAttribute('aria-invalid',String(!n.validity.valid))
    const r=n.closest('label').parentNode.querySelector('[type=range]')
    if(r&&n.validity.valid){r.max=Math.max(+r.dataset.limit,+n.value);r.value=n.value}
   }
   const bad=nums.find(n=>!n.validity.valid)
   warn.textContent=bad?bad.dataset.label+' attend une valeur de '+bad.min+' à '+bad.max+(bad.step==='1'?' en nombres entiers.':' par pas de '+bad.step+'.'):''
   if(save)save.disabled=!!bad
   if(bad){result.textContent='À compléter';rows.forEach(x=>x.textContent='—');return}
   const [amount,lines]=compute(box.dataset.calc,read())
   result.textContent=amount
   rows.forEach((row,i)=>row.textContent=lines[i][1])
  }
  for(const field of box.querySelectorAll('[data-field]')){
   const n=field.querySelector('input[type=number]'),r=field.querySelector('[type=range]')
   if(r)r.oninput=()=>{n.value=r.value;refresh()}
   n.oninput=refresh
  }
  if(save)save.onclick=()=>{
   const title=document.createElement('strong'),p=document.createElement('p')
   title.textContent='Scénario de référence · '+result.textContent
   p.textContent=nums.map(n=>n.dataset.label+' '+n.value+' '+n.dataset.unit).join(' · ')
   compare.replaceChildren(title,p);compare.hidden=false
   save.textContent='Remplacer la référence'
  }
  if(find('[data-clear]'))find('[data-clear]').onclick=()=>{for(const n of nums)n.value=n.defaultValue;compare.hidden=true;compare.replaceChildren();save.textContent='Comparer un scénario';refresh()}
  if(find('[data-print]'))find('[data-print]').onclick=()=>window.print()
  refresh()
 }
}

export const sectorCases=[
 [
  "Banque et assurance",
  "Suivre un dossier incomplet",
  "Lorsqu’un justificatif manque, le gestionnaire doit pouvoir identifier la pièce concernée, la personne qui peut la consulter et la prochaine action.",
  "Un dossier fictif passe d’une agence au siège. Seul le service habilité retrouve les pièces et le journal des décisions.",
  "cloud-cybersecurite"
 ],
 [
  "Télécommunications",
  "Repérer les interventions en retard",
  "Croiser les demandes entrantes, les créneaux réservés et les comptes rendus pour distinguer une intervention reportée d’une intervention oubliée.",
  "Un rendez-vous replanifié change de période dans le rapport sans être compté deux fois.",
  "data-ia"
 ],
 [
  "Industrie",
  "Organiser la maintenance des équipements",
  "Sur une ligne de production, le chef d’équipe a besoin de retrouver les dernières interventions avant de planifier un arrêt.",
  "Une panne déclarée en fin de poste apparaît dans la liste de relève avec sa priorité, son responsable et son historique.",
  "assistance-technique"
 ],
 [
  "Distribution",
  "Réconcilier le stock et les ventes",
  "Relier les commandes en ligne aux mouvements du dépôt pour éviter de promettre une unité déjà réservée.",
  "Deux commandes simultanées pour le dernier produit déclenchent une seule réservation et une alerte explicite.",
  "developpement"
 ],
 [
  "Transport et logistique",
  "Suivre une livraison partielle",
  "Donner au service client une vue commune sur les colis expédiés, ceux en attente et les preuves de livraison.",
  "Une commande de trois colis dont deux ont été livrés reste ouverte et affiche le colis manquant.",
  "transformation-digitale"
 ],
 [
  "Services numériques",
  "Préparer une mise en production",
  "Clarifier la procédure de livraison d’une application, les tests attendus et les conditions de retour à la version précédente.",
  "Une équipe différente de celle qui a développé le logiciel sait le déployer sur un environnement de test à partir du guide.",
  "cloud-cybersecurite"
 ],
 [
  "Hôtellerie et tourisme",
  "Rapprocher les réservations et les disponibilités",
  "Dans un hôtel à Marrakech, une annulation peut arriver par un autre canal que la réservation. Il faut relier les deux événements pour libérer la chambre.",
  "Une annulation fictive met à jour le planning et les disponibilités sans altérer les autres nuits du séjour.",
  "developpement"
 ],
 [
  "PME et groupes multisites",
  "Choisir entre un outil commun et plusieurs applications",
  "Une entreprise présente à Casablanca et Marrakech veut harmoniser ses achats tout en conservant des seuils de validation propres à chaque site.",
  "Une même commande test suit le bon circuit selon le site et le montant. Le coût de chaque solution inclut la formation et le support.",
  "conseil-it"
 ]
]
export const toolQuestions=[
 [
  "Le TJM correspond-il à un salaire ?",
  "Le taux journalier moyen indique ce que vous facturez pour une journée. Pour estimer ce qu’il reste à la fin du mois, il faut aussi connaître les jours facturés, les frais et les retenues."
 ],
 [
  "Les simulateurs calculent-ils les cotisations et l’impôt au Maroc ?",
  "Non. Vous renseignez les retenues à partir de vos propres documents. Les exemples n’appliquent aucun taux légal ou commercial de Digitalio."
 ],
 [
  "Puis-je comparer deux missions ?",
  "Dans un simulateur, saisissez la première hypothèse puis choisissez « Comparer un scénario ». Modifiez les valeurs pour lire le nouveau résultat avec la référence. Vous pouvez imprimer la comparaison."
 ],
 [
  "Où sont conservés mes chiffres ?",
  "Les calculs ont lieu dans cette page. Vos chiffres ne sont pas transmis à Digitalio. Réinitialisez les paramètres pour supprimer la comparaison."
 ],
 [
  "Comment estimer le coût d’une équipe ?",
  "Additionnez les jours de chaque intervenant. Pour trouver le tarif moyen, divisez le coût total des interventions par cette charge cumulée. Ajoutez les licences et la formation une seule fois."
 ],
 [
  "Que préparer avant une mission informatique ?",
  "Précisez le livrable, le calendrier, le nombre de jours, les critères de validation et le mode de facturation. Une fiche imprimable est disponible dans les ressources."
 ]
]
export const portals={
 '/consultants':['Espace consultants IT','Préparez une mission au Maroc, estimez votre tarif journalier et clarifiez les conditions de livraison avec votre interlocuteur.','Consultants IT au Maroc | TJM et préparation de mission'],
 '/services':['Nos services informatiques','Choisissez votre point de départ selon le problème à résoudre, les outils en place et les compétences dont vous avez besoin.','Services informatiques au Maroc | Digitalio'],
 '/secteurs':['L’informatique au quotidien dans votre secteur','Huit situations de travail pour passer d’une difficulté métier à un projet IT vérifiable. Ces exemples sont illustratifs et ne désignent aucun client de Digitalio.','Projets IT par secteur au Maroc | Digitalio'],
 '/simulateurs':['Simulateurs IT en dirhams','Préparez une mission ou chiffrez un projet au Maroc avec vos propres hypothèses. Les calculs sont immédiats, sans inscription et sans envoi de vos chiffres.','Simulateurs de TJM, de revenu et de budget IT au Maroc'],
 '/ressources/fiche-mission':['Fiche de préparation de mission IT','Une trame à imprimer pour cadrer une mission entre un consultant et une entreprise avant le démarrage.'],
 '/ressources/brief-projet':['Cahier des charges simplifié','Une fiche de cadrage à imprimer pour comparer des propositions informatiques sur des bases communes.'],
 '/ressources/fiche-entretien':['Préparer un entretien technique','Préparez une présentation courte de votre expérience et gardez une trace des points à vérifier pendant l’entretien.'],
 ...toolRoutes
}
export const templates=[
 ['fiche-mission','Consultants','Préciser le livrable et la facturation',['Objectif et interlocuteur métier','Livrables inclus et limites de la mission','Dates, lieu et jours de présence','Tarif HT, frais prévus et calendrier de paiement','Accès à prévoir et conditions de confidentialité','Qui valide le travail et comment organiser la passation ?']],
 ['brief-projet','Entreprises','Donner le même périmètre à chaque prestataire',['Quel problème faut-il résoudre et pour qui ?','Un exemple de parcours réussi et un cas d’erreur','Outils existants et données à échanger','Périmètre du premier lot et exclusions','Budget, jalons et personne chargée des arbitrages','Tests de réception, support et documentation attendus']],
 ['fiche-entretien','Candidats','Présenter ses choix techniques',['Poste visé et compétences demandées','Contexte du projet et rôle dans l’équipe','Problème concret à résoudre','Solutions étudiées et raison du choix','Comment le résultat a-t-il été vérifié ?','Questions à poser sur le poste et les prochaines étapes']]
]
