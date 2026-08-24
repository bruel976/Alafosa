# PRD — API Backend ArtisanMada / Alafosa

**Version** : 1.0
**Auteur** : Équipe projet Alafosa
**Statut** : Draft — à valider avant développement (TP10)
**Stack cible** : Laravel (PHP), MySQL, API REST consommée par une application React (SPA)

---

## 1. Contexte et objectif

### 1.1 Contexte
Alafosa est une plateforme e-commerce de type marketplace permettant à une coopérative d'artisans malgaches de vendre en ligne leurs produits (vannerie, broderie, épices, objets en bois) à une clientèle internationale. La plateforme met en relation trois types d'utilisateurs : **Client**, **Vendeur (artisan)** et **Administrateur**, avec un acteur externe, le **Transporteur**, intervenant dans le processus de livraison.

### 1.2 Objectif de ce document
Définir précisément le périmètre fonctionnel et technique de l'**API backend** (Laravel) qui alimentera l'application cliente React, avec un niveau d'exigence permettant un développement propre, robuste, testé et maintenable.

### 1.3 Hors périmètre (v1)
- Système de paiement intégré (aucune passerelle de paiement en ligne en v1)
- Application mobile native (l'API doit néanmoins être conçue pour la supporter ultérieurement sans modification)
- Microservices / architecture distribuée (une seule application Laravel monolithique modulaire)

---

## 2. Architecture générale

### 2.1 Style d'architecture
Architecture **3-tiers** :

| Couche | Technologie | Responsabilité |
|---|---|---|
| Présentation | React (SPA) | Affichage, interactions utilisateur |
| Métier / API | Laravel (API REST) | Logique métier, authentification, validation, orchestration |
| Données | MySQL | Persistance des données |

### 2.2 Organisation interne du backend (pattern MVC + couche service)
Pour éviter des contrôleurs surchargés ("fat controllers"), l'API doit respecter la séparation suivante :

```
Route → Controller → Form Request (validation) → Service → Model (Eloquent) → Resource (réponse JSON)
```

| Composant | Rôle | Règle |
|---|---|---|
| **Controller** | Reçoit la requête HTTP, délègue au service, retourne une Resource | Ne contient aucune logique métier ni requête complexe |
| **Form Request** | Valide et autorise la requête entrante | Une classe dédiée par action (ex. `StoreProduitRequest`) |
| **Service** | Contient la logique métier (ex. vérification de stock, calcul de total) | Un service par domaine métier (ex. `CommandeService`) |
| **Model (Eloquent)** | Représente une entité et ses relations | Pas de logique métier complexe dans les modèles |
| **Resource** | Formate les données renvoyées en JSON | Garantit une réponse API stable et découplée du schéma BDD |
| **Policy** | Vérifie les autorisations selon le rôle | Une policy par ressource sensible (Produit, Commande...) |

### 2.3 Authentification
- **Laravel Sanctum** (API token / SPA authentication), adapté à une consommation par une SPA React sur le même domaine ou en cross-domain avec cookies sécurisés.
- Un utilisateur possède un rôle unique parmi : `client`, `vendeur`, `administrateur`.
- Le rôle est vérifié via des **Policies** et/ou un **Middleware de rôle** (`role:vendeur`, `role:administrateur`) sur chaque route protégée.

### 2.4 Format des échanges
- Toutes les requêtes/réponses en **JSON**.
- Respect des codes de statut HTTP standards (200, 201, 204, 400, 401, 403, 404, 422, 500).
- Format d'erreur standardisé :
```json
{
  "message": "Les données fournies sont invalides.",
  "errors": {
    "email": ["Ce champ est obligatoire."]
  }
}
```

---

## 3. Modèle de données (rappel — voir MCD/MLD du rapport, chapitre 3)

| Table | Champs clés |
|---|---|
| `utilisateurs` | id, nom, prenom, email, mot_de_passe, role, date_inscription |
| `clients` | id (FK utilisateurs), adresse_livraison |
| `vendeurs` | id (FK utilisateurs) |
| `administrateurs` | id (FK utilisateurs) |
| `boutiques` | id, nom_boutique, description, date_creation, vendeur_id (FK, unique) |
| `categories` | id, nom, description |
| `produits` | id, nom, description, prix, stock, photos, date_ajout, boutique_id (FK), categorie_id (FK) |
| `commandes` | id, date_commande, statut, adresse_livraison, montant_total, client_id (FK) |
| `ligne_commandes` | id, quantite, prix_unitaire, commande_id (FK), produit_id (FK) |
| `livraisons` | id, transporteur, date_envoi, date_livraison_estimee, statut_livraison, commande_id (FK, unique) |

> **Remarque** : la table `utilisateurs` peut être simplifiée en v1 avec un simple champ `role` (ENUM) plutôt que 3 tables filles séparées, si cela accélère le développement sans nuire à la clarté du code. Ce choix doit être documenté dans le rapport (chapitre 3).

---

## 4. Spécification fonctionnelle des endpoints

### 4.1 Authentification (`/api/auth`)

| Méthode | Endpoint | Rôle requis | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Inscription (client ou vendeur) |
| POST | `/api/auth/login` | Public | Connexion, retourne un token |
| POST | `/api/auth/logout` | Authentifié | Invalide le token courant |
| GET | `/api/auth/me` | Authentifié | Retourne l'utilisateur connecté |

### 4.2 Produits (`/api/produits`)

| Méthode | Endpoint | Rôle requis | Description |
|---|---|---|---|
| GET | `/api/produits` | Public | Liste des produits (filtrable par catégorie, recherche par mot-clé, pagination) |
| GET | `/api/produits/{id}` | Public | Détail d'un produit |
| POST | `/api/produits` | Vendeur | Créer un produit (rattaché à sa boutique) |
| PUT/PATCH | `/api/produits/{id}` | Vendeur (propriétaire) | Modifier un produit |
| DELETE | `/api/produits/{id}` | Vendeur (propriétaire) | Supprimer un produit |

**Paramètres de recherche/filtre attendus (GET /api/produits)** :
`?q=mot-clé&categorie_id=3&prix_min=10&prix_max=100&page=1&per_page=20`

### 4.3 Catégories (`/api/categories`)

| Méthode | Endpoint | Rôle requis | Description |
|---|---|---|---|
| GET | `/api/categories` | Public | Liste des catégories |
| POST | `/api/categories` | Administrateur | Créer une catégorie |
| PUT | `/api/categories/{id}` | Administrateur | Modifier une catégorie |
| DELETE | `/api/categories/{id}` | Administrateur | Supprimer une catégorie |

### 4.4 Panier et commandes (`/api/commandes`)

| Méthode | Endpoint | Rôle requis | Description |
|---|---|---|---|
| POST | `/api/commandes/estimation` | Client | Calcule le total, frais et délai de livraison sans enregistrer la commande |
| POST | `/api/commandes` | Client | Confirme et enregistre la commande |
| GET | `/api/commandes` | Client | Liste des commandes du client connecté |
| GET | `/api/commandes/{id}` | Client (propriétaire) / Vendeur concerné / Admin | Détail d'une commande |
| PATCH | `/api/commandes/{id}/statut` | Vendeur (produits concernés) | Met à jour le statut de la commande |

**Règle métier critique** : la vérification du stock doit être effectuée **côté serveur**, dans une transaction de base de données (`DB::transaction`), pour éviter toute survente en cas de requêtes concurrentes.

### 4.5 Boutiques (`/api/boutiques`)

| Méthode | Endpoint | Rôle requis | Description |
|---|---|---|---|
| GET | `/api/boutiques/{id}` | Public | Détail d'une boutique et ses produits |
| PUT | `/api/boutiques/moi` | Vendeur | Modifier sa propre boutique |
| GET | `/api/boutiques/moi/statistiques` | Vendeur | Statistiques de vente de sa boutique |

### 4.6 Administration (`/api/admin`)

| Méthode | Endpoint | Rôle requis | Description |
|---|---|---|---|
| GET | `/api/admin/utilisateurs` | Administrateur | Liste des utilisateurs |
| PATCH | `/api/admin/utilisateurs/{id}` | Administrateur | Modifier le rôle / statut d'un utilisateur |
| GET | `/api/admin/parametres` | Administrateur | Paramètres globaux du site |
| PUT | `/api/admin/parametres` | Administrateur | Modifier les paramètres globaux |

---

## 5. Exigences non fonctionnelles

### 5.1 Performance
- Temps de réponse cible : **< 300 ms** pour les endpoints de lecture (hors upload d'images) sur un jeu de données de test raisonnable (≤ 10 000 produits).
- Pagination **obligatoire** sur toute liste potentiellement longue (produits, commandes, utilisateurs) — jamais de retour de collection complète non paginée.
- Utilisation d'**eager loading** (`with()`) pour éviter le problème N+1 sur les relations (ex. produit → boutique → catégorie).

### 5.2 Sécurité
- Validation **systématique** des données entrantes via des Form Requests dédiées (jamais de validation inline dans le contrôleur).
- Protection contre l'injection SQL : usage exclusif de l'ORM Eloquent / Query Builder paramétré (aucune requête SQL brute concaténée).
- Hashage des mots de passe via `Hash::make()` (bcrypt), jamais stocké en clair.
- Autorisation vérifiée à **chaque** action sensible via Policies (ex. un vendeur ne peut modifier que ses propres produits).
- Limitation du taux de requêtes (`throttle`) sur les endpoints sensibles (login, register) pour limiter le brute-force.
- CORS configuré strictement (domaines autorisés explicites, pas de wildcard `*` en production).

### 5.3 Multilingue et multi-devises
- Les libellés d'erreurs et messages système doivent être gérés via le système de traduction Laravel (`resources/lang`), avec support français et anglais dès la conception (même si un seul est implémenté en premier).
- Les montants sont stockés dans une devise de référence unique (ex. Ariary) en base de données ; la conversion d'affichage (Euro, Dollar) est une responsabilité du frontend ou d'un service de taux de change dédié, jamais recalculée de façon incohérente côté backend.

### 5.4 Robustesse et gestion des erreurs
- Toute exception métier doit être capturée et transformée en réponse JSON exploitable (pas de stack trace exposée en production — `APP_DEBUG=false`).
- Utilisation d'exceptions métier dédiées (ex. `StockInsuffisantException`, `AccesRefuseException`) plutôt que des conditions éparses.
- Un handler d'exceptions centralisé (`app/Exceptions/Handler.php`) traduit chaque exception en réponse HTTP appropriée.

### 5.5 Journalisation (logging)
- Toute opération sensible (création de commande, modification de statut, connexion échouée) doit être journalisée via les canaux de log Laravel, sans exposer de données personnelles sensibles en clair dans les logs.

---

## 6. Bonnes pratiques de code exigées

| Domaine | Exigence |
|---|---|
| Style de code | Respect strict de la norme **PSR-12**, vérifié par un linter (`Laravel Pint` ou `PHP CS Fixer`) |
| Nommage | Noms de variables, méthodes et classes explicites, en anglais pour le code, en français uniquement pour les libellés utilisateur |
| Principes | Respect des principes **SOLID**, en particulier la responsabilité unique (un contrôleur = un domaine, une méthode = une action) |
| Contrôleurs | Contrôleurs "fins" (fat-free) : aucune requête Eloquent complexe ou logique conditionnelle métier directement dans le contrôleur |
| Validation | Une **Form Request** par action de création/modification, jamais de validation manuelle dans le contrôleur |
| Réponses API | Utilisation systématique des **API Resources** Laravel pour formater les réponses (jamais de retour direct d'un modèle Eloquent brut) |
| Migrations | Toute évolution de schéma passe par une migration versionnée, jamais de modification manuelle de la base |
| Secrets | Aucune information sensible (clé API, identifiants BDD) en dur dans le code — usage exclusif du fichier `.env` |
| Duplication | Toute logique dupliquée dans plus de deux endroits doit être extraite dans un service ou un trait partagé |

---

## 7. Stratégie de tests

### 7.1 Principe général
Toute fonctionnalité livrée doit être accompagnée de tests automatisés. Aucune fonctionnalité métier critique (authentification, commande, gestion du stock) ne doit être livrée sans test associé.

### 7.2 Pyramide de tests attendue

| Type de test | Outil | Cible | Volume attendu |
|---|---|---|---|
| Tests unitaires | PHPUnit | Services métier isolés (ex. calcul de total, vérification de stock) | La majorité des tests |
| Tests de fonctionnalité (Feature) | PHPUnit + Laravel HTTP testing | Endpoints API de bout en bout (requête → réponse → base de données) | Un test minimum par endpoint critique |
| Tests de régression | PHPUnit | Anomalies corrigées (chapitre 5 du rapport) | Un test par bug corrigé, pour éviter toute régression |

### 7.3 Cas de test minimum exigés (alignés sur le chapitre 2 du rapport)

| Fonctionnalité | Cas à tester |
|---|---|
| Inscription / connexion | Inscription réussie, email déjà utilisé, mot de passe incorrect, token invalide sur route protégée |
| Recherche de produit | Résultats corrects par mot-clé, résultats corrects par catégorie, absence de résultat |
| Passage de commande | Commande réussie avec stock disponible, échec si stock insuffisant, calcul correct du montant total |
| Gestion des produits (vendeur) | Création réussie, refus de modification d'un produit appartenant à un autre vendeur (test d'autorisation) |
| Gestion des commandes reçues | Mise à jour de statut réussie, refus si la commande ne concerne pas le vendeur connecté |

### 7.4 Environnement de test
- Base de données de test dédiée (SQLite en mémoire ou MySQL de test), réinitialisée entre chaque test (`RefreshDatabase`).
- Utilisation de **Factories** Laravel pour générer des données de test réalistes (produits, utilisateurs, commandes).
- Objectif de couverture indicatif : **70 % minimum** sur les services métier (`app/Services`).

---

## 8. Documentation de l'API

- Chaque endpoint doit être documenté (via un fichier `API.md`, ou une spécification **OpenAPI/Swagger**), précisant : méthode, URL, paramètres, exemple de requête, exemple de réponse, codes d'erreur possibles.
- Le fichier `README.md` du dépôt doit contenir : prérequis, instructions d'installation, commandes de lancement des migrations/seeders, commande de lancement des tests.

---

## 9. Définition du « terminé » (Definition of Done)

Une fonctionnalité de l'API est considérée comme terminée lorsque :

1. L'endpoint respecte la spécification définie dans ce document (section 4)
2. La validation des entrées est effective via une Form Request dédiée
3. Les autorisations sont vérifiées via une Policy (si applicable)
4. Au moins un test de fonctionnalité (Feature) couvre le scénario nominal
5. Au moins un test couvre un scénario d'erreur pertinent (validation, autorisation, ou règle métier)
6. Le code respecte la norme PSR-12 (vérifié par le linter)
7. La documentation de l'endpoint est à jour

---

## 10. Priorisation suggérée pour le développement (TP10)

| Ordre | Fonctionnalité | Justification |
|---|---|---|
| 1 | Authentification (register/login/me) | Bloquant pour tout le reste |
| 2 | Produits (lecture publique + gestion vendeur) | Cœur du catalogue |
| 3 | Catégories | Dépendance simple des produits |
| 4 | Commandes (estimation + création) | Fonctionnalité centrale, la plus complexe |
| 5 | Gestion des commandes reçues (vendeur) | Complète le cycle de vente |
| 6 | Boutiques et statistiques | Enrichissement de l'espace vendeur |
| 7 | Administration | Peut être développée en dernier, périmètre plus restreint |

---

**Ce PRD doit être mis à jour au fur et à mesure du développement (chapitre 4 du rapport) si des ajustements de périmètre ou de conception sont décidés.**
