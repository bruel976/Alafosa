import { ApiError } from '../erreurs.js'
import { lireToken } from '../session.js'
import * as seed from './donnees.js'

const etat = {
  categories: seed.categories.map((c) => ({ ...c })),
  boutiques: seed.boutiques.map((b) => ({ ...b })),
  utilisateurs: seed.utilisateurs.map((u) => ({ ...u })),
  produits: seed.produits.map((p) => ({ ...p })),
  commandes: seed.commandes.map((c) => ({ ...c, lignes: c.lignes.map((l) => ({ ...l })), livraison: { ...c.livraison } })),
  parametres: { ...seed.parametres },
  sequences: { produit: 100, commande: 9100, ligne: 100, categorie: 100, utilisateur: 100 },
}

const LATENCE = 260
const attendre = (ms = LATENCE) => new Promise((resolve) => setTimeout(resolve, ms))

function erreur(statut, message, extra = {}) {
  return new ApiError(statut, { message, ...extra })
}

function validation(errors) {
  return new ApiError(422, { message: 'Les données fournies sont invalides.', errors })
}

function utilisateurCourant() {
  const token = lireToken()
  if (!token || !token.startsWith('demo|')) return null
  const id = Number(token.split('|')[1])
  return etat.utilisateurs.find((u) => u.id === id) || null
}

function exigerAuth() {
  const utilisateur = utilisateurCourant()
  if (!utilisateur) throw erreur(401, 'Non authentifié.')
  if (!utilisateur.actif) throw erreur(403, 'Ce compte a été désactivé.', { code: 'CompteDesactiveException' })
  return utilisateur
}

function exigerRole(...roles) {
  const utilisateur = exigerAuth()
  if (!roles.includes(utilisateur.role)) {
    throw erreur(403, "Vous n'avez pas les droits nécessaires.", { code: 'AccesRefuseException' })
  }
  return utilisateur
}

function boutiqueDe(vendeur) {
  const boutique = etat.boutiques.find((b) => b.vendeur_id === vendeur.id)
  if (!boutique) throw erreur(404, "Vous n'avez pas encore de boutique.", { code: 'BoutiqueIntrouvableException' })
  return boutique
}

const categorieResource = (c) => (c ? { id: c.id, nom: c.nom, description: c.description } : null)

const boutiqueResumeResource = (b) =>
  b ? { id: b.id, nom_boutique: b.nom_boutique, description: b.description } : null

function produitResource(p) {
  return {
    id: p.id,
    nom: p.nom,
    description: p.description,
    prix: p.prix,
    devise: 'MGA',
    stock: p.stock,
    disponible: p.stock > 0,
    photos: p.photos ?? [],
    date_ajout: p.date_ajout,
    categorie: categorieResource(etat.categories.find((c) => c.id === p.categorie_id)),
    boutique: boutiqueResumeResource(etat.boutiques.find((b) => b.id === p.boutique_id)),
  }
}

function utilisateurResource(u) {
  const boutique = etat.boutiques.find((b) => b.vendeur_id === u.id)
  return {
    id: u.id,
    nom: u.nom,
    prenom: u.prenom,
    email: u.email,
    role: u.role,
    adresse_livraison: u.adresse_livraison ?? null,
    actif: u.actif,
    date_inscription: u.date_inscription,
    ...(u.role === 'vendeur' && boutique ? { boutique: boutiqueResumeResource(boutique) } : {}),
  }
}

function montantCommande(commande) {
  const sousTotal = commande.lignes.reduce((total, l) => total + l.prix_unitaire * l.quantite, 0)
  return sousTotal + (commande.frais_livraison ?? 0)
}

