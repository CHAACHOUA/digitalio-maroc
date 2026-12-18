# Digitalio Maroc • Guide de démarrage et de mise en service

**Version locale de démonstration.** Ne saisir aucune donnée personnelle, aucun CV réel ni document confidentiel. Le projet est conçu pour tester les parcours et les droits avec des données fictives. Aucun courriel ne part de cette version.

## Site public sur Vercel

[Digitalio Maroc](https://digitalio-maroc.vercel.app/) publie uniquement le contenu statique de `dist`. Le serveur local, la base, les documents et les écrans de gestion restent hors ligne. Les boutons de démonstration vérifient un exemple dans le navigateur sans envoyer de demande. La publication sur Vercel reste manuelle tant que son application GitHub n’a pas accès au dépôt.

Depuis la racine du dépôt, lancer `node build.mjs`, puis `node test.mjs` avant tout déploiement. Le fichier `vercel.json` indique le dossier public. Pour vérifier une évolution, déployer un aperçu, contrôler les pages et les restrictions d’accès, puis publier la même version. Conserver les fichiers WebP source dans `media` et la photo principale dans `dist/equipe.webp`. La construction produit également une copie autonome dans `../outputs/Accueil.html`.

Le module `editorial.mjs` regroupe les trois guides publiés, les exemples de projets, les légendes et les coordonnées fournies. Le RC et l’ICE restent à renseigner sur justificatif. Les huit brouillons du CMS local sont séparés. Le blog, les guides, les espaces Consultants, Services et Secteurs, les simulateurs et les fiches ressources sont indexables sur le domaine Vercel. Les quatre outils de calcul utilisent des hypothèses saisies localement dans le navigateur. Les formules et exemples sont regroupés dans `simulateurs.mjs`. Ils n’appliquent aucune règle de paie ou de fiscalité. Les fiches sont imprimables via le navigateur. Les autres pages de démonstration portent une directive noindex. Lors du changement de domaine, remplacer la constante `base` dans `view.mjs`, reconstruire le site et vérifier les liens canoniques, le sitemap et les redirections.

## Démarrer en cinq minutes

1. Extraire entièrement le ZIP dans un dossier privé accessible en écriture. Pour une visite sans installation, ouvrir le fichier Accueil.html dans le dossier outputs. Les formulaires de cette version hors ligne ne sont pas connectés à la base.
2. Pour accéder à l’administration, utiliser Node.js 24.11 ou ultérieur. Version testée 24.11.1. Aucune commande npm install n’est nécessaire. Le message indiquant que node:sqlite est expérimental est attendu.
3. Dans le dossier site sous Windows, ouvrir Demarrer.cmd. Sur les autres systèmes, ouvrir un terminal privé dans site et exécuter `node start.mjs`.
4. Choisir une phrase secrète de 16 caractères minimum et la confirmer. La saisie est masquée. Garder cette phrase dans un gestionnaire de mots de passe. Elle sera nécessaire au prochain démarrage.
5. Le premier lancement crée l’identifiant fictif admin@example.invalid et affiche un mot de passe unique et une clé MFA. Importer manuellement cette clé dans une application d’authentification TOTP réglée sur 30 secondes, SHA1 et six chiffres. Enregistrer les deux secrets séparément. Ne pas les envoyer dans un message. Appuyer sur Entrée.
6. Accéder au [site local](http://127.0.0.1:4173/) puis à [l’administration](http://127.0.0.1:4173/admin/login). Utiliser un nouveau code à chaque connexion. Arrêter le serveur avec Ctrl+C.

La base est dans le répertoire digitalio-prive, à côté du dossier site. Garder ensemble demo.db et verrou.json, qui contient le sel et une empreinte de contrôle. Stocker la phrase ailleurs. Un second projet installé dans le même dossier parent peut partager la base. Pour l’isoler, définir DIGITALIO_DATA avant le premier démarrage. Aucun identifiant opérationnel, mot de passe ou fichier de base n’est livré.

## Essayer les parcours

- Ouvrir Espace candidats, choisir le dépôt de CV et suivre le scénario fictif. Le test serveur crée une référence et une candidature associée au profil d’exemple. Une candidature depuis une offre active conserve le lien vers cette offre. La case de conservation en vivier est indépendante.
- Dans Candidatures, ouvrir le dossier, choisir une étape et un responsable, ajouter une note ou programmer un entretien. Le tableau et le Kanban utilisent les mêmes dossiers. La liste Candidats permet de filtrer sur plusieurs termes, de mettre à jour les tags et la disponibilité, d’archiver une fiche et d’exporter lorsque le rôle le permet.
- Dans Espace entreprises, transmettre un besoin fictif. Le CRM crée la demande et une opportunité. Dans Pipeline commercial, renseigner la qualification, le responsable et la prochaine action. Aucun besoin ne devient automatiquement une offre.
- Dans Utilisateurs et droits, inviter une adresse fictive puis ouvrir le lien dans une session de navigation distincte. Il dure une heure et ne déclenche aucun e-mail. Configurer la MFA, puis attendre le prochain code pour se connecter. Changer les droits, réinitialiser ou révoquer un compte invalide ses sessions.
- Dans Contenus du site, sauvegarder un brouillon puis le relire avant de publier la version enregistrée. La rubrique interface gère les libellés, les boutons, les coordonnées vérifiées et la photo parmi les médias locaux approuvés. La rubrique specialites gère les domaines techniques. Les sections structurantes restent dans le code.
- Les huit articles du CMS local commencent en brouillon. Leur édition les remet en brouillon. Une publication requiert la validation du Super Admin. Contrôler tous les faits, sources et sujets réglementés avant validation. Les offres exigent un brouillon, une validation explicite et une échéance valide. L’expiration prend en compte le jour au Maroc. Ne jamais publier de poste fictif.
- Les scénarios enregistrés génèrent des notifications suspendues. Les documents de démonstration sont fournis pour l’essai du circuit de stockage et de lecture. Il n’existe pas de point de collecte de documents personnels ouvert.

## Architecture et exploitation

Le site utilise des modules JavaScript, du CSS adaptatif et un serveur Node.js sans dépendances à installer. Les fichiers catalog.mjs, view.mjs et forms.mjs sont communs au rendu HTML côté serveur et à la construction statique. Les images WebP générées illustrent les sujets des pages. Elles ne présentent pas les salariés ou les locaux de Digitalio. Le symbole vectoriel et le lettrage reprennent ceux de digitalio.fr. Le dossier media contient les instructions d’intégration de Montserrat, Inter et des images. Sans les fichiers de polices, les styles utilisent les fontes locales disponibles.

Depuis le dossier site, exécuter les commandes suivantes selon le besoin.

| Commande | Fonction |
|---|---|
| `node build.mjs` | Régénération des pages de dist et de ../outputs/Accueil.html depuis les contenus initiaux. Les changements de la base restent propres au serveur. |
| `node test.mjs` | Tests en mémoire des gestionnaires de requêtes avec une base temporaire supprimée à la fin. Les tests requièrent un aperçu déjà construit. |
| `node start.mjs` | Démonstration locale persistante avec phrase secrète. |
| `node server.mjs init` | Autre mode de configuration pour un opérateur disposant d’une clé serveur externe. Initialisation unique sur une base distincte. |
| `node server.mjs` | Exécution en mode clé externe. |
| `node server.mjs backup` | Sauvegarde SQLite dans le répertoire privé en mode clé externe. |

Ne pas mélanger le lanceur interactif et le mode clé externe. Dans ce dernier, injecter DIGITALIO_KEY, 32 octets aléatoires encodés en 64 caractères hexadécimaux, par un gestionnaire de secrets. ADMIN_EMAIL fixe l’identifiant initial. PORT vaut 4173 par défaut. PUBLIC_ORIGIN doit correspondre à l’origine HTTPS exacte derrière un proxy de test privé. Celui-ci doit préserver Host. Le serveur écoute sur 127.0.0.1. Ne jamais exposer le répertoire de développement, la base, les secrets ou les sauvegardes via un serveur de fichiers.

Les activités réglementées sont verrouillées à deux niveaux. Après validation juridique documentée, un opérateur peut fixer VALIDATED_SERVICES aux seuls identifiants autorisés parmi recrutement-it, staffing-it et portage-salarial, séparés par des virgules. Le Super Admin doit ensuite activer chaque service dans Paramètres. Un retrait de la liste serveur suivi d’un redémarrage bloque le service. Cette manipulation ne déverrouille pas la collecte réelle.

## Données et droits

Le schéma SQLite de démonstration utilise des clés étrangères, des transactions, des identifiants uniques et des horodatages. La migration est dans migrations/001.sql.

| Domaine | Tables |
|---|---|
| Identité | profiles, roles, user_roles, invitations, sessions |
| Ressources humaines | candidates, candidate_documents, candidate_skills, candidate_experiences, candidate_consents, applications, jobs, interviews |
| Entreprises | companies, company_contacts, company_requests, company_documents, opportunities |
| Contenu | services, articles, site_settings, feature_flags |
| Traçabilité | notes, activity_logs, submissions, notifications, tickets |
| Préparation des évolutions | candidate_portfolio, talent_ai_queue |

Le Super Admin contrôle les accès et la publication des contenus. Le rôle RH traite les candidatures et les offres, avec une vue limitée des entreprises. Les droits CV et export sont attribués séparément. Le commercial accède au CRM sans accès aux CV. L’éditeur prépare les articles et textes. Les contrôles sont appliqués par le serveur, avec une vue SQL supplémentaire pour les documents RH. SQLite ne propose pas les politiques RLS de PostgreSQL.

Les mots de passe sont dérivés avec scrypt. La session MFA comporte un cookie HttpOnly SameSite Strict, une durée maximale de huit heures et une limitation à une session par compte. Les écritures vérifient l’origine et les en-têtes attendus. Les téléchargements utilisent des liens temporaires de 60 secondes liés à la session et consommables une seule fois. Les documents et les secrets de double authentification sont chiffrés en AES-GCM. La base complète n’est pas chiffrée par l’application.

## Conditions à réunir avant une mise en production

1. Séparer développement, préproduction privée et production. Valider au Maroc les activités, le responsable de traitement, les mentions, les finalités, les durées, les destinataires, les modalités d’exercice des droits et les formalités applicables au titre de la loi 09-08. Vérifier les transferts, sauvegardes et sous-traitants avant tout traitement réel. Consulter les [conditions de la CNDP](https://www.cndp.ma/conditions/) et sa [procédure de notification](https://www.cndp.ma/notifier-un-traitement/).
2. Choisir une infrastructure validée. Pour un déploiement multiutilisateur, préparer PostgreSQL avec politiques RLS et tester les rôles en préproduction. Le dossier dist seul ne donne accès ni à l’API ni à l’administration. La version serveur nécessite un hébergement Node avec stockage persistant ou un portage vers le fournisseur retenu.
3. Ajouter le canal de collecte réelle séparément des exemples. Prévoir validation métier, preuve des choix de conservation, protection antispam distribuée, quotas, stockage privé et quarantaine. Le module security.mjs contient des contrôles préliminaires PDF et DOCX et un adaptateur CLAMDSCAN à raccorder. MAX_UPLOAD_BYTES vaut par défaut 10485760. Bloquer les documents sans analyse positive et faire auditer la chaîne de validation et de téléchargement. Voir le [guide OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
4. Faire valider les adresses de emails.mjs. Les sept modèles sont en texte brut. Configurer le transport avec un fournisseur autorisé, une file de traitement, la déduplication et la reprise des erreurs. Ne joindre aucun CV. Vérifier SPF sans doublon, les clés DKIM et DMARC avec le fournisseur. Les boîtes ne sont pas présentées comme actives.
5. Sauvegarder à froid la base après arrêt et le fichier de verrouillage du lanceur. Chiffrer les copies, séparer les clés et effectuer une restauration dans une instance isolée avant toute remise en service. Prévoir les règles de purge et la surveillance des erreurs sans pièces, jetons ou données personnelles dans les journaux. En cas d’incident, suspendre les entrées, révoquer les sessions, préserver les journaux, évaluer les obligations de notification et vérifier la restauration.
6. Après accord, inventorier la zone DNS et conserver les MX et TXT existants. Préparer e-digitalio.com et www chez l’hébergeur. Configurer les seuls enregistrements web indiqués par le fournisseur. Provisionner HTTPS pour les deux noms et rediriger www et HTTP en 301 vers https://e-digitalio.com en conservant le chemin et les paramètres. Prévoir un retour aux anciennes valeurs. Aucun DNS n’a été modifié.
7. Conserver noindex en test. Adapter le mode production, le sitemap, les canoniques, X-Robots-Tag et les métadonnées des seules pages publiques après autorisation. Laisser les espaces privés protégés et non indexables. Contrôler les données structurées et soumettre le sitemap à Google Search Console. Réserver JobPosting aux offres vérifiées et complètes. Tester le clavier, les petits écrans, Safari, Android et les Core Web Vitals avant lancement.

Les comptes personnels candidats, les versions anglaise et arabe avec lecture droite à gauche, LinkedIn, Lemlist, le CRM externe et l’IA restent des évolutions. Les futures analyses de CV devront prévoir droits individuels, correction, traçabilité et validation humaine. Aucun CV n’est transféré à une IA.
