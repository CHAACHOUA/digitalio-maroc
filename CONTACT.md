# Contact Digitalio Maroc

Le site public ne transmet aucune saisie à Vercel tant que l’autorisation et les réglages SMTP manquent. Le visiteur choisit d’ouvrir un brouillon dans sa messagerie puis confirme lui-même son envoi. Un texte copiable est disponible, notamment pour les longs messages. Aucun CV n’est pris en charge.

## Activer le relais SMTP après validation du traitement

1. Vérifier les formalités applicables, le lieu de traitement, les destinataires, la conservation en messagerie et les informations fournies aux visiteurs. Valider le canal de contact indépendamment des candidatures.
2. Dans le projet Vercel, rubrique Settings puis Environment Variables, définir uniquement en production `SMTP_HOST`, `SMTP_PORT` (465 en TLS ou 587 avec STARTTLS), `SMTP_USER`, `SMTP_PASS` (sensible) et `SMTP_FROM` (adresse autorisée du domaine digitalio.fr). Utiliser les paramètres réels du fournisseur de messagerie. Ni le nom du serveur ni le compte d’expédition ne sont déduits du nom de domaine.
3. Vérifier l’authentification du domaine chez le fournisseur. Configurer la limite de requêtes en amont pour /api/contact selon le trafic, la limite en mémoire du relais est propre à chaque instance.
4. Après validation seulement, définir `CONTACT_APPROVED=true` dans le même environnement et redéployer. L’interface et la fonction exigent également `VERCEL_ENV=production`. En prévisualisation, la messagerie du visiteur reste utilisée.
5. Avec autorisation, envoyer une demande fictive et vérifier la réception effective dans contact@digitalio.fr, l’objet exact [DIGITALIO MAROC] et l’adresse de réponse. Le succès affiché signifie acceptation par le serveur SMTP. Il ne garantit pas la livraison finale.
6. Pour suspendre, retirer `CONTACT_APPROVED` et redéployer. En cas d’incident, révoquer également l’identifiant SMTP, y compris pour les anciens déploiements.

Le destinataire et l’objet sont fixes côté serveur. Les paramètres SMTP ne sont jamais intégrés aux fichiers statiques. Les tests utilisent un transport factice sans envoi.