function commandeResource(commande, { avecClient = false } = {}) {
  const client = etat.utilisateurs.find((u) => u.id === commande.client_id)
  return {
    id: commande.id,
    date_commande: commande.date_commande,
    statut: commande.statut,
    transitions_autorisees: seed.TRANSITIONS[commande.statut] ?? [],
    adresse_livraison: commande.adresse_livraison,
    montant_total: montantCommande(commande),
    frais_livraison: commande.frais_livraison,
    devise: 'MGA',
    lignes_count: commande.lignes.length,
    lignes: commande.lignes.map((ligne) => {
      const produit = etat.produits.find((p) => p.id === ligne.produit_id)
      return {
        id: ligne.id,
        quantite: ligne.quantite,
        prix_unitaire: ligne.prix_unitaire,
        sous_total: ligne.prix_unitaire * ligne.quantite,
        produit: { id: ligne.produit_id, nom: produit?.nom ?? 'Produit supprimé' },
      }
    }),
    livraison: { ...commande.livraison },
    ...(avecClient && client ? { client: utilisateurResource(client) } : {}),
  }
}

function commandeVendeurResource(commande, boutique) {
  const client = etat.utilisateurs.find((u) => u.id === commande.client_id)
  const siennes = commande.lignes.filter((ligne) => {
    const produit = etat.produits.find((p) => p.id === ligne.produit_id)
    return produit?.boutique_id === boutique.id
  })

  return {
    id: commande.id,
    date_commande: commande.date_commande,
    statut: commande.statut,
    transitions_autorisees: seed.TRANSITIONS[commande.statut] ?? [],
    adresse_livraison: commande.adresse_livraison,
    client: client ? { id: client.id, nom: client.nom, prenom: client.prenom } : null,
    lignes: siennes.map((ligne) => {
      const produit = etat.produits.find((p) => p.id === ligne.produit_id)
      return {
        id: ligne.id,
        quantite: ligne.quantite,
        prix_unitaire: ligne.prix_unitaire,
        sous_total: ligne.prix_unitaire * ligne.quantite,
        produit: produit ? produitResource(produit) : { id: ligne.produit_id, nom: 'Produit supprimé' },
      }
    }),
    lignes_count: siennes.length,
    articles_boutique: siennes.reduce((total, l) => total + l.quantite, 0),
    montant_boutique: Math.round(siennes.reduce((total, l) => total + l.prix_unitaire * l.quantite, 0) * 100) / 100,
    devise: 'MGA',
    livraison: { ...commande.livraison },
  }
}

function paginer(items, params = {}) {
  const perPage = Math.min(Math.max(Number(params.per_page) || 20, 1), 100)
  if (Number(params.per_page) > 100) {
    throw validation({ per_page: ['Le champ per page ne peut pas dépasser 100.'] })
  }
  const total = items.length
  const lastPage = Math.max(Math.ceil(total / perPage), 1)
  const page = Math.min(Math.max(Number(params.page) || 1, 1), lastPage)
  const debut = (page - 1) * perPage
  const tranche = items.slice(debut, debut + perPage)
  return {
    data: tranche,
    links: { first: '?page=1', last: `?page=${lastPage}`, prev: page > 1 ? `?page=${page - 1}` : null, next: page < lastPage ? `?page=${page + 1}` : null },
    meta: {
      current_page: page,
      from: total ? debut + 1 : null,
      last_page: lastPage,
      per_page: perPage,
      to: total ? debut + tranche.length : null,
      total,
    },
  }
}

