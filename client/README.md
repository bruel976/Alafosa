# Alafosa — Client React

Front-end de la marketplace Alafosa : reproduction fidèle des maquettes Stitch
(`../stitch_malagasy_artisanal_marketplace/`), **dynamisée et prête à être
branchée** sur l'API Laravel de `../api`.

## Démarrage

```bash
npm install
cp .env.example .env   # puis mettre VITE_API_MOCK=false pour taper l'API réelle
npm run dev            # http://localhost:5173
npm run build          # build de production dans dist/
npm run preview        # sert le build
```

### Mode démonstration / mode API

| Variable | Effet |
| --- | --- |
| `VITE_API_MOCK=true` | Les données viennent de `src/api/mock/` (en mémoire, réinitialisées au rechargement). L'application est utilisable sans backend. |
| `VITE_API_MOCK=false` | Les mêmes appels partent vers `VITE_API_URL` (Laravel + Sanctum). |
| `VITE_API_URL` | Base de l'API, sans slash final (`http://localhost:8000/api`). |

Le `.env` livré est en **mode API réelle** (`VITE_API_MOCK=false`). Les deux
adaptateurs exposent **exactement les mêmes fonctions et les mêmes formats de
réponse** : le basculement ne demande aucune modification de page.

Pour démarrer le backend :

```bash
cd ../api
php artisan migrate:fresh --seed   # catalogue de démonstration + 6 commandes
php artisan serve                  # http://localhost:8000
```

> **CORS.** L'API n'autorise que les origines listées dans `CORS_ALLOWED_ORIGINS`
> (`http://localhost:5173` par défaut, jamais de `*`). Servir le client sur un
> autre port — `vite preview` utilise 4173 — fait échouer tous les appels côté
> navigateur : ajoutez l'origine dans le `.env` de l'API, ou forcez le port
> (`npx vite preview --port 5173`).

> **Throttle.** `POST /auth/login` et `POST /auth/register` sont limités à
> 6 requêtes par minute et par IP (exigence du PRD §5.2). En développement, une
> série de connexions rapprochées renvoie donc des `429` : c'est le comportement
> attendu, pas une panne.

Comptes de démonstration (mot de passe `password`, rappelés sur l'écran de
connexion). Ils sont **identiques dans les deux modes** : les mêmes adresses sont
semées par `api/database/seeders/UtilisateurSeeder.php`.

| Email | Rôle |
| --- | --- |
| `admin@artisanmada.mg` | administrateur |
| `vendeur@artisanmada.mg` | vendeur (boutique « Atelier Soa ») |
| `vendeur2@artisanmada.mg` | vendeur (boutique « Broderies de Nosy Be ») |
| `client@artisanmada.mg` | client |

## Architecture

```
src/
├─ api/
│  ├─ client.js          # fetch unique : Accept, Accept-Language, Bearer, erreurs normalisées
│  ├─ erreurs.js         # ApiError (statut, code métier, errors 422, contexte), ReseauError…
│  ├─ session.js         # token Sanctum + langue (localStorage)
│  ├─ endpoints/         # un module par ressource, calqué sur api/routes/api.php
│  ├─ mock/              # même contrat, en mémoire (données + règles métier simulées)
│  └─ index.js           # choisit l'adaptateur selon VITE_API_MOCK
├─ context/              # AuthContext · PanierContext · PreferencesContext · ToastContext
├─ hooks/                # useRequete (lecture) · useMutation (écriture) · useDebounce
├─ components/
│  ├─ ui/                # Bouton, Champ*, Modale, Badge, Pagination, MenuActions, Etats…
│  ├─ layout/            # coquilles boutique / back-office + garde de rôle
│  ├─ CarteProduit.jsx   # carte + ligne produit
│  └─ FormulaireProduit.jsx
├─ lib/                  # formatage (MGA, dates, initiales) et libellés de statuts
└─ pages/                # 16 écrans (voir tableau ci-dessous)
```

### Couverture de l'API

