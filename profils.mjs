export const roles=[
  {
    "slug": "full-stack",
    "name": "Développeur full stack",
    "family": "Développement",
    "icon": "code",
    "skills": [
      "Java",
      "Spring Boot",
      "React",
      "Angular",
      "SQL"
    ],
    "mission": "Prendre en charge une fonctionnalité de l’écran jusqu’à la base de données.",
    "context": "Votre équipe produit a besoin d’une personne qui puisse faire évoluer à la fois le parcours utilisateur et les services métier.",
    "question": "Décrire une fonctionnalité livrée de bout en bout et expliquer comment une erreur renvoyée par le serveur apparaît à l’écran.",
    "proof": "Une démonstration du parcours, ses tests et une revue de code."
  },
  {
    "slug": "back-end",
    "name": "Développeur back-end",
    "family": "Développement",
    "icon": "code",
    "skills": [
      "Java",
      ".NET",
      "Python",
      "Node.js",
      "API"
    ],
    "mission": "Fiabiliser les services utilisés par vos applications et leurs échanges de données.",
    "context": "Le volume de commandes augmente et l’équipe doit gérer les erreurs, les doublons et les traitements différés.",
    "question": "Comment empêcher une même commande reçue deux fois de créer deux factures ?",
    "proof": "Un contrat d’API, des tests d’intégration et des règles de reprise."
  },
  {
    "slug": "front-end",
    "name": "Développeur front-end",
    "family": "Développement",
    "icon": "code",
    "skills": [
      "React",
      "Angular",
      "Vue.js",
      "TypeScript",
      "Next.js"
    ],
    "mission": "Améliorer les parcours web, leur accessibilité et leur comportement sur mobile.",
    "context": "Vos designers ont préparé un nouveau parcours et cherchent un relais technique pour le rendre utilisable sur tous les écrans.",
    "question": "Montrer comment tester un formulaire au clavier et comment annoncer une erreur de saisie.",
    "proof": "Des composants documentés et un parcours testé sur plusieurs tailles d’écran."
  },
  {
    "slug": "data-engineer",
    "name": "Data engineer",
    "family": "Data et IA",
    "icon": "layers",
    "skills": [
      "Python",
      "SQL",
      "Spark",
      "ETL",
      "Airflow"
    ],
    "mission": "Rendre les données de plusieurs applications exploitables par les équipes métier.",
    "context": "Le reporting dépend encore d’exports manuels. Les données arrivent en retard ou comportent des doublons.",
    "question": "Que se passe-t-il si le fichier de ventes de lundi arrive après celui de mardi ?",
    "proof": "Un flux rejouable, des contrôles de qualité et un suivi des rejets."
  },
  {
    "slug": "analyste-bi",
    "name": "Data analyst et consultant BI",
    "family": "Data et IA",
    "icon": "chart",
    "skills": [
      "Power BI",
      "DAX",
      "SQL",
      "Excel"
    ],
    "mission": "Définir les indicateurs avec les métiers et expliquer les écarts entre les rapports.",
    "context": "La direction commerciale et les agences obtiennent des chiffres différents sur la même période.",
    "question": "Comment rapprocher deux totaux si les retours ne sont pas enregistrés le jour de la vente ?",
    "proof": "Des définitions validées, un rapport et une vérification sur un échantillon."
  },
  {
    "slug": "ia",
    "name": "Ingénieur IA et machine learning",
    "family": "Data et IA",
    "icon": "chart",
    "skills": [
      "Python",
      "ML",
      "NLP",
      "MLOps"
    ],
    "mission": "Évaluer un usage de l’IA sur des exemples représentatifs et mesurer ses limites.",
    "context": "Le support souhaite classer des demandes par thème en gardant la possibilité de corriger les suggestions.",
    "question": "Comment comparer un modèle à des règles simples lorsque certaines catégories sont rares ?",
    "proof": "Un protocole de test, une analyse des erreurs et des critères de revue humaine."
  },
  {
    "slug": "cloud-devops",
    "name": "Ingénieur cloud et DevOps",
    "family": "Cloud et sécurité",
    "icon": "cloud",
    "skills": [
      "AWS",
      "Azure",
      "GCP",
      "Kubernetes",
      "CI/CD",
      "Terraform"
    ],
    "mission": "Accompagner les équipes applicatives dans leurs déploiements et la gestion du cloud.",
    "context": "Les mises en production dépendent de quelques personnes et les environnements divergent.",
    "question": "Comment l’équipe vérifie-t-elle qu’elle pourra revenir à la version précédente ?",
    "proof": "Une chaîne de déploiement, des alertes utiles et un exercice de reprise."
  },
  {
    "slug": "cybersecurite",
    "name": "Consultant cybersécurité",
    "family": "Cloud et sécurité",
    "icon": "shield",
    "skills": [
      "IAM",
      "SOC",
      "SIEM",
      "ISO 27001"
    ],
    "mission": "Clarifier les droits d’accès et aider les équipes à traiter les alertes prioritaires.",
    "context": "Une réorganisation impose de revoir les habilitations sur plusieurs applications.",
    "question": "Comment organiser une revue des accès avec les responsables métier ?",
    "proof": "Une matrice des habilitations et un plan de correction suivi."
  },
  {
    "slug": "systemes-reseaux",
    "name": "Ingénieur systèmes et réseaux",
    "family": "Cloud et sécurité",
    "icon": "tools",
    "skills": [
      "Linux",
      "Windows Server",
      "Réseaux",
      "Supervision"
    ],
    "mission": "Assurer la continuité des services et la visibilité sur les incidents des différents sites.",
    "context": "Les équipes de plusieurs agences signalent des interruptions intermittentes difficiles à localiser.",
    "question": "Quels éléments recueillir pour distinguer une panne locale d’une indisponibilité générale ?",
    "proof": "Une cartographie, des contrôles de disponibilité et une procédure de diagnostic."
  },
  {
    "slug": "architecte-si",
    "name": "Architecte solutions",
    "family": "Pilotage et ERP",
    "icon": "layers",
    "skills": [
      "Architecture SI",
      "API",
      "Microservices",
      "Intégration"
    ],
    "mission": "Définir les responsabilités et les échanges entre les applications du système d’information.",
    "context": "Un nouvel outil de gestion doit cohabiter avec les applications historiques sans interrompre les ventes.",
    "question": "Quelle application doit faire référence lorsque deux outils modifient la même information ?",
    "proof": "Un dossier de décision, une cartographie des flux et une trajectoire de transition."
  },
  {
    "slug": "erp",
    "name": "Consultant ERP et CRM",
    "family": "Pilotage et ERP",
    "icon": "layers",
    "skills": [
      "SAP",
      "Odoo",
      "Dynamics 365",
      "CRM"
    ],
    "mission": "Traduire les attentes des utilisateurs en règles de gestion et accompagner la prise en main.",
    "context": "Votre entreprise harmonise les achats entre sites tout en gardant des circuits de validation distincts.",
    "question": "Comment vérifier qu’une commande est approuvée par la bonne personne dans chaque agence ?",
    "proof": "Des scénarios métier, une recette tracée et des supports de formation."
  },
  {
    "slug": "chef-projet",
    "name": "Chef de projet IT",
    "family": "Pilotage et ERP",
    "icon": "compass",
    "skills": [
      "PMO",
      "AMOA",
      "Agile",
      "Scrum Master"
    ],
    "mission": "Coordonner les équipes et obtenir les arbitrages nécessaires au bon moment.",
    "context": "Plusieurs équipes partagent une échéance, avec des dépendances difficiles à suivre.",
    "question": "Comment rendre visible un retard qui menace une autre équipe et préparer un arbitrage ?",
    "proof": "Un planning partagé, un suivi des risques et des décisions consignées."
  },
  {
    "slug": "product-owner",
    "name": "Product Owner et Business Analyst",
    "family": "Pilotage et ERP",
    "icon": "users",
    "skills": [
      "Backlog",
      "Agile",
      "Analyse métier",
      "Jira"
    ],
    "mission": "Transformer un besoin métier en priorités compréhensibles par les équipes produit.",
    "context": "Le portefeuille de demandes augmente mais les critères d’acceptation restent flous.",
    "question": "Comment découper un besoin trop large en une première version utile aux utilisateurs ?",
    "proof": "Des priorités argumentées et des critères de validation illustrés."
  },
  {
    "slug": "qa",
    "name": "Ingénieur QA et tests",
    "family": "Qualité et support",
    "icon": "check",
    "skills": [
      "Playwright",
      "Selenium",
      "Cypress",
      "Tests API"
    ],
    "mission": "Préparer la recette et automatiser les contrôles des parcours critiques.",
    "context": "Les versions se succèdent et les mêmes anomalies reviennent régulièrement.",
    "question": "Quels cas automatiser en premier lorsque le temps de recette est limité ?",
    "proof": "Un plan de test, des scénarios automatisés et un suivi des anomalies."
  },
  {
    "slug": "support",
    "name": "Technicien support IT",
    "family": "Qualité et support",
    "icon": "tools",
    "skills": [
      "ITSM",
      "Help desk",
      "N1 à N3",
      "Microsoft 365"
    ],
    "mission": "Traiter les demandes des utilisateurs et orienter les incidents complexes vers la bonne équipe.",
    "context": "Le volume de tickets augmente et les demandes urgentes se mélangent aux questions courantes.",
    "question": "Quels éléments transmettre à l’équipe de niveau supérieur pour éviter un nouvel aller-retour ?",
    "proof": "Une file de demandes priorisées et des procédures de résolution à jour."
  }
]