export const auth = {
  async inscription(donnees) {
    await attendre()
    const errors = {}
    if (!donnees.nom) errors.nom = ['Le champ nom est obligatoire.']
    if (!donnees.prenom) errors.prenom = ['Le champ prénom est obligatoire.']
    if (!donnees.email) errors.email = ["Le champ email est obligatoire."]
    else if (etat.utilisateurs.some((u) => u.email.toLowerCase() === donnees.email.toLowerCase())) {
      errors.email = ['Cette valeur de email est déjà utilisée.']
    }
    if (!donnees.mot_de_passe || donnees.mot_de_passe.length < 8) {
      errors.mot_de_passe = ['Le champ mot de passe doit contenir au moins 8 caractères.']
    } else if (donnees.mot_de_passe !== donnees.mot_de_passe_confirmation) {
      errors.mot_de_passe = ['Le champ mot de passe de confirmation ne correspond pas.']
    }
    if (!['client', 'vendeur'].includes(donnees.role)) {
      errors.role = ['Le rôle sélectionné est invalide.']
    }
    if (donnees.role === 'vendeur' && !donnees.nom_boutique) {
      errors.nom_boutique = ['Le champ nom boutique est obligatoire.']
    }
    if (Object.keys(errors).length) throw validation(errors)

    const utilisateur = {
      id: ++etat.sequences.utilisateur,
      nom: donnees.nom,
      prenom: donnees.prenom,
      email: donnees.email,
      role: donnees.role,
      adresse_livraison: donnees.adresse_livraison ?? null,
      actif: true,
      date_inscription: new Date().toISOString(),
    }
    etat.utilisateurs.push(utilisateur)

    if (donnees.role === 'vendeur') {
      etat.boutiques.push({
        id: etat.boutiques.length + 1,
        nom_boutique: donnees.nom_boutique,
        description: donnees.description_boutique ?? null,
        vendeur_id: utilisateur.id,
        date_creation: new Date().toISOString(),
      })
    }

    return {
      message: 'Inscription effectuée avec succès.',
      utilisateur: utilisateurResource(utilisateur),
      token: `demo|${utilisateur.id}`,
    }
  },

  async connexion({ email, mot_de_passe }) {
    await attendre()
    const utilisateur = etat.utilisateurs.find((u) => u.email.toLowerCase() === String(email || '').toLowerCase())
    if (!utilisateur || mot_de_passe !== seed.MOT_DE_PASSE_DEMO) {
      throw validation({ email: ['Ces identifiants ne correspondent à aucun compte.'] })
    }
    if (!utilisateur.actif) {
      throw erreur(403, 'Ce compte a été désactivé.', { code: 'CompteDesactiveException' })
    }
    return {
      message: 'Connexion réussie.',
      utilisateur: utilisateurResource(utilisateur),
      token: `demo|${utilisateur.id}`,
    }
  },

  async deconnexion() {
    await attendre(120)
    return { message: 'Déconnexion réussie.' }
  },

  async moi() {
    await attendre(120)
    return { utilisateur: utilisateurResource(exigerAuth()) }
  },
}

