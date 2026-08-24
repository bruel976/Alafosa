# API ArtisanMada / Alafosa

API REST **Laravel 13** de la marketplace ArtisanMada : une coopérative d'artisans
malgaches vend en ligne ses produits (vannerie, broderie, épices, objets en bois)
à une clientèle internationale.

Cette API est consommée par une SPA React. Elle implémente le périmètre décrit
dans [`PRD_API_ArtisanMada.md`](PRD_API_ArtisanMada.md).

- Spécification fonctionnelle : [`PRD_API_ArtisanMada.md`](PRD_API_ArtisanMada.md)
- Conventions de code et écarts assumés : [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md)
- Documentation des endpoints : [`docs/API.md`](docs/API.md)

---

## 1. Prérequis

| Outil | Version minimale |
|---|---|
| PHP | 8.3 (extensions `pdo_mysql`, `mbstring`, `xml`, `curl`, `zip`, `gd`, `sqlite3`) |
| Composer | 2.x |
| MySQL | 8.0 (ou MariaDB 10.6+) |

L'extension `sqlite3` est nécessaire pour la suite de tests, qui tourne sur une
base SQLite en mémoire.

> **Base de données locale.** La stack cible du PRD est MySQL, et `.env.example`
> est préconfiguré pour cela. Le `.env` de développement livré pointe en revanche
> sur SQLite, afin que le projet démarre sans identifiants de base : basculez sur
> MySQL en suivant l'étape 3 ci-dessous. La suite de tests, elle, est indépendante
> de ce choix (SQLite en mémoire, via `phpunit.xml`).

---

## 2. Installation

```bash
# 1. Dépendances
composer install

# 2. Configuration
cp .env.example .env
php artisan key:generate

# 3. Base de données
#    Créez la base déclarée dans .env (par défaut : alafosa)
mysql -u root -p -e "CREATE DATABASE alafosa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Renseignez ensuite dans `.env` :

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=alafosa
DB_USERNAME=votre_utilisateur
DB_PASSWORD=votre_mot_de_passe

# Origines autorisées à appeler l'API (jamais "*" en production)
CORS_ALLOWED_ORIGINS=http://localhost:5173
SANCTUM_STATEFUL_DOMAINS=localhost:5173

# Paramètres de livraison, en devise de référence (Ariary)
LIVRAISON_FRAIS_FIXE=15000
LIVRAISON_DELAI_JOURS=10
```

---

## 3. Migrations et jeu de données

```bash
# Créer le schéma
php artisan migrate

# Créer le schéma à neuf et injecter le jeu de démonstration
php artisan migrate:fresh --seed

# Seeders individuels
php artisan db:seed --class=CategorieSeeder
php artisan db:seed --class=ParametreSeeder
```

### Comptes de démonstration

Le mot de passe est celui de la variable d'environnement `SEED_PASSWORD`
(`password` par défaut — **à changer hors développement local**).

| Rôle | Email |
|---|---|
| Administrateur | `admin@artisanmada.mg` |
| Client | `client@artisanmada.mg` |
| Vendeur | `vendeur@artisanmada.mg` |
| Vendeur | `vendeur2@artisanmada.mg` |

---

## 4. Lancer l'application

```bash
php artisan serve          # http://127.0.0.1:8000
```

Point de santé : `GET /up`. Racine de l'API : `/api`.

Liste complète des routes :

```bash
php artisan route:list --path=api
```

---

## 5. Tests

La suite tourne sur SQLite en mémoire (`phpunit.xml`) : aucune configuration
supplémentaire n'est nécessaire, et la base est réinitialisée entre chaque test
via `RefreshDatabase`.

```bash
# Toute la suite
php artisan test

# Un domaine
php artisan test --filter=Commande

# Séparer unitaires et fonctionnels
php artisan test --testsuite=Unit
php artisan test --testsuite=Feature

# Couverture (nécessite Xdebug ou PCOV)
php artisan test --coverage --min=70
```

---

## 6. Qualité de code

```bash
# Vérifier le respect de PSR-12 sans rien modifier
vendor/bin/pint --test

# Corriger automatiquement
vendor/bin/pint
```

---

## 7. Architecture

Architecture 3-tiers, couche métier organisée en MVC + services :

```
Route → Controller → Form Request (validation) → Service (métier) → Model (Eloquent) → Resource (JSON)
                                    ↕
                              Policy (autorisation)
```

```
app/
├── Enums/          Role, StatutCommande, StatutLivraison
├── Exceptions/     Exceptions métier héritant de BusinessException
├── Http/
│   ├── Controllers/Api/    Un contrôleur par domaine, sans logique métier
│   ├── Middleware/         EnsureRole (alias « role »)
│   ├── Requests/           Une Form Request par action d'écriture
│   └── Resources/          Contrat JSON de sortie
├── Models/         Utilisateur, Boutique, Categorie, Produit,
│                   Commande, LigneCommande, Livraison, Parametre
├── Policies/       Autorisations par ressource
└── Services/       Logique métier
```

### Authentification

Laravel Sanctum. `POST /api/auth/login` renvoie un token à placer dans l'en-tête :

```
Authorization: Bearer <token>
```

Les rôles (`client`, `vendeur`, `administrateur`) sont contrôlés à deux niveaux :
le middleware `role:` sur la route, puis une Policy pour la propriété de
l'enregistrement (un vendeur ne modifie que ses propres produits).

### Devise

Tous les montants sont stockés et renvoyés en **Ariary (MGA)**. Aucune conversion
n'est faite côté backend ; les Resources exposent explicitement `"devise": "MGA"`.

### Format d'erreur

```json
{
  "message": "Les données fournies sont invalides.",
  "errors": { "email": ["Le champ email est obligatoire."] }
}
```

Les erreurs métier ajoutent un code exploitable par le frontend :

```json
{
  "message": "Stock insuffisant pour « Panier en raphia » (3 restant).",
  "code": "StockInsuffisantException",
  "contexte": { "produit_id": 12, "stock_disponible": 3, "quantite_demandee": 5 }
}
```

Les messages sont traduits (`lang/fr`, `lang/en`) et suivent l'en-tête
`Accept-Language` de la requête.
