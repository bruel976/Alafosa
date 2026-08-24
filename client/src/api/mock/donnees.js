export const MOT_DE_PASSE_DEMO = 'password'

export const categories = [
  { id: 1, nom: 'Vannerie', description: 'Paniers, sacs et corbeilles en raphia tressé.' },
  { id: 2, nom: 'Bijoux', description: 'Parures en corne de zébu, argent et perles.' },
  { id: 3, nom: 'Épicerie', description: 'Vanille, épices et produits du terroir malgache.' },
  { id: 4, nom: 'Textiles', description: 'Lamba, soie sauvage et tissages traditionnels.' },
  { id: 5, nom: 'Bois & décoration', description: 'Sculptures et objets en palissandre.' },
]

export const boutiques = [
  { id: 1, nom_boutique: 'Rasoa Atelier', description: 'Vannerie de Manakara, tressée à la main.', vendeur_id: 2, date_creation: '2023-10-12T08:00:00+00:00' },
  { id: 2, nom_boutique: 'Lamba Weavers Co.', description: 'Coopérative de tisserandes des Hautes Terres.', vendeur_id: 3, date_creation: '2023-11-02T08:00:00+00:00' },
  { id: 3, nom_boutique: 'Zafimaniry Woodworks', description: 'Sculpture sur palissandre, art zafimaniry.', vendeur_id: 4, date_creation: '2022-08-15T08:00:00+00:00' },
  { id: 4, nom_boutique: 'Raffia Designs', description: 'Design contemporain en fibres naturelles.', vendeur_id: 5, date_creation: '2023-01-05T08:00:00+00:00' },
]

export const utilisateurs = [
  { id: 1, nom: 'Central', prenom: 'Alafosa', email: 'admin@artisanmada.mg', role: 'administrateur', adresse_livraison: null, actif: true, date_inscription: '2022-01-04T08:00:00+00:00' },
  { id: 2, nom: 'Rasoa', prenom: 'Hanta', email: 'vendeur@artisanmada.mg', role: 'vendeur', adresse_livraison: null, actif: true, date_inscription: '2023-10-12T08:00:00+00:00' },
  { id: 3, nom: 'Weavers', prenom: 'Lamba', email: 'contact@lambaweavers.mg', role: 'vendeur', adresse_livraison: null, actif: false, date_inscription: '2023-11-02T08:00:00+00:00' },
  { id: 4, nom: 'Zafimaniry', prenom: 'Naivo', email: 'info@zafiwood.com', role: 'vendeur', adresse_livraison: null, actif: false, date_inscription: '2022-08-15T08:00:00+00:00' },
  { id: 5, nom: 'Designs', prenom: 'Raffia', email: 'sales@raffiadesigns.net', role: 'vendeur', adresse_livraison: null, actif: true, date_inscription: '2023-01-05T08:00:00+00:00' },
  { id: 6, nom: 'Shellstrop', prenom: 'Eleanor', email: 'client@artisanmada.mg', role: 'client', adresse_livraison: "12 rue des Lilas, 33000 Bordeaux", actif: true, date_inscription: '2023-09-18T08:00:00+00:00' },
  { id: 7, nom: 'Anagonye', prenom: 'Chidi', email: 'chidi@example.com', role: 'client', adresse_livraison: 'Lot II M 45 Bis, Antananarivo', actif: true, date_inscription: '2023-09-30T08:00:00+00:00' },
  { id: 8, nom: 'Al-Jamil', prenom: 'Tahani', email: 'tahani@example.com', role: 'client', adresse_livraison: '8 Kensington Road, London', actif: true, date_inscription: '2023-10-02T08:00:00+00:00' },
  { id: 9, nom: 'Mendoza', prenom: 'Jason', email: 'jason@example.com', role: 'client', adresse_livraison: 'Rue de la Réunion, Mamoudzou', actif: true, date_inscription: '2023-10-19T08:00:00+00:00' },
]