export const produits = {
  async liste(params = {}) {
    await attendre()
    let resultat = etat.produits.slice()

    if (params.q) {
      const q = String(params.q).toLowerCase()
      resultat = resultat.filter(
        (p) => p.nom.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q),
      )
    }
    if (params.categorie_id) resultat = resultat.filter((p) => p.categorie_id === Number(params.categorie_id))
    if (params.boutique_id) resultat = resultat.filter((p) => p.boutique_id === Number(params.boutique_id))
    if (params.prix_min !== undefined && params.prix_min !== '') resultat = resultat.filter((p) => p.prix >= Number(params.prix_min))
    if (params.prix_max !== undefined && params.prix_max !== '') resultat = resultat.filter((p) => p.prix <= Number(params.prix_max))

    const tri = params.tri || 'recent'
    if (tri === 'prix_asc') resultat.sort((a, b) => a.prix - b.prix)
    else if (tri === 'prix_desc') resultat.sort((a, b) => b.prix - a.prix)
    else resultat.sort((a, b) => new Date(b.date_ajout) - new Date(a.date_ajout))

    const page = paginer(resultat, params)
    return { ...page, data: page.data.map(produitResource) }
  },

  async detail(id) {
    await attendre()
    const produit = etat.produits.find((p) => p.id === Number(id))
    if (!produit) throw erreur(404, 'Produit introuvable.')
    return { data: produitResource(produit) }
  },

  async creer(donnees) {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)
    const errors = {}
    if (!donnees.nom) errors.nom = ['Le champ nom est obligatoire.']
    if (donnees.prix === '' || donnees.prix === undefined || Number(donnees.prix) < 0) errors.prix = ['Le champ prix doit être un nombre positif.']
    if (donnees.stock === '' || donnees.stock === undefined || Number(donnees.stock) < 0) errors.stock = ['Le champ stock doit être un entier positif.']
    if (!donnees.categorie_id) errors.categorie_id = ['Le champ catégorie est obligatoire.']
    if (Object.keys(errors).length) throw validation(errors)

    const produit = {
      id: ++etat.sequences.produit,
      nom: donnees.nom,
      description: donnees.description ?? null,
      prix: Number(donnees.prix),
      stock: Number(donnees.stock),
      photos: donnees.photos ?? [],
      date_ajout: new Date().toISOString(),
      categorie_id: Number(donnees.categorie_id),
      boutique_id: boutique.id,
    }
    etat.produits.unshift(produit)
    return { data: produitResource(produit) }
  },

  async modifier(id, donnees) {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)
    const produit = etat.produits.find((p) => p.id === Number(id))
    if (!produit) throw erreur(404, 'Produit introuvable.')
    if (produit.boutique_id !== boutique.id) throw erreur(403, "Ce produit n'appartient pas à votre boutique.")

    if (donnees.nom !== undefined) produit.nom = donnees.nom
    if (donnees.description !== undefined) produit.description = donnees.description
    if (donnees.prix !== undefined) produit.prix = Number(donnees.prix)
    if (donnees.stock !== undefined) produit.stock = Number(donnees.stock)
    if (donnees.categorie_id !== undefined) produit.categorie_id = Number(donnees.categorie_id)
    if (donnees.photos !== undefined) produit.photos = donnees.photos
    return { data: produitResource(produit) }
  },

  async supprimer(id) {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)
    const index = etat.produits.findIndex((p) => p.id === Number(id))
    if (index === -1) throw erreur(404, 'Produit introuvable.')
    if (etat.produits[index].boutique_id !== boutique.id) throw erreur(403, "Ce produit n'appartient pas à votre boutique.")
    etat.produits.splice(index, 1)
    return { message: 'Produit supprimé.' }
  },
}

export const categories = {
  async liste(params = {}) {
    await attendre(160)
    const avecCompte = etat.categories.map((c) => ({
      ...categorieResource(c),
      produits_count: etat.produits.filter((p) => p.categorie_id === c.id).length,
    }))
    return paginer(avecCompte, { per_page: 100, ...params })
  },

  async creer(donnees) {
    await attendre()
    exigerRole('administrateur')
    if (!donnees.nom) throw validation({ nom: ['Le champ nom est obligatoire.'] })
    if (etat.categories.some((c) => c.nom.toLowerCase() === donnees.nom.toLowerCase())) {
      throw validation({ nom: ['Cette valeur de nom est déjà utilisée.'] })
    }
    const categorie = { id: ++etat.sequences.categorie, nom: donnees.nom, description: donnees.description ?? null }
    etat.categories.push(categorie)
    return { data: { ...categorieResource(categorie), produits_count: 0 } }
  },

  async modifier(id, donnees) {
    await attendre()
    exigerRole('administrateur')
    const categorie = etat.categories.find((c) => c.id === Number(id))
    if (!categorie) throw erreur(404, 'Catégorie introuvable.')
    if (donnees.nom !== undefined) {
      if (etat.categories.some((c) => c.id !== categorie.id && c.nom.toLowerCase() === donnees.nom.toLowerCase())) {
        throw validation({ nom: ['Cette valeur de nom est déjà utilisée.'] })
      }
      categorie.nom = donnees.nom
    }
    if (donnees.description !== undefined) categorie.description = donnees.description
    return { data: { ...categorieResource(categorie), produits_count: etat.produits.filter((p) => p.categorie_id === categorie.id).length } }
  },

  async supprimer(id) {
    await attendre()
    exigerRole('administrateur')
    const categorie = etat.categories.find((c) => c.id === Number(id))
    if (!categorie) throw erreur(404, 'Catégorie introuvable.')
    if (etat.produits.some((p) => p.categorie_id === categorie.id)) {
      throw erreur(409, 'Cette catégorie est encore rattachée à des produits.', { code: 'CategorieUtiliseeException' })
    }
    etat.categories = etat.categories.filter((c) => c.id !== categorie.id)
    return { message: 'Catégorie supprimée.' }
  },
}

