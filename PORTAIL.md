# Espaces privés Digitalio Maroc

Le site Vercel utilise Supabase Auth et le schéma PostgreSQL privé `digitalio`.
Il ne partage pas les dossiers du site Digitalio Talents hébergé dans ChatGPT.

## Déploiement et configuration

- Appliquer les migrations 002 à 011 dans l'ordre sur une nouvelle base (001 concerne la démo SQLite). Exécuter les scripts `*_test.sql` dans une transaction qui se termine par ROLLBACK.
- Configurer `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY` côté Vercel.
- Dans Supabase Auth > URL Configuration, définir Site URL sur https://www.e-digitalio.com et autoriser https://www.e-digitalio.com/connexion. Ne pas utiliser de wildcard en production.
- Dans Supabase Auth > Emails > SMTP, configurer un expéditeur Google Workspace autorisé. Ne pas recopier le secret dans le dépôt. Conserver la vérification des adresses et la MFA du personnel.
- Le premier administrateur est autorisé via la table `digitalio.portal_invites`. Il doit ouvrir son lien de connexion et configurer son authentificateur. Les invitations suivantes sont créées dans son espace.
- Ouvrir `real_collection`, `candidate_accounts`, `company_accounts` seulement après vérification réelle du parcours de messagerie, validation des données et des mentions. Le Super Admin avec MFA peut ensuite ouvrir ou suspendre les nouvelles inscriptions dans « Ouverture des comptes » (`candidate_registration`, `company_registration`) sans bloquer les comptes existants. L'inscription enregistre la version de la notice et, pour les candidats et consultants, un choix distinct et modifiable de conservation pour les futures opportunités. Conserver `cv_upload` fermé jusqu'à l'intégration et au test de l'analyse antivirus. Les services réglementés restent verrouillés en l'absence de validation dédiée.

## Fonctions

Le candidat ou le consultant peut modifier son profil, ses années d'expérience, ses compétences, sa disponibilité et ses préférences. L'entreprise peut modifier ses coordonnées, créer une demande structurée et consulter son historique. Seuls les comptes membres actifs voient leurs propres demandes. L'espace RH et l'espace commercial ont des périmètres distincts. Le Super Admin peut gérer les autorisations et consulter le journal d'activité. Les filtres des listes portent sur les 100 derniers dossiers autorisés.

Les notifications internes sont enregistrées en base. Le serveur tente un envoi SMTP de notification lors de la création de comptes ou de besoins, sans CV ni données détaillées ; si SMTP échoue, l'enregistrement en base reste valide.

Les comptes clients ne constituent pas une publication d'offres, un recrutement pour tiers ou une autorisation de portage salarial. Un ATS complet et la migration de données depuis Digitalio Talents seront traités séparément.

## Connexion et validation des entreprises

Les candidats et consultants partagent un espace unique. L'inscription utilise Supabase Auth par adresse e-mail et mot de passe (minimum 12 caractères, maximum 72 octets), avec confirmation PKCE dans le navigateur d'origine. Le mot de passe ne transite pas par la base de données Digitalio. Les liens de récupération utilisent une session dédiée et le mot de passe n'est jamais stocké dans le navigateur. Les comptes staff peuvent toujours utiliser leur lien de connexion et leur MFA via /admin.

Les entreprises sont en attente par défaut. Le Super Admin avec MFA peut valider, suspendre ou remettre en attente depuis l'onglet Entreprises. Le statut est enregistré et audité en base. Les besoins privés peuvent être transmis avant validation. Après validation, les membres actifs de l’entreprise peuvent consulter le catalogue des dossiers de compétences anonymisés.

## Jobboard et ATS

Les migrations 009 et 010 ajoutent les champs des offres, les candidatures, les notes RH et les projections contrôlées. Les offres internes sont créées en brouillon et ne deviennent publiques qu'après confirmation explicite par RH/Super Admin avec MFA. Toute modification retire l'offre de la publication. Le jobboard, les offres récentes et le sitemap interrogent les offres réelles non expirées. Le candidat authentifié peut postuler sans CV, suivre les statuts et recevoir des notifications. Le tableau RH comprend des filtres, une vue Kanban (glisser-déposer ou sélection du statut), les notes et une CVthèque de métadonnées. Les résultats ATS récents sont limités à 200 par catégorie. Les fichiers restent privés et leur dépôt/consultation restent fermés jusqu'au raccordement d'une analyse antivirus effective.

Les entreprises approuvées peuvent proposer des offres uniquement après ouverture juridique de la fonction recrutement; celles-ci exigent une validation RH avant publication. Aucun compte entreprise ne peut consulter la CVthèque. Le staffing et le portage nécessitent leurs propres drapeaux réglementaires.

## Dossiers de compétences

Le candidat complète son dossier depuis son espace. Le modèle Digitalio contient la synthèse, les compétences, les outils, les missions, la formation, les langues et la disponibilité. Le candidat décide séparément s’il autorise la présentation de son dossier anonymisé et peut retirer ce partage à tout moment. Le dépôt de CV réutilise le parcours privé décrit ci-dessus.

Le RH ou le Super Admin connecté avec MFA relit le dossier et retire les éléments identifiants avant publication. Une modification par le candidat entraîne une nouvelle relecture. Le catalogue des entreprises validées contient uniquement les versions relues des dossiers disponibles. Le dossier s’imprime et s’enregistre en PDF depuis le navigateur.