export const produits = [
  { id: 1, nom: "Panier Raphia 'Baobab'", description: "Panier tressé main en raphia de Manakara, anses en cuir végétal. Motifs géométriques inspirés du lamba.", prix: 85000, stock: 42, photos: ['/images/product-panier-raphia.jpg'], date_ajout: '2024-01-12T09:00:00+00:00', categorie_id: 1, boutique_id: 1 },
  { id: 2, nom: 'Collier Zebu Horn', description: 'Collier plastron en corne de zébu polie, nuances ambre et noir. Pièce unique.', prix: 120000, stock: 12, photos: ['/images/product-collier-zebu.jpg'], date_ajout: '2024-02-02T09:00:00+00:00', categorie_id: 2, boutique_id: 4 },
  { id: 3, nom: 'Bourbon Vanilla Beans', description: 'Gousses de vanille Bourbon de la SAVA, charnues et grasses, séchage lent.', prix: 45000, stock: 96, photos: ['/images/product-vanille-bourbon.jpg'], date_ajout: '2024-02-20T09:00:00+00:00', categorie_id: 3, boutique_id: 1 },
  { id: 4, nom: 'Geometric Raffia Basket', description: 'Corbeille en raphia à motifs géométriques, teintures végétales.', prix: 45000, stock: 42, photos: ['/images/product-geometric-raffia-basket.jpg'], date_ajout: '2024-03-04T09:00:00+00:00', categorie_id: 1, boutique_id: 1 },
  { id: 5, nom: 'Palisander Serving Bowl', description: 'Coupe de service sculptée dans un palissandre massif, finition huilée.', prix: 120000, stock: 3, photos: ['/images/product-palisander-bowl.jpg'], date_ajout: '2024-03-18T09:00:00+00:00', categorie_id: 5, boutique_id: 3 },
  { id: 6, nom: 'Traditional Silk Lamba', description: 'Lamba en soie sauvage tissé main, rayures terre et vert forêt.', prix: 250000, stock: 15, photos: ['/images/product-silk-lamba.jpg'], date_ajout: '2024-04-02T09:00:00+00:00', categorie_id: 4, boutique_id: 2 },
  { id: 7, nom: 'Silver Motif Bracelet', description: 'Bracelet en argent gravé de motifs malgaches traditionnels.', prix: 85000, stock: 8, photos: ['/images/product-silver-bracelet.jpg'], date_ajout: '2024-04-21T09:00:00+00:00', categorie_id: 2, boutique_id: 4 },
  { id: 8, nom: 'Corbeille Sakalava', description: 'Grande corbeille de marché en raphia naturel, tressage serré.', prix: 62000, stock: 24, photos: ['/images/product-geometric-raffia-basket.jpg'], date_ajout: '2024-05-08T09:00:00+00:00', categorie_id: 1, boutique_id: 1 },
  { id: 9, nom: 'Écharpe Lamba Landy', description: 'Écharpe en soie sauvage (landibe), tissage des Hautes Terres.', prix: 180000, stock: 0, photos: ['/images/product-silk-lamba.jpg'], date_ajout: '2024-05-22T09:00:00+00:00', categorie_id: 4, boutique_id: 2 },
  { id: 10, nom: 'Poivre sauvage de Voatsiperifery', description: 'Poivre sauvage récolté en forêt humide, notes boisées et florales.', prix: 38000, stock: 60, photos: ['/images/product-vanille-bourbon.jpg'], date_ajout: '2024-06-01T09:00:00+00:00', categorie_id: 3, boutique_id: 1 },
]

export const commandes = [
  {
    id: 9082, client_id: 6, date_commande: '2024-10-24T10:12:00+00:00', statut: 'en_attente',
    adresse_livraison: '12 rue des Lilas, 33000 Bordeaux', frais_livraison: 15000,
    lignes: [{ id: 1, produit_id: 1, quantite: 2, prix_unitaire: 85000 }, { id: 2, produit_id: 3, quantite: 5, prix_unitaire: 45000 }],
    livraison: { id: 9082, transporteur: 'Paositra Malagasy', date_envoi: null, date_livraison_estimee: '2024-11-03', statut_livraison: 'en_preparation' },
  },
  {
    id: 9081, client_id: 7, date_commande: '2024-10-23T14:40:00+00:00', statut: 'expediee',
    adresse_livraison: 'Lot II M 45 Bis, Antananarivo', frais_livraison: 15000,
    lignes: [{ id: 3, produit_id: 6, quantite: 4, prix_unitaire: 250000 }, { id: 4, produit_id: 7, quantite: 2, prix_unitaire: 85000 }],
    livraison: { id: 9081, transporteur: 'Paositra Malagasy', date_envoi: '2024-10-25T08:00:00+00:00', date_livraison_estimee: '2024-11-02', statut_livraison: 'expediee' },
  },
  {
    id: 9080, client_id: 8, date_commande: '2024-10-21T09:05:00+00:00', statut: 'expediee',
    adresse_livraison: '8 Kensington Road, London', frais_livraison: 15000,
    lignes: [{ id: 5, produit_id: 6, quantite: 12, prix_unitaire: 250000 }, { id: 6, produit_id: 2, quantite: 7, prix_unitaire: 120000 }],
    livraison: { id: 9080, transporteur: 'Paositra Malagasy', date_envoi: '2024-10-23T08:00:00+00:00', date_livraison_estimee: '2024-10-31', statut_livraison: 'expediee' },
  },
  {
    id: 9079, client_id: 9, date_commande: '2024-10-20T17:30:00+00:00', statut: 'en_attente',
    adresse_livraison: 'Rue de la Réunion, Mamoudzou', frais_livraison: 15000,
    lignes: [{ id: 7, produit_id: 10, quantite: 2, prix_unitaire: 38000 }, { id: 8, produit_id: 3, quantite: 1, prix_unitaire: 45000 }],
    livraison: { id: 9079, transporteur: 'Paositra Malagasy', date_envoi: null, date_livraison_estimee: '2024-10-30', statut_livraison: 'en_preparation' },
  },
  {
    id: 9078, client_id: 6, date_commande: '2024-10-11T11:00:00+00:00', statut: 'livree',
    adresse_livraison: '12 rue des Lilas, 33000 Bordeaux', frais_livraison: 15000,
    lignes: [{ id: 9, produit_id: 4, quantite: 3, prix_unitaire: 45000 }],
    livraison: { id: 9078, transporteur: 'Paositra Malagasy', date_envoi: '2024-10-12T08:00:00+00:00', date_livraison_estimee: '2024-10-21', statut_livraison: 'livree' },
  },
]

export const parametres = {
  nom_site: 'Alafosa',
  devise_reference: 'MGA',
  email_contact: 'contact@artisanmada.mg',
  frais_livraison: '15000',
  delai_livraison_jours: '10',
  inscriptions_ouvertes: '1',
}

export const TRANSITIONS = {
  en_attente: ['confirmee', 'annulee'],
  confirmee: ['en_preparation', 'annulee'],
  en_preparation: ['expediee', 'annulee'],
  expediee: ['livree'],
  livree: [],
  annulee: [],
}