function chiffrerPanier(lignesEntrantes) {
  if (!Array.isArray(lignesEntrantes) || lignesEntrantes.length === 0) {
    throw erreur(422, 'Votre panier est vide.', { code: 'PanierVideException' })
  }
  const fraisLivraison = Number(etat.parametres.frais_livraison)
  const delai = Number(etat.parametres.delai_livraison_jours)
  const lignes = lignesEntrantes.map((ligne) => {
    const produit = etat.produits.find((p) => p.id === Number(ligne.produit_id))
    if (!produit) throw validation({ lignes: ["Un produit du panier n'existe plus."] })
    const quantite = Number(ligne.quantite)
    return {
      produit_id: produit.id,
      nom: produit.nom,
      prix_unitaire: produit.prix,
      quantite,
      sous_total: produit.prix * quantite,
      stock_disponible: produit.stock,
      stock_suffisant: produit.stock >= quantite,
    }
  })
  const sousTotal = lignes.reduce((total, l) => total + l.sous_total, 0)
  const dateEstimee = new Date(Date.now() + delai * 86400000).toISOString().slice(0, 10)
  return {
    lignes,
    sous_total: sousTotal,
    frais_livraison: fraisLivraison,
    montant_total: sousTotal + fraisLivraison,
    devise: 'MGA',
    delai_livraison_jours: delai,
    date_livraison_estimee: dateEstimee,
    panier_valide: lignes.every((l) => l.stock_suffisant),
  }
}