| Endpoint | Écran / composant |
| --- | --- |
| `POST /auth/register` | `Inscription`, modale « Add User » (`AdminUsers`) |
| `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | `AuthContext` (reprise de session au chargement) |
| `GET /produits` | `Accueil` (nouveautés, premiers prix, compteur), `Catalogue`, `VendorProducts` (filtré sur `boutique_id`) |
| `GET /produits/{id}` | `ProduitDetail` |
| `POST/PUT/DELETE /produits` | `FormulaireProduit`, suppression confirmée (`VendorProducts`) |
| `GET /categories` | `Accueil` (savoir-faire), filtres du catalogue, en-tête boutique, `AdminCategories` |
| `POST/PUT/DELETE /categories` | `AdminCategories` |
| `POST /commandes/estimation` | `Panier` (chiffrage à chaque modification) |
| `POST /commandes` | `Panier` (confirmation) |
| `GET /commandes` | `MesCommandes` |
| `GET /commandes/{id}` | `CommandeDetail` (vue client) |
| `GET /boutiques/moi/commandes` | `VendorOrders` (liste + filtre par statut) |
| `GET /boutiques/moi/commandes/{id}` | `CommandeDetail` (vue vendeur), recherche par numéro (`VendorOrders`) |
| `PATCH /commandes/{id}/statut` | `CommandeDetail`, `VendorOrders` |
| `GET /boutiques/{id}` | `Boutique`, atelier mis en avant (`Accueil`) |
| `PUT /boutiques/moi` | `VendorSettings` |
| `GET /boutiques/moi/statistiques` | `VendorDashboard`, `VendorOrders`, alertes de la topbar |
| `GET/PATCH /admin/utilisateurs` | `AdminUsers` |
| `GET/PUT /admin/parametres` | `AdminSettings` |

### Routes de l'application

| Route | Accès | Écran |
| --- | --- | --- |
| `/` | public | Landing page (hero, savoir-faire, nouveautés, atelier à l'honneur, premiers prix, CTA vendeur) |
| `/catalogue` | public | Catalogue (maquette `catalogue_des_produits_alafosa`) |
| `/produits/:id` | public | Fiche produit |
| `/boutiques/:id` | public | Vitrine boutique |
| `/panier` | public (commande : client) | Panier, estimation, confirmation |
| `/connexion`, `/inscription` | public | Authentification |
| `/mes-commandes`, `/mes-commandes/:id` | client | Historique et détail |
| `/vendor/dashboard` | vendeur | Tableau de bord (maquette `tableau_de_bord_vendeur_alafosa`) |
| `/vendor/products` | vendeur | Catalogue vendeur (maquette `gestion_des_produits_alafosa`) |
| `/vendor/orders`, `/vendor/orders/:id` | vendeur | Suivi et transitions de statut |
| `/vendor/settings` | vendeur | Boutique + compte |
| `/admin/users` | administrateur | Comptes (maquette `administration_utilisateurs_alafosa`) |
| `/admin/categories` | administrateur | CRUD catégories |
| `/admin/settings` | administrateur | Paramètres globaux |

La garde `ProtectionRole` reproduit côté client le middleware `role:` de l'API
(l'autorisation réelle reste celle du backend) et redirige vers
`/connexion?suite=…`.

## Conventions

- **Aucune règle métier dupliquée** : les transitions de statut affichées sont
  celles de `transitions_autorisees` renvoyé par l'API ; les prix et totaux
  viennent toujours de l'API (le panier local n'envoie que `produit_id` et
  `quantite`) ; les frais et délais de livraison sortent des paramètres.
- **Erreurs** : `ApiError` porte `statut`, `code` (`StockInsuffisantException`,
  `TransitionStatutInvalideException`, `CategorieUtiliseeException`,
  `ActionSurSoiMemeException`…), `errors` (422 par champ) et `contexte`. Les
  formulaires affichent l'erreur sous le champ concerné, le reste passe par un
  bandeau ou un toast.
- **Montants** en MGA (`formatMontant`), langue envoyée en `Accept-Language`
  (bascule EN/FR de l'en-tête, middleware `SetLocale` côté API).
- Le design reste celui du thème « Terre Rouge » : `tailwind.config.js` n'est pas
  à modifier (`borderRadius.full = 0.75rem`, familles et tailles nommées…).

## Vue vendeur : cloisonnement entre boutiques

Une commande peut mêler les produits de **plusieurs boutiques**. Les deux
endpoints vendeur (`GET /boutiques/moi/commandes[/{id}]`) renvoient donc une vue
*scopée* : uniquement les lignes de la boutique du vendeur, `montant_boutique` et
`articles_boutique` à la place de `montant_total`, qui n'est jamais exposé — il
révélerait la valeur du panier chez les concurrents.

Conséquences côté interface :

- `VendorOrders` affiche une colonne « Votre part », pas le total de la commande.
- `CommandeDetail` choisit son endpoint selon le rôle : vue complète pour le
  client, vue scopée pour le vendeur (avec une mention explicite indiquant que
  d'autres articles peuvent exister).
- Après un changement de statut, la vue vendeur est **rechargée** au lieu
  d'utiliser la réponse de `PATCH /commandes/{id}/statut` : cette réponse porte
  la commande globale, l'injecter réintroduirait la fuite.

## Limites connues (côté API)

1. **Mise à jour du profil utilisateur.** Aucun endpoint : `VendorSettings`
   affiche le compte en lecture seule (seule la boutique est modifiable via
   `PUT /boutiques/moi`).
2. **Enveloppe des réponses.** Le domaine commande renvoie ses écritures sous la
   clé `commande` (et non `data`) — voir `api/docs/CONVENTIONS.md` §11.
3. **Email du client.** `GET /commandes/{id}` n'expose que `id`, `nom` et
   `prenom` : la fiche client du détail de commande n'affiche donc pas d'email.

Autres écarts assumés, hérités des maquettes :

- `administration_utilisateurs_alafosa` contenait le marqueur
  `{{DATA:SHELL:SHELL_13}}` : l'écran est rendu dans la coquille back-office.
- Statut de compte : l'API n'expose qu'un booléen `actif` (Actif / Désactivé) ;
  les états « Pending » et « Suspended » de la maquette n'existent pas.
- Les favoris n'ont pas d'endpoint : ils sont stockés localement.
- Le graphique « Revenue Over Time » de la maquette n'a pas de source (aucune
  série temporelle côté API) : il est remplacé par « Meilleures ventes »
  (`meilleurs_produits`) et le pipeline des statuts, dans les mêmes cartes.