export const commandes = {
  async estimation({ lignes }) {
    await attendre()
    exigerRole('client')
    return chiffrerPanier(lignes)
  },

  async creer({ lignes, adresse_livraison }) {
    await attendre()
    const client = exigerRole('client')
    const chiffrage = chiffrerPanier(lignes)
    const adresse = adresse_livraison || client.adresse_livraison
    if (!adresse) throw validation({ adresse_livraison: ["Le champ adresse de livraison est obligatoire."] })

    const insuffisante = chiffrage.lignes.find((l) => !l.stock_suffisant)
    if (insuffisante) {
      throw new ApiError(422, {
        message: `Stock insuffisant pour « ${insuffisante.nom} » (${insuffisante.stock_disponible} restant).`,
        code: 'StockInsuffisantException',
        contexte: {
          produit_id: insuffisante.produit_id,
          stock_disponible: insuffisante.stock_disponible,
          quantite_demandee: insuffisante.quantite,
        },
      })
    }

    const commande = {
      id: ++etat.sequences.commande,
      client_id: client.id,
      date_commande: new Date().toISOString(),
      statut: 'en_attente',
      adresse_livraison: adresse,
      frais_livraison: chiffrage.frais_livraison,
      lignes: chiffrage.lignes.map((l) => ({
        id: ++etat.sequences.ligne,
        produit_id: l.produit_id,
        quantite: l.quantite,
        prix_unitaire: l.prix_unitaire,
      })),
      livraison: {
        id: etat.sequences.commande,
        transporteur: 'Paositra Malagasy',
        date_envoi: null,
        date_livraison_estimee: chiffrage.date_livraison_estimee,
        statut_livraison: 'en_preparation',
      },
    }
    commande.lignes.forEach((ligne) => {
      const produit = etat.produits.find((p) => p.id === ligne.produit_id)
      if (produit) produit.stock -= ligne.quantite
    })
    etat.commandes.unshift(commande)
    return { message: 'Commande enregistrée avec succès.', commande: commandeResource(commande) }
  },

  async liste(params = {}) {
    await attendre()
    const client = exigerRole('client')
    const siennes = etat.commandes
      .filter((c) => c.client_id === client.id)
      .sort((a, b) => new Date(b.date_commande) - new Date(a.date_commande))
    const page = paginer(siennes, params)
    return { ...page, data: page.data.map((c) => commandeResource(c)) }
  },

  async detail(id) {
    await attendre()
    const utilisateur = exigerAuth()
    const commande = etat.commandes.find((c) => c.id === Number(id))
    if (!commande) throw erreur(404, 'Commande introuvable.')

    if (utilisateur.role === 'client' && commande.client_id !== utilisateur.id) {
      throw erreur(403, "Cette commande ne vous appartient pas.", { code: 'AccesRefuseException' })
    }
    if (utilisateur.role === 'vendeur') {
      const boutique = boutiqueDe(utilisateur)
      const concerne = commande.lignes.some((ligne) => {
        const produit = etat.produits.find((p) => p.id === ligne.produit_id)
        return produit?.boutique_id === boutique.id
      })
      if (!concerne) throw erreur(403, 'Cette commande ne concerne pas votre boutique.', { code: 'AccesRefuseException' })
    }
    return { data: commandeResource(commande, { avecClient: true }) }
  },

  async changerStatut(id, statut) {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)
    const commande = etat.commandes.find((c) => c.id === Number(id))
    if (!commande) throw erreur(404, 'Commande introuvable.')

    const concerne = commande.lignes.some((ligne) => {
      const produit = etat.produits.find((p) => p.id === ligne.produit_id)
      return produit?.boutique_id === boutique.id
    })
    if (!concerne) throw erreur(403, 'Cette commande ne concerne pas votre boutique.', { code: 'AccesRefuseException' })

    const autorisees = seed.TRANSITIONS[commande.statut] ?? []
    if (!autorisees.includes(statut)) {
      throw new ApiError(422, {
        message: `Transition de « ${commande.statut} » vers « ${statut} » interdite.`,
        code: 'TransitionStatutInvalideException',
        contexte: { transitions_autorisees: autorisees },
      })
    }

    commande.statut = statut
    if (statut === 'expediee') {
      commande.livraison.statut_livraison = 'expediee'
      commande.livraison.date_envoi = new Date().toISOString()
    } else if (statut === 'livree') {
      commande.livraison.statut_livraison = 'livree'
    } else if (statut === 'annulee') {
      commande.livraison.statut_livraison = 'echec'
      commande.lignes.forEach((ligne) => {
        const produit = etat.produits.find((p) => p.id === ligne.produit_id)
        if (produit) produit.stock += ligne.quantite
      })
    }
    return { message: 'Statut mis à jour.', commande: commandeResource(commande, { avecClient: true }) }
  },

  async listeVendeur(params = {}) {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)

    if (params.tri && !['recent', 'ancien', 'montant_desc'].includes(params.tri)) {
      throw validation({ tri: ['La valeur sélectionnée pour tri est invalide.'] })
    }
    if (params.statut && !Object.keys(seed.TRANSITIONS).includes(params.statut)) {
      throw validation({ statut: ['La valeur sélectionnée pour statut est invalide.'] })
    }

    let siennes = etat.commandes
      .filter((commande) =>
        commande.lignes.some((ligne) => {
          const produit = etat.produits.find((p) => p.id === ligne.produit_id)
          return produit?.boutique_id === boutique.id
        }),
      )
      .map((commande) => commandeVendeurResource(commande, boutique))

    if (params.statut) siennes = siennes.filter((c) => c.statut === params.statut)
    if (params.q) {
      const q = String(params.q).trim().toLowerCase()
      siennes = /^\d+$/.test(q)
        ? siennes.filter((c) => String(c.id) === q)
        : siennes.filter(
            (c) =>
              (c.client?.nom || '').toLowerCase().includes(q) ||
              (c.client?.prenom || '').toLowerCase().includes(q),
          )
    }

    const tri = params.tri || 'recent'
    if (tri === 'ancien') siennes.sort((a, b) => new Date(a.date_commande) - new Date(b.date_commande))
    else if (tri === 'montant_desc') siennes.sort((a, b) => b.montant_boutique - a.montant_boutique)
    else siennes.sort((a, b) => new Date(b.date_commande) - new Date(a.date_commande))

    return paginer(siennes, params)
  },

  async detailVendeur(id) {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)
    const commande = etat.commandes.find((c) => c.id === Number(id))
    if (!commande) throw erreur(404, 'Commande introuvable.')

    const scopee = commandeVendeurResource(commande, boutique)
    if (scopee.lignes.length === 0) {
      throw erreur(403, 'Cette commande ne concerne pas votre boutique.', { code: 'AccesRefuseException' })
    }
    return { data: scopee }
  },
}

export const boutiques = {
  async detail(id, params = {}) {
    await attendre()
    const boutique = etat.boutiques.find((b) => b.id === Number(id))
    if (!boutique) throw erreur(404, 'Boutique introuvable.')
    const vendeur = etat.utilisateurs.find((u) => u.id === boutique.vendeur_id)
    const siens = etat.produits.filter((p) => p.boutique_id === boutique.id)
    const page = paginer(siens, params)
    return {
      data: {
        id: boutique.id,
        nom_boutique: boutique.nom_boutique,
        description: boutique.description,
        date_creation: boutique.date_creation,
        vendeur: vendeur ? { id: vendeur.id, nom: vendeur.nom, prenom: vendeur.prenom } : null,
        produits_count: siens.length,
      },
      produits: { ...page, data: page.data.map(produitResource) },
    }
  },

  async modifierMienne(donnees) {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)
    if (donnees.nom_boutique !== undefined) {
      if (!donnees.nom_boutique) throw validation({ nom_boutique: ['Le champ nom boutique est obligatoire.'] })
      boutique.nom_boutique = donnees.nom_boutique
    }
    if (donnees.description !== undefined) boutique.description = donnees.description
    return { message: 'Boutique mise à jour.', data: boutiqueResumeResource(boutique) }
  },

  async statistiques() {
    await attendre()
    const vendeur = exigerRole('vendeur')
    const boutique = boutiqueDe(vendeur)
    const siens = etat.produits.filter((p) => p.boutique_id === boutique.id)
    const idsProduits = new Set(siens.map((p) => p.id))

    const concernees = etat.commandes.filter((c) => c.lignes.some((l) => idsProduits.has(l.produit_id)))
    const facturables = concernees.filter((c) => c.statut !== 'annulee')

    let articles = 0
    let chiffreAffaires = 0
    const parProduit = new Map()
    facturables.forEach((commande) => {
      commande.lignes
        .filter((ligne) => idsProduits.has(ligne.produit_id))
        .forEach((ligne) => {
          const montant = ligne.prix_unitaire * ligne.quantite
          articles += ligne.quantite
          chiffreAffaires += montant
          const cumul = parProduit.get(ligne.produit_id) || { quantite_vendue: 0, chiffre_affaires: 0 }
          cumul.quantite_vendue += ligne.quantite
          cumul.chiffre_affaires += montant
          parProduit.set(ligne.produit_id, cumul)
        })
    })

    const commandesParStatut = concernees.reduce((acc, commande) => {
      acc[commande.statut] = (acc[commande.statut] || 0) + 1
      return acc
    }, {})

    return {
      data: {
        boutique: { id: boutique.id, nom_boutique: boutique.nom_boutique },
        catalogue: {
          produits_total: siens.length,
          produits_en_stock: siens.filter((p) => p.stock > 0).length,
          produits_epuises: siens.filter((p) => p.stock === 0).length,
          stock_total: siens.reduce((total, p) => total + p.stock, 0),
        },
        ventes: {
          commandes_total: facturables.length,
          articles_vendus: articles,
          chiffre_affaires: chiffreAffaires,
          panier_moyen: facturables.length ? Math.round((chiffreAffaires / facturables.length) * 100) / 100 : 0,
          devise: 'MGA',
        },
        commandes_par_statut: commandesParStatut,
        meilleurs_produits: [...parProduit.entries()]
          .map(([produitId, cumul]) => ({
            produit_id: produitId,
            nom: etat.produits.find((p) => p.id === produitId)?.nom ?? '—',
            ...cumul,
          }))
          .sort((a, b) => b.quantite_vendue - a.quantite_vendue)
          .slice(0, 5),
      },
    }
  },
}

export const admin = {
  async utilisateurs(params = {}) {
    await attendre()
    exigerRole('administrateur')
    let resultat = etat.utilisateurs.slice()

    if (params.role) resultat = resultat.filter((u) => u.role === params.role)
    if (params.actif !== undefined && params.actif !== '') {
      const attendu = params.actif === true || params.actif === 'true' || params.actif === 1 || params.actif === '1'
      resultat = resultat.filter((u) => u.actif === attendu)
    }
    if (params.q) {
      const q = String(params.q).toLowerCase()
      resultat = resultat.filter(
        (u) => u.nom.toLowerCase().includes(q) || u.prenom.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
      )
    }
    if ((params.tri || 'recent') === 'nom') resultat.sort((a, b) => a.nom.localeCompare(b.nom))
    else resultat.sort((a, b) => new Date(b.date_inscription) - new Date(a.date_inscription))

    const page = paginer(resultat, params)
    return { ...page, data: page.data.map(utilisateurResource) }
  },

  async modifierUtilisateur(id, donnees) {
    await attendre()
    const administrateur = exigerRole('administrateur')
    const utilisateur = etat.utilisateurs.find((u) => u.id === Number(id))
    if (!utilisateur) throw erreur(404, 'Utilisateur introuvable.')
    if (utilisateur.id === administrateur.id) {
      throw erreur(409, 'Vous ne pouvez pas modifier votre propre compte.', { code: 'ActionSurSoiMemeException' })
    }
    if (donnees.role !== undefined) {
      if (!['client', 'vendeur', 'administrateur'].includes(donnees.role)) {
        throw validation({ role: ['Le rôle sélectionné est invalide.'] })
      }
      utilisateur.role = donnees.role
    }
    if (donnees.actif !== undefined) utilisateur.actif = Boolean(donnees.actif)
    return { message: 'Utilisateur modifié.', data: utilisateurResource(utilisateur) }
  },

  async parametres() {
    await attendre(160)
    exigerRole('administrateur')
    return { data: { ...etat.parametres } }
  },

  async modifierParametres(parametresModifies) {
    await attendre()
    exigerRole('administrateur')
    const autorisees = ['nom_site', 'devise_reference', 'email_contact', 'frais_livraison', 'delai_livraison_jours', 'inscriptions_ouvertes']
    const errors = {}
    Object.keys(parametresModifies).forEach((cle) => {
      if (!autorisees.includes(cle)) errors[`parametres.${cle}`] = ["Cette clé de paramètre n'est pas autorisée."]
    })
    if (parametresModifies.email_contact && !/^\S+@\S+\.\S+$/.test(parametresModifies.email_contact)) {
      errors['parametres.email_contact'] = ['Ce champ doit être une adresse email valide.']
    }
    ;['frais_livraison', 'delai_livraison_jours'].forEach((cle) => {
      if (parametresModifies[cle] !== undefined && (Number.isNaN(Number(parametresModifies[cle])) || Number(parametresModifies[cle]) < 0)) {
        errors[`parametres.${cle}`] = ['Ce champ doit être un nombre positif.']
      }
    })
    if (Object.keys(errors).length) throw validation(errors)

    etat.parametres = { ...etat.parametres, ...parametresModifies }
    return { message: 'Paramètres mis à jour.', data: { ...etat.parametres } }
  },
}

export const adaptateurDemo = { auth, produits, categories, commandes, boutiques, admin }
